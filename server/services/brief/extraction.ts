import { mapDescriptorsToTags } from './tagCanonicalizer';

// Brief intelligence extraction - placeholder
export function buildBriefIntel(emailText: string, deckText: string) {
  // Placeholder implementation for brief intelligence
  console.log('buildBriefIntel called with:', { emailText: !!emailText, deckText: !!deckText });
  return {
    extracted: {},
    inferred: {},
    signals: {},
    tags: {},
    confidence: {},
    evidence: [],
    assets: {
      posterPage: undefined,
      thumbnails: [],
      palette: []
    }
  };
}

/**
 * Maps free-form tag descriptors to canonical tags using fuzzy matching
 * @param content - Raw content containing potential tag descriptors
 * @param allTags - Pre-fetched tags array (optional, will fetch if not provided)
 * @returns Tag mapping result with canonical tags and insights
 */
export async function buildTagMapping(content: string, allTags?: any[]) {
  console.log('🏷️ buildTagMapping: Processing content for tag extraction');
  
  // Extract potential tag descriptors from content
  // For now, we'll use simple keyword extraction
  // In a real implementation, this would be more sophisticated
  const descriptors = extractDescriptorsFromContent(content);
  
  if (descriptors.length === 0) {
    console.log('🏷️ buildTagMapping: No descriptors found in content');
    return {
      mapped_tags: [],
      canonicalTags: [],
      rawTagInsights: []
    };
  }
  
  // Use the tag canonicalizer to map descriptors to canonical tags
  console.log(`🏷️ buildTagMapping: Mapping ${descriptors.length} descriptors to canonical tags`);
  const result = await mapDescriptorsToTags(descriptors, allTags);
  
  console.log(`✅ buildTagMapping: Mapped ${result.mapped_tags.length} tags`);
  return result;
}

/**
 * Extract potential tag descriptors from brief content
 * This is a simple implementation - could be enhanced with NLP
 */
function extractDescriptorsFromContent(content: string): string[] {
  if (!content || content.trim() === '') {
    return [];
  }
  
  // Simple keyword extraction based on common patterns
  // This would typically be done by the AI extraction system
  const keywords: string[] = [];
  
  // Look for common patterns like "looking for X", "need X", "require X"
  const patterns = [
    /looking for (\w+(?:\s+\w+)?)/gi,
    /need(?:s?) (\w+(?:\s+\w+)?)/gi,
    /require(?:s?) (\w+(?:\s+\w+)?)/gi,
    /seeking (\w+(?:\s+\w+)?)/gi,
    /want(?:s?) (\w+(?:\s+\w+)?)/gi
  ];
  
  patterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      const keyword = match[1].toLowerCase().trim();
      if (keyword.length > 2 && !keywords.includes(keyword)) {
        keywords.push(keyword);
      }
    }
  });
  
  return keywords;
}