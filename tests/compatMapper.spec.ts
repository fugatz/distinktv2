import { foldStructuredIntoLegacy } from "../server/services/brief/compatMapper";

const EF = (value: any, confidence = "high", confidenceScore = 0.9) => ({ value, confidence, confidenceScore });

describe("compatMapper", () => {
  it("seeds legacy timeline from milestones when missing", () => {
    const fields: any = {
      timelineMilestones: EF([{ name: "Award", date: "2025-10-03" }, { name: "Pre-Bid", date: "2025-09-03" }])
    };
    const out = foldStructuredIntoLegacy(fields);
    expect(out.timeline.value).toMatch(/Award – 2025-10-03/);
    expect(out.timeline.value).toMatch(/Pre-Bid – 2025-09-03/);
  });

  it("builds legacy deliverables strings from structured", () => {
    const fields: any = {
      deliverablesStructured: EF([
        { type: "video", count: 1, duration: ":60", channel: "OLV", notes: "Anthem" },
        { type: "video", count: 2, duration: ":15", channel: "TV/OLV" }
      ])
    };
    const out = foldStructuredIntoLegacy(fields);
    expect(out.deliverables.value.length).toBe(2);
    expect(out.deliverables.value[0]).toMatch(/1 x :60 Anthem OLV/);
    expect(out.deliverables.value[1]).toMatch(/2 x :15 .*TV\/OLV/);
  });

  it("mirrors locations array into single legacy location text", () => {
    const fields: any = { locations: EF(["Likely offshore", "Los Angeles"]) };
    const out = foldStructuredIntoLegacy(fields);
    expect(out.location.value).toBe("Likely offshore, Los Angeles");
  });

  it("mirrors creativeTone into legacy creativeDirection sentence", () => {
    const fields: any = { creativeTone: EF(["cinematic", "gritty", "docu", "playful"]) };
    const out = foldStructuredIntoLegacy(fields);
    expect(out.creativeDirection.value).toMatch(/cinematic, gritty, docu, playful/);
  });

  it("ensures budget min/max null when omitted", () => {
    const fields: any = { budget: { confidence: "low", confidenceScore: 0.2, evidence: "TBD budget" } };
    const out = foldStructuredIntoLegacy(fields);
    expect(out.budget.min).toBeNull();
    expect(out.budget.max).toBeNull();
  });
});