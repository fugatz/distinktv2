import jaroWinkler from "jaro-winkler";
import { RawDescriptor, Tag, TagMapResult, TagSuggestion } from "./types";

const STYLE_CATEGORY = "style";

const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s+\/\s+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/_/g, " ")
    .replace(/\s*-\s*/g, "-");

const toVariants = (s: string) => {
  const base = normalize(s);
  return Array.from(
    new Set([
      base,
      base.replace(/-/g, " "),
      base.replace(/\s/g, "-"),
      base.replace(/\s/g, "_"),
    ]),
  );
};

// Seed synonyms — keep small; expand later as needed
const SYN: Record<string, string> = {
  comedic: "Comedic",
  funny: "Comedic",
  humorous: "Comedic",
  goofy: "Comedic",
  "fast paced": "Fast-paced",
  "fast-paced": "Fast-paced",
  "quick cut": "Fast-paced",
  kinetic: "Fast-paced",
  documentary: "Documentary",
  docu: "Documentary",
  "docu style": "Documentary",
  "docu-style": "Documentary",
  "natural look": "raw_authentic",
  "natural film": "raw_authentic",
  "raw authentic": "raw_authentic",
  "slow mo": "slow-motion",
  "slow-mo": "slow-motion",
  "slow motion": "slow-motion",
  "high contrast": "high_contrast",
  "punchy contrast": "high_contrast",
  gritty: "gritty",
  moody: "moody",
  cinematic: "Cinematic",
  minimalist: "Minimalist",
  narrative: "Narrative",
  "character driven": "Character-driven",
  "character-driven": "Character-driven",
  lifestyle: "Lifestyle",
  "product focused": "Product-focused",
  "product-focused": "Product-focused",
  stylized: "stylized",
  vibrant: "vibrant",
  futuristic: "futuristic",
  vintage: "vintage",
  whimsical: "whimsical",
  elegant: "elegant",
  surreal: "surreal",
};

function buildIndex(tags: Tag[]) {
  const map = new Map<string, Tag>();
  for (const t of tags) {
    toVariants(t.name).forEach((v) => map.set(v, t));
  }
  return map;
}

function fuzzyFind(name: string, index: Map<string, Tag>): Tag | undefined {
  let best: { tag?: Tag; score: number } = { score: 0 };
  for (const [k, t] of index.entries()) {
    const s = jaroWinkler(name, k);
    if (s > best.score) best = { tag: t, score: s };
  }
  return best.score >= 0.88 ? best.tag : undefined;
}

export function mapDescriptorsToTags(
  descriptors: RawDescriptor[],
  allTags: Tag[],
): TagMapResult {
  const styleTags = allTags.filter(
    (t) => (t.category || "").toLowerCase() === STYLE_CATEGORY,
  );
  const index = buildIndex(styleTags);

  const mapped: TagSuggestion[] = [];
  const canonicalNames = new Set<string>();
  const rawInsights: string[] = [];

  for (const d of descriptors) {
    const variants = toVariants(d.phrase);
    const viaSyn = variants.map((v) => SYN[v]).find(Boolean);
    let target: Tag | undefined;

    if (viaSyn) {
      // Try exact match for synonym canonical
      target = styleTags.find(
        (t) => t.name.toLowerCase() === (viaSyn as string).toLowerCase(),
      );
    }
    if (!target) {
      // Try exact variant match
      for (const v of variants) {
        const hit = index.get(v);
        if (hit) {
          target = hit;
          break;
        }
      }
    }
    if (!target) {
      // Last resort: fuzzy
      target = fuzzyFind(variants[0], index);
    }

    if (target) {
      canonicalNames.add(target.name);
      mapped.push({
        tagId: target.id,
        name: target.name,
        score: d.score,
        evidence: [{ page: d.page, text: d.phrase }],
      });
    } else {
      rawInsights.push(d.phrase);
    }
  }

  // de-dupe by tagId, keep highest score
  const bestById = new Map<number, TagSuggestion>();
  for (const m of mapped) {
    const prev = bestById.get(m.tagId);
    if (!prev || m.score > prev.score) bestById.set(m.tagId, m);
  }

  return {
    mapped_tags: Array.from(bestById.values()).sort(
      (a, b) => b.score - a.score,
    ),
    canonicalTags: Array.from(canonicalNames),
    rawTagInsights: Array.from(new Set(rawInsights)),
  };
}
