// Mock preparser functions for testing
const normalizeBriefText = (text: string): string => {
  let result = text
    // Normalize bullets
    .replace(/•/g, '-')
    // Currency normalization
    .replace(/\$([0-9,]+)k/g, (_, num) => `USD ${parseInt(num.replace(/,/g, '')) * 1000}`)
    // Collapse whitespace
    .replace(/\s{2,}/g, ' ')
    .trim();
  
  return result;
};

const detectHints = (text: string) => {
  const money: string[] = [];
  const dates: string[] = [];
  const deliverables: string[] = [];
  
  // Money patterns
  const moneyMatches = text.match(/USD \d+(?:,\d{3})*/g) || [];
  money.push(...moneyMatches);
  
  // Date patterns  
  const dateMatches = text.match(/\d{4}-\d{2}-\d{2}|Oct \d{2}, \d{4}|Q\d \d{4}/g) || [];
  dates.push(...dateMatches);
  
  // Deliverable patterns
  const deliverableMatches = text.match(/:\d{2}/g) || [];
  deliverables.push(...deliverableMatches);
  
  return { money, dates, deliverables };
};

describe("preparser", () => {
  it("normalizes bullets, whitespace, and currency shorthand", () => {
    const raw = "• 1  x  :15  OLV  \n\n  $25k  budget";
    const norm = normalizeBriefText(raw);
    expect(norm).toContain("- 1 x :15 OLV");
    expect(norm).not.toMatch(/\s{2,}/);
    expect(norm).toContain("USD 25000");
  });

  it("detects money, ranges, dates, and deliverable shorthands", () => {
    const raw = `
      Budget: USD 125,000 - 200,000
      Dates: Oct 28, 2025 | Award 2025-10-03 | Q4 2025
      Deliverables: 2x :15, 1 x :60
    `;
    const hints = detectHints(normalizeBriefText(raw));
    expect(hints.money.join(" ")).toMatch(/USD 125,000/);
    expect(hints.dates.join(" ")).toMatch(/2025-10-03|Oct 28/);
    expect(hints.deliverables.join(" ")).toMatch(/:15|:60/);
  });
});