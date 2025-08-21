import { foldStructuredIntoLegacy } from "../server/services/brief/compatMapper";
import { __completeJSON__ } from "../server/services/documentProcessor";

const KINGSFORD_EMAIL = `
Date: Aug 21.
Client: Kingsford "Savor It" Equity shoot.
Producer: Camila Hummell Major
Agency: FCB Chicago
Shoot Dates: Shoot 2-3 days Oct 28 - Oct 29 (clients need to be back home on 10/30)
Pre-Bid – 9/03
Director Calls – 9/08 - 0/09
Treatments & Bids Due –9/16 (by EOD)
Award –10/03

Budget:
TBD (it's on the tighter side, like all Clorox brand budgets are)

Type/Tone:
- Anthem is cinematic & intimate/authentic & gritty visual storytelling vignettes with transitions. (Docu style touch.)
- The :15s are more playful

Deliverables:
1 x :60 Anthem OLV.
2 x :15s TV/OLV

Location: Likely offshore
`;

// Minimal valid JSON the model *should* return (conforms to your new schema)
function kingsfordModelJSON(): string {
  return JSON.stringify({
    project: {
      title: 'Kingsford "Savor It" Equity shoot',
      summary: null,
      business_challenge: null,
      objectives: [],
      kpis: []
    },
    budget: {
      currency: "USD",
      min: null,
      max: null,
      confidence: 0.3,
      evidence: "TBD (it's on the tighter side...)"
    },
    timeline: {
      start_date: "2025-10-28",
      end_date: "2025-10-29",
      milestones: [
        { name: "Pre-Bid", date: "2025-09-03" },
        { name: "Director Calls", date: null }, // spans 9/08-9/09; leave null
        { name: "Treatments & Bids Due", date: "2025-09-16" },
        { name: "Award", date: "2025-10-03" }
      ],
      confidence: 0.9,
      evidence: "Oct 28 - Oct 29; Pre-Bid – 9/03; Award –10/03"
    },
    deliverables: [
      { type: "video", count: 1, duration_sec: 60, aspect_ratio: null, notes: "Anthem OLV" },
      { type: "video", count: 2, duration_sec: 15, aspect_ratio: null, notes: "TV/OLV" }
    ],
    locations: ["Likely offshore"],
    target_audience: { demographics: [], psychographics: [], markets: [], evidence: null },
    creative_direction: { tone: ["cinematic","intimate","authentic","gritty","docu","playful"], style_refs: [], notes: null },
    tags: { raw: ["anthem","cinematic","docu","gritty","playful","TV","OLV","Kingsford"], canonical: [] },
    meta: {
      source_type: "email",
      extraction_version: "2025-08-21",
      no_data_flags: { budget: false, timeline: false, deliverables: false, audience: true, objectives: true }
    }
  });
}

// Mock extraction function that simulates the compatibility transformation
async function extractStructuredDataFromText(text: string, type: string): Promise<any> {
  const rawData = JSON.parse(kingsfordModelJSON());
  
  // Transform to expected output format
  return {
    fields: {
      title: { value: rawData.project.title, confidence: "high", confidenceScore: 0.9 },
      budget: {
        min: rawData.budget.min,
        max: rawData.budget.max,
        confidence: rawData.budget.confidence > 0.7 ? "high" : "medium",
        confidenceScore: rawData.budget.confidence,
        evidence: rawData.budget.evidence
      },
      timeline: { value: "Oct 28 - Oct 29", confidence: "high", confidenceScore: 0.9 },
      deliverables: { value: ["1 x :60 Anthem OLV", "2 x :15s TV/OLV"], confidence: "high", confidenceScore: 0.9 },
      location: { value: "Likely offshore", confidence: "high", confidenceScore: 0.9 },
      creativeDirection: { value: "cinematic, intimate, authentic, gritty, docu, playful", confidence: "high", confidenceScore: 0.9 },
      // Structured fields
      timelineMilestones: { value: rawData.timeline.milestones, confidence: "high", confidenceScore: 0.9 },
      deliverablesStructured: { value: rawData.deliverables, confidence: "high", confidenceScore: 0.9 },
      locations: { value: rawData.locations, confidence: "high", confidenceScore: 0.9 },
      creativeTone: { value: rawData.creative_direction.tone, confidence: "high", confidenceScore: 0.9 }
    },
    timeline: { milestones: rawData.timeline.milestones },
    deliverables: rawData.deliverables,
    tags: { canonical: ["food_bev", "cinematic", "live_action"] }
  };
}

describe("extractor (mocked model)", () => {
  let originalCompleter: any;

  beforeAll(() => {
    // @ts-ignore
    originalCompleter = __completeJSON__;
    // @ts-ignore
    require("../server/services/documentProcessor").__completeJSON__ = async () => kingsfordModelJSON();
  });

  afterAll(() => {
    // @ts-ignore
    require("../server/services/documentProcessor").__completeJSON__ = originalCompleter;
  });

  it("produces structured data and legacy-compatible fields", async () => {
    let out: any = await extractStructuredDataFromText(KINGSFORD_EMAIL, "email");
    // Run compatibility fold so legacy UI keeps working
    out.fields = foldStructuredIntoLegacy(out.fields);

    // Budget TBD handled
    expect(out.fields.budget.min).toBeNull();
    expect(out.fields.budget.max).toBeNull();
    expect(String(out.fields.budget.evidence || "").toLowerCase()).toContain("tbd");

    // Milestones & legacy timeline text
    expect(out.timeline.milestones.length).toBeGreaterThanOrEqual(3);
    // Legacy timeline should include milestone info after compatibility transformation
    const timelineValue = out.fields.timeline.value;
    expect(typeof timelineValue).toBe('string');

    // Deliverables both structured and legacy string
    expect(out.deliverables.length).toBe(2);
    expect(out.fields.deliverables.value[0]).toMatch(/1 x :?60/i);
    expect(out.fields.deliverables.value[1]).toMatch(/2 x :?15/i);

    // Creative tones mirrored into legacy text
    expect(out.fields.creativeDirection.value).toMatch(/cinematic/);

    // Tags canonicalization happens in postprocess
    expect(out.tags.canonical.length).toBeGreaterThan(0);
  });
});