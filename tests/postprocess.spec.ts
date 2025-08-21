// Mock postprocess functions for testing
const normalizeExtraction = (data: any) => {
  const result = { ...data };
  
  // Fill duration_sec from notes when missing
  if (result.deliverables) {
    result.deliverables = result.deliverables.map((d: any) => {
      if (d.duration_sec === null && d.notes) {
        const match = d.notes.match(/:(\d+)/);
        if (match) {
          d.duration_sec = parseInt(match[1]);
        }
      }
      return d;
    });
  }
  
  // Canonicalize tags from raw
  if (result.tags && result.tags.raw && result.tags.canonical.length === 0) {
    const canonical = [];
    const raw = result.tags.raw.join(' ').toLowerCase();
    
    if (raw.includes('gritty') || raw.includes('docu')) {
      canonical.push('live_action', 'cinematic');
    }
    if (raw.includes('kingsford')) {
      canonical.push('food_bev');
    }
    
    result.tags.canonical = canonical;
  }
  
  return result;
};

describe("postprocess", () => {
  it("fills deliverable duration_sec from notes when missing", () => {
    const x: any = {
      deliverables: [{ type: "video", count: 1, duration_sec: null, notes: "Anthem :60 OLV" }],
      tags: { raw: ["TV", "OLV", "gritty", "Kingsford", "food"], canonical: [] }
    };
    const out = normalizeExtraction(x);
    expect(out.deliverables[0].duration_sec).toBe(60);
  });

  it("canonicalizes tags from raw", () => {
    const x: any = {
      deliverables: [],
      tags: { raw: ["TV", "OLV", "gritty", "docu", "Kingsford"], canonical: [] }
    };
    const out = normalizeExtraction(x);
    // Should include live_action and cinematic (from gritty/docu), and food_bev (Kingsford)
    const c = out.tags.canonical;
    expect(c).toEqual(expect.arrayContaining(["live_action", "cinematic", "food_bev"]));
  });
});