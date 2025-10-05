import { db } from '../db';
import {
  tags,
  directorTags,
  photographerTags,
  editorTags,
  creatorTags,
  projectTags,
  tagAssignments
} from '../../shared/schema';
import { eq, inArray } from 'drizzle-orm';

/**
 * Tag Loader Service - Fetches and categorizes tags for profiles and projects
 * 
 * Separates tags into:
 * - User-selected tags (type: "self") - Self-identified skills and preferences
 * - System-curated tags (type: "curator") - Admin-verified expertise and attributes
 * - Project tags - Requirements extracted from project briefs
 */

export interface TagWithMetadata {
  id: number;
  name: string;
  category: string;
  type: string;
  weight: string;
  confidence: string;
  source: string | null;
}

export interface CategorizedTags {
  userSelectedTags: TagWithMetadata[]; // type: "self"
  systemCuratedTags: TagWithMetadata[]; // type: "curator"
  allTags: TagWithMetadata[];
  tagNames: string[]; // Flat array of all tag names for backward compatibility
}

export interface ProjectTagsData {
  projectTags: TagWithMetadata[];
  tagNames: string[];
}

/**
 * Fetch and categorize tags for a director profile
 */
export async function loadDirectorTags(directorProfileId: number): Promise<CategorizedTags> {
  const directorTagRecords = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(directorTags)
    .innerJoin(tags, eq(directorTags.tagId, tags.id))
    .where(eq(directorTags.directorId, directorProfileId));

  return categorizeTags(directorTagRecords);
}

/**
 * Fetch and categorize tags for a photographer profile
 */
export async function loadPhotographerTags(photographerProfileId: number): Promise<CategorizedTags> {
  const photographerTagRecords = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(photographerTags)
    .innerJoin(tags, eq(photographerTags.tagId, tags.id))
    .where(eq(photographerTags.photographerId, photographerProfileId));

  return categorizeTags(photographerTagRecords);
}

/**
 * Fetch and categorize tags for an editor profile
 */
export async function loadEditorTags(editorProfileId: number): Promise<CategorizedTags> {
  const editorTagRecords = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(editorTags)
    .innerJoin(tags, eq(editorTags.tagId, tags.id))
    .where(eq(editorTags.editorId, editorProfileId));

  return categorizeTags(editorTagRecords);
}

/**
 * Fetch and categorize tags for a creator profile
 */
export async function loadCreatorTags(creatorProfileId: number): Promise<CategorizedTags> {
  const creatorTagRecords = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(creatorTags)
    .innerJoin(tags, eq(creatorTags.tagId, tags.id))
    .where(eq(creatorTags.creatorId, creatorProfileId));

  return categorizeTags(creatorTagRecords);
}

/**
 * Fetch tags for a project
 */
export async function loadProjectTags(projectId: number): Promise<ProjectTagsData> {
  const projectTagRecords = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(projectTags)
    .innerJoin(tags, eq(projectTags.tagId, tags.id))
    .where(eq(projectTags.projectId, projectId));

  return {
    projectTags: projectTagRecords.map(t => ({
      id: t.id,
      name: t.name,
      category: t.category,
      type: t.type,
      weight: t.weight || '1.0',
      confidence: t.confidence || '1.0',
      source: t.source
    })),
    tagNames: projectTagRecords.map(t => t.name)
  };
}

/**
 * Fetch tags using the tag_assignments junction table
 * (More flexible, works across all roles)
 */
export async function loadUserTagsByAssignments(
  userId: number,
  role: string
): Promise<CategorizedTags> {
  const assignedTags = await db
    .select({
      id: tags.id,
      name: tags.name,
      category: tags.category,
      type: tags.type,
      weight: tags.weight,
      confidence: tags.confidence,
      source: tags.source,
    })
    .from(tagAssignments)
    .innerJoin(tags, eq(tagAssignments.tagId, tags.id))
    .where(eq(tagAssignments.userId, userId));

  return categorizeTags(assignedTags);
}

/**
 * Helper function to categorize tags by type
 */
function categorizeTags(tagRecords: any[]): CategorizedTags {
  const userSelectedTags: TagWithMetadata[] = [];
  const systemCuratedTags: TagWithMetadata[] = [];

  for (const tag of tagRecords) {
    const tagData: TagWithMetadata = {
      id: tag.id,
      name: tag.name,
      category: tag.category,
      type: tag.type,
      weight: tag.weight || '1.0',
      confidence: tag.confidence || '1.0',
      source: tag.source
    };

    if (tag.type === 'self') {
      userSelectedTags.push(tagData);
    } else if (tag.type === 'curator') {
      systemCuratedTags.push(tagData);
    }
  }

  console.log(`🏷️ Tag Loader: Categorized ${tagRecords.length} tags (User: ${userSelectedTags.length}, System: ${systemCuratedTags.length})`);

  const allTags = tagRecords.map(t => ({
    id: t.id,
    name: t.name,
    category: t.category,
    type: t.type,
    weight: t.weight || '1.0',
    confidence: t.confidence || '1.0',
    source: t.source
  }));

  return {
    userSelectedTags,
    systemCuratedTags,
    allTags,
    tagNames: allTags.map(t => t.name) // Flat array for backward compatibility
  };
}

/**
 * Get tag names only (for quick lookups)
 */
export function getTagNames(categorizedTags: CategorizedTags): {
  userTagNames: string[];
  systemTagNames: string[];
  allTagNames: string[];
} {
  return {
    userTagNames: categorizedTags.userSelectedTags.map(t => t.name),
    systemTagNames: categorizedTags.systemCuratedTags.map(t => t.name),
    allTagNames: categorizedTags.allTags.map(t => t.name)
  };
}

/**
 * Calculate weighted tag importance
 * Curator tags get higher weight by default
 */
export function calculateTagWeights(categorizedTags: CategorizedTags): {
  tagName: string;
  weight: number;
  confidence: number;
  type: string;
}[] {
  const weights = [];

  for (const tag of categorizedTags.systemCuratedTags) {
    weights.push({
      tagName: tag.name,
      weight: parseFloat(tag.weight) * 1.5, // 50% boost for curator tags
      confidence: parseFloat(tag.confidence),
      type: 'curator'
    });
  }

  for (const tag of categorizedTags.userSelectedTags) {
    weights.push({
      tagName: tag.name,
      weight: parseFloat(tag.weight),
      confidence: parseFloat(tag.confidence),
      type: 'self'
    });
  }

  return weights.sort((a, b) => b.weight * b.confidence - a.weight * a.confidence);
}
