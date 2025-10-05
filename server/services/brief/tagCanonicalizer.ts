import distance from 'jaro-winkler';
import { db } from '../../db';
import { tags } from '../../../shared/schema';

/**
 * Tag Canonicalizer - Maps free-form descriptors to canonical tags
 * 
 * Uses fuzzy matching (Jaro-Winkler distance) to find the best matching tags
 * from the existing tag database, reducing tag proliferation and improving
 * consistency across the platform.
 */

interface Descriptor {
  text: string;
  category?: string;
}

interface CanonicalTag {
  id: number;
  name: string;
  category: string;
  type: string;
  weight: string;
  confidence: string;
  source: string | null;
  matchScore: number;
  originalDescriptor: string;
}

interface TagMappingResult {
  mapped_tags: CanonicalTag[];
  canonicalTags: CanonicalTag[];
  rawTagInsights: Array<{
    descriptor: string;
    bestMatch: string | null;
    matchScore: number;
    alternatives: Array<{ name: string; score: number }>;
  }>;
}

const SIMILARITY_THRESHOLD = 0.8; // Minimum similarity score to consider a match
const MAX_ALTERNATIVES = 3; // Maximum number of alternative matches to return

/**
 * Normalize text for comparison
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special chars except hyphens
    .replace(/\s+/g, ' '); // Normalize whitespace
}

/**
 * Calculate similarity between two strings using Jaro-Winkler distance
 */
function calculateSimilarity(str1: string, str2: string): number {
  const normalized1 = normalizeText(str1);
  const normalized2 = normalizeText(str2);
  return distance(normalized1, normalized2);
}

/**
 * Find best matching tag from database
 */
function findBestMatch(
  descriptor: string,
  availableTags: any[],
  categoryFilter?: string
): { bestTag: any | null; score: number; alternatives: Array<{ tag: any; score: number }> } {
  const scores = availableTags
    .filter(tag => !categoryFilter || tag.category === categoryFilter)
    .map(tag => ({
      tag,
      score: calculateSimilarity(descriptor, tag.name)
    }))
    .sort((a, b) => b.score - a.score);

  const bestTag = scores[0]?.score >= SIMILARITY_THRESHOLD ? scores[0].tag : null;
  const alternatives = scores
    .slice(1, MAX_ALTERNATIVES + 1)
    .filter(s => s.score >= SIMILARITY_THRESHOLD * 0.7); // Lower threshold for alternatives

  return {
    bestTag,
    score: scores[0]?.score || 0,
    alternatives
  };
}

/**
 * Map descriptors to canonical tags
 * 
 * @param descriptors - Array of free-form text descriptors or objects with {text, category}
 * @param allTags - Optional pre-fetched tags array (if null, will fetch from database)
 * @returns Mapped canonical tags and insights
 */
export async function mapDescriptorsToTags(
  descriptors: (string | Descriptor)[],
  allTags?: any[]
): Promise<TagMappingResult> {
  console.log('🏷️ Tag Canonicalizer: Processing', descriptors.length, 'descriptors');

  // Fetch all tags from database if not provided
  const availableTags = allTags || await db.select().from(tags);
  console.log('🏷️ Tag Canonicalizer: Loaded', availableTags.length, 'existing tags');

  const mapped_tags: CanonicalTag[] = [];
  const rawTagInsights: TagMappingResult['rawTagInsights'] = [];

  for (const desc of descriptors) {
    const descriptor = typeof desc === 'string' ? desc : desc.text;
    const categoryFilter = typeof desc === 'object' ? desc.category : undefined;

    if (!descriptor || descriptor.trim() === '') {
      continue;
    }

    // Find best matching tag
    const { bestTag, score, alternatives } = findBestMatch(
      descriptor,
      availableTags,
      categoryFilter
    );

    // Add to insights
    rawTagInsights.push({
      descriptor,
      bestMatch: bestTag?.name || null,
      matchScore: score,
      alternatives: alternatives.map(alt => ({
        name: alt.tag.name,
        score: alt.score
      }))
    });

    // If we found a good match, add it to mapped tags
    if (bestTag) {
      const canonicalTag: CanonicalTag = {
        id: bestTag.id,
        name: bestTag.name,
        category: bestTag.category,
        type: bestTag.type,
        weight: bestTag.weight || '1.0',
        confidence: (score * parseFloat(bestTag.confidence || '1.0')).toFixed(2),
        source: bestTag.source,
        matchScore: score,
        originalDescriptor: descriptor
      };

      mapped_tags.push(canonicalTag);
    } else {
      console.log(`⚠️ Tag Canonicalizer: No match found for "${descriptor}" (best score: ${score.toFixed(2)})`);
    }
  }

  console.log('🏷️ Tag Canonicalizer: Mapped', mapped_tags.length, 'of', descriptors.length, 'descriptors');

  return {
    mapped_tags,
    canonicalTags: mapped_tags, // Alias for backward compatibility
    rawTagInsights
  };
}

/**
 * Create new tags for unmapped descriptors
 * (Admin-only operation, should be called after review)
 */
export async function createTagsFromDescriptors(
  descriptors: string[],
  category: string = 'general',
  type: string = 'curator',
  source: string = 'ai_extracted'
): Promise<any[]> {
  const newTags = [];

  for (const descriptor of descriptors) {
    if (!descriptor || descriptor.trim() === '') {
      continue;
    }

    try {
      const [tag] = await db
        .insert(tags)
        .values({
          name: descriptor.toLowerCase().trim(),
          category,
          type,
          source,
          weight: '0.8', // Lower weight for new tags until verified
          confidence: '0.7' // Lower confidence for new tags
        })
        .onConflictDoNothing()
        .returning();

      if (tag) {
        newTags.push(tag);
        console.log(`✅ Tag Canonicalizer: Created new tag "${tag.name}"`);
      }
    } catch (error) {
      console.error(`❌ Tag Canonicalizer: Failed to create tag "${descriptor}":`, error);
    }
  }

  return newTags;
}
