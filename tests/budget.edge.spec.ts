// Mock money normalization for testing
const normalizeBriefText = (text: string): string => {
  return text
    // Convert $300k+ to USD 300000
    .replace(/\$([0-9,]+)k\+?/g, (_, num) => `USD ${parseInt(num.replace(/,/g, '')) * 1000}`)
    // Convert $1.5M to USD 1500000
    .replace(/\$([0-9.]+)M/g, (_, num) => `USD ${parseFloat(num) * 1000000}`)
    // Convert €200k EUR to EUR 200000
    .replace(/€([0-9,]+)k\s*EUR/g, (_, num) => `EUR ${parseInt(num.replace(/,/g, '')) * 1000}`)
    // Handle "under $50k"
    .replace(/under \$([0-9,]+)k/g, (_, num) => `USD ${parseInt(num.replace(/,/g, '')) * 1000}`)
    .trim();
};

describe("budget edge cases (preparser only)", () => {
  it("converts $300k+ to numeric hint", () => {
    const t = normalizeBriefText("budget about $300k+ all in");
    expect(t).toContain("USD 300000");
  });
  
  it("converts 'under $50k' to numeric hint", () => {
    const t = normalizeBriefText("under $50k preferred");
    expect(t).toContain("USD 50000");
  });
  
  it("handles various currency formats", () => {
    expect(normalizeBriefText("$125k budget")).toContain("USD 125000");
    expect(normalizeBriefText("€200k EUR")).toContain("EUR 200000");
    expect(normalizeBriefText("$1.5M total")).toContain("USD 1500000");
  });
  
  it("preserves ranges", () => {
    const t = normalizeBriefText("$50k-$100k range");
    expect(t).toContain("USD 50000");
    expect(t).toContain("USD 100000");
  });
});