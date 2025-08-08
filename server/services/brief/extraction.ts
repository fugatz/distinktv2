import {
  BriefIntel,
  Extracted,
  Inferred,
  Signals,
  RawDescriptor,
  Tag,
  TagMapResult,
} from "./types";
import { mapDescriptorsToTags } from "./tagCanonicalizer";

// === TEXT HELPERS ===

const DUR_LOOKUPS: Record<string, number> = {
  ":06": 6,
  ":10": 10,
  ":15": 15,
  ":30": 30,
  ":60": 60,
};

function parseDeliverables(raw: string): Extracted["deliverables"] {
  // Examples: "2 x :15s", "3x :30", "one :06 + one :15"
  const out: Extracted["deliverables"] = [];
  const regex = /(\d+)\s*x?\s*:?(\d{2})\s*s?/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw))) {
    const count = parseInt(m[1], 10);
    const seconds = parseInt(m[2], 10);
    out.push({ type: "video", count, durationSec: seconds });
  }
  return out.length ? out : undefined;
}

function detectFluidity(text: string): number {
  const cues = [
    /moving fast/i,
    /asap/i,
    /tbd/i,
    /no budget yet/i,
    /figure this out/i,
    /targeting/i,
    /tentative/i,
  ];
  let score = 0;
  cues.forEach((r) => {
    if (r.test(text)) score += 0.2;
  });
  return Math.min(1, score);
}

function budgetCertainty(text: string): number {
  let score = 0.3;
  if (/max\s*\$?\d|cap/i.test(text)) score += 0.4;
  if (/\$[\d,]+\s*(k|m)?/i.test(text)) score += 0.2;
  if (/table|breakdown|line item/i.test(text)) score += 0.1;
  return Math.min(1, score);
}

function timelineRigidity(text: string): number {
  let score = 0.3;
  if (/due|bids|treatments|award|shoot|deliver/i.test(text)) score += 0.3;
  if (
    /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b|\d{1,2}\/\d{1,2}/i.test(
      text,
    )
  )
    score += 0.2;
  if (/week of|w\/o/i.test(text)) score += 0.1;
  return Math.min(1, score);
}

// === EXTRACTION PASSES ===

export function extractFieldsFromEmail(emailText: string): Extracted {
  const e: Extracted = { notes: [] };
  const lines = emailText.split(/\r?\n/);

  const line = (key: string) =>
    lines.find((l) => l.toLowerCase().startsWith(key.toLowerCase()));

  e.client = line("Client:")?.split(":")[1].trim();
  e.producer = line("Producer:")?.split(":")[1].trim();
  e.agency = line("Agency:")?.split(":")[1].trim();
  e.budgetRaw = line("Budget:")?.split(":")[1].trim();

  const titleLine = line("Client:") || "";
  const matchTitle = /"([^"]+)"/.exec(titleLine);
  if (matchTitle) e.title = matchTitle[1];

  const deliverablesLine = lines.find((l) => /Deliverables/i.test(l));
  if (deliverablesLine) {
    e.deliverables = parseDeliverables(deliverablesLine);
  }

  const timelineBits: string[] = [];
  const datesLine =
    lines.find((l) => /(Shoot|Bids|Treatments|AWARD)/i.test(l)) || "";
  if (datesLine) timelineBits.push(datesLine.trim());
  const awardLine = lines.find((l) => /AWARD/i.test(l));
  if (awardLine && awardLine !== datesLine) timelineBits.push(awardLine.trim());
  e.timelineRaw = timelineBits.join(" | ") || undefined;

  const typeLine = lines.find((l) => /Type:/i.test(l));
  if (typeLine) e.notes!.push(typeLine.replace(/^Type:\s*/i, "").trim());

  const locationLine = lines.find((l) => /Location:/i.test(l));
  if (locationLine) e.locations = [locationLine.split(":")[1].trim()];

  return e;
}

export function extractFieldsFromDeckText(deckText: string): Extracted {
  const e: Extracted = { notes: [] };
  // pull a title if present
  const title = /FEEL THE FIBES|[A-Z][A-Z\s]{6,}/.exec(deckText);
  if (title && !e.title) e.title = title[0].trim();

  // scripts often include :15 etc
  const delMatches = deckText.match(/(\d+)\s*x?\s*:?(\d{2})\s*s?/gi);
  if (delMatches) {
    e.deliverables = parseDeliverables(delMatches.join(" "));
  }

  // capture VO/SUPER as notes for later sentiment/style mapping
  const vo = deckText.match(/VO:[^\n]+/gi) || [];
  const superLines = deckText.match(/SUPER[^\n]*/gi) || [];
  e.notes!.push(...vo, ...superLines);

  return e;
}

export function extractDescriptors(
  rawText: string,
  pageSnippets?: Array<{ page: number; text: string }>,
): RawDescriptor[] {
  // Pull adjectives/nouns-ish phrases with light heuristics
  const candidates = new Set<string>();
  const add = (s: string) => {
    const t = s.trim();
    if (!t) return;
    if (t.length > 48) return;
    // crude blocklist of non-style words
    if (
      /bowl|monday|tuesday|wednesday|thursday|friday|saturday|sunday|award|bids|shoot|budget|mb\s*cereal/i.test(
        t,
      )
    )
      return;
    candidates.add(t);
  };

  // seed via known cue phrases
  (
    rawText.match(
      /(comedic|funny|goofy|documentary|minimalist|fast[-\s]?paced|emotional|abstract|lifestyle|product[-\s]?focused|cinematic|moody|gritty|elegant|surreal|raw authentic|natural look|slow[-\s]?mo(?:tion)?|practical effects)/gi,
    ) || []
  ).forEach(add);

  // also pull quoted phrases like “Hold My Bowl”
  (rawText.match(/“([^”]+)”/g) || []).forEach((q) => {
    const inner = q.replace(/[“”]/g, "");
    if (/\b(hold my bowl|feel the fibes)\b/i.test(inner)) return; // slogans → not style
    add(inner);
  });

  const list: RawDescriptor[] = [];
  for (const phrase of candidates)
    list.push({ phrase, source: "deck", score: 0.8 });

  // attach page evidence if provided
  if (pageSnippets) {
    for (const d of list) {
      const hit = pageSnippets.find((p) =>
        p.text.toLowerCase().includes(d.phrase.toLowerCase()),
      );
      if (hit) d.page = hit.page;
    }
  }
  return list;
}

export function inferSemantics(
  extracted: Extracted,
  rawText: string,
): Inferred {
  const lower = rawText.toLowerCase();
  const genre: string[] = [];
  const pacing: string[] = [];
  const productionNotes: string[] = [];
  const audienceVibe: string[] = [];

  if (/comedic|funny|goofy/i.test(lower)) genre.push("Comedic");
  if (/documentary|docu/i.test(lower)) genre.push("Documentary");
  if (/fast[-\s]?paced|quick cut|kinetic/i.test(lower))
    pacing.push("Fast-paced");
  if (/slow[-\s]?mo(?:tion)?/i.test(lower)) pacing.push("slow-motion");
  if (/natural look|raw authentic/i.test(lower))
    productionNotes.push("natural-look", "practical-effects");

  if (/kids|parents|family|grandma|neighborhood/i.test(lower))
    audienceVibe.push("families", "parents", "kids");

  const styleKeywords = Array.from(
    new Set([
      ...(extracted.notes || [])
        .flatMap(
          (n) =>
            n.match(
              /\b(cinematic|minimalist|moody|gritty|elegant|surreal|lifestyle|product[-\s]?focused)\b/gi,
            ) || [],
        )
        .map((s) => s.toLowerCase()),
    ]),
  );

  return { genre, pacing, productionNotes, audienceVibe };
}

export function computeSignals(extracted: Extracted, rawText: string): Signals {
  const text = [
    extracted.budgetRaw,
    extracted.timelineRaw,
    ...(extracted.notes || []),
    rawText,
  ]
    .filter(Boolean)
    .join("\n");
  const fluidityScore = detectFluidity(text);
  const budgetCertainty = budgetCertainty(text);
  const timelineRigidity = timelineRigidity(text);

  const brandMentions = Array.from(
    new Set(
      (
        rawText.match(
          /\b(kellogg|kellogg's|raisin bran|special k|mini[-\s]?wheats)\b/gi,
        ) || []
      ).map((s) => s.replace(/’/g, "'")),
    ),
  ).map((name) => ({ name }));

  const styleKeywords: string[] = []; // reserved hook (image captioning in future)

  return {
    fluidityScore,
    budgetCertainty,
    timelineRigidity,
    brandMentions,
    styleKeywords,
  };
}

export function mergeEmailAndDeck(
  email: Extracted,
  deck: Extracted,
): Extracted {
  // email wins for dates/budget/deliverables; deck enriches notes/scripts
  return {
    title: email.title || deck.title,
    client: email.client,
    agency: email.agency,
    producer: email.producer,
    deliverables: email.deliverables || deck.deliverables,
    budgetRaw: email.budgetRaw || deck.budgetRaw,
    timelineRaw: email.timelineRaw || deck.timelineRaw,
    locations: email.locations?.length ? email.locations : deck.locations,
    notes: Array.from(new Set([...(email.notes || []), ...(deck.notes || [])])),
    references: deck.references,
  };
}

export function scoreConfidence(
  extracted: Extracted,
  rawText: string,
): Record<string, number> {
  return {
    title: extracted.title ? 0.9 : 0.4,
    deliverables: extracted.deliverables?.length ? 0.9 : 0.6,
    budgetRaw: extracted.budgetRaw ? 0.9 : 0.6,
    timelineRaw: extracted.timelineRaw ? 0.8 : 0.5,
  };
}

export function buildBriefIntel(
  emailText: string,
  deckText: string,
): BriefIntel {
  const email = extractFieldsFromEmail(emailText || "");
  const deck = extractFieldsFromDeckText(deckText || "");
  const extracted = mergeEmailAndDeck(email, deck);

  const rawText = [emailText, deckText].filter(Boolean).join("\n");
  const inferred = inferSemantics(extracted, rawText);
  const signals = computeSignals(extracted, rawText);
  const confidence = scoreConfidence(extracted, rawText);

  const intel: BriefIntel = {
    extracted,
    inferred,
    signals,
    assets: { posterPage: 1, thumbnails: [], palette: [] },
    confidence,
    evidence: [],
  };

  return intel;
}

// glue to produce tag mapping structures expected by the client
export function buildTagMapping(rawText: string, allTags: Tag[]): TagMapResult {
  const descriptors = extractDescriptors(rawText);
  return mapDescriptorsToTags(descriptors, allTags);
}
