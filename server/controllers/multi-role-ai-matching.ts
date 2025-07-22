import { Request, Response } from "express";
import { z } from "zod";
import { storage } from "../storage.js";
import * as multiRoleAI from "../services/multi-role-ai-matching";
import { db } from "../db.js";
import { 
  directorProjectMatches, 
  photographerProjectMatches, 
  editorProjectMatches, 
  creatorProjectMatches, 
  directorProfiles, 
  photographerProfiles,
  editorProfiles,
  creatorProfiles,
  users 
} from "../../shared/schema.js";
import { eq, desc } from "drizzle-orm";

// Constants
const DEFAULT_ROLE_REQUIREMENTS = {
  directors: 5,
  photographers: 3,
  editors: 3,
  creators: 3
};

const LOG_PREFIX = "🔍 Multi-Role Matching:";

// Type definitions for better type safety
type RoleType = 'directors' | 'photographers' | 'editors' | 'creators';

interface EnrichedMatch {
  id: number;
  matchScore: number;
  matchReasons: string[];
  matchStrengths: string[];
  matchWeaknesses: string[];
  riskFactors: any[];
  aiAnalysis: any;
}

interface EnrichedDirectorMatch extends EnrichedMatch {
  directorId: number;
  director: {
    id: number;
    name: string;
    email: string;
    photoUrl?: string;
    location?: string;
    experienceLevel?: string;
  };
}

interface EnrichedPhotographerMatch extends EnrichedMatch {
  photographerId: number;
  photographer: {
    id: number;
    name: string;
    email: string;
    photoUrl?: string;
    location?: string;
    specialty?: string;
    experienceLevel?: string;
  };
}

interface EnrichedEditorMatch extends EnrichedMatch {
  editorId: number;
  editor: {
    id: number;
    name: string;
    email: string;
    photoUrl?: string;
    location?: string;
    specialty?: string;
    experienceLevel?: string;
  };
}

interface EnrichedCreatorMatch extends EnrichedMatch {
  creatorId: number;
  creator: {
    id: number;
    name: string;
    email: string;
    photoUrl?: string;
    location?: string;
    total_followers: number;
    avg_engagement_rate: number;
  };
  predictedReach?: number;
}

// Validation schemas
const multiRoleMatchingRequestSchema = z.object({
  roleRequirements: z.object({
    directors: z.number().min(0).max(10).optional(),
    photographers: z.number().min(0).max(10).optional(),
    editors: z.number().min(0).max(10).optional(),
    creators: z.number().min(0).max(10).optional(),
  }).optional(),
  filters: z.object({
    directors: z.object({
      experienceLevel: z.string().optional(),
      location: z.string().optional(),
      budgetRange: z.object({
        min: z.number().optional(),
        max: z.number().optional(),
      }).optional(),
    }).optional(),
    photographers: z.object({
      specialty: z.string().optional(),
      location: z.string().optional(),
      studioAccess: z.boolean().optional(),
    }).optional(),
    editors: z.object({
      specialties: z.array(z.string()).optional(),
      location: z.string().optional(),
      remoteCapable: z.boolean().optional(),
    }).optional(),
    creators: z.object({
      contentType: z.string().optional(),
      platform: z.string().optional(),
      followersRange: z.object({
        min: z.number().optional(),
        max: z.number().optional(),
      }).optional(),
    }).optional(),
  }).optional(),
});

const singleRoleMatchingRequestSchema = z.object({
  topN: z.number().min(1).max(15).default(5),
  filters: z.record(z.any()).optional(),
});

// Helper function for consistent logging
function log(message: string, data?: any) {
  if (data !== undefined) {
    console.log(`${LOG_PREFIX} ${message}`, data);
  } else {
    console.log(`${LOG_PREFIX} ${message}`);
  }
}

// Helper function for error logging
function logError(message: string, error: any) {
  console.error(`${LOG_PREFIX} ERROR: ${message}`, error);
}

// Generic function to safely parse arrays from database
function parseArrayField(field: any): string[] {
  if (Array.isArray(field)) return field;
  if (typeof field === 'string' && field) return field.split(',');
  return [];
}

// Generic function to safely get numeric value
function getNumericValue(value: any, defaultValue: number = 0): number {
  const num = Number(value);
  return isNaN(num) ? defaultValue : num;
}

export async function generateMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    log("Starting multi-role match generation", { projectId });

    // Handle empty request body gracefully
    const requestBody = Object.keys(req.body).length === 0 ? 
      { roleRequirements: DEFAULT_ROLE_REQUIREMENTS } : req.body;
    
    log("Request body", requestBody);

    // Validate request body
    const validationResult = multiRoleMatchingRequestSchema.safeParse(requestBody);
    if (!validationResult.success) {
      log("Validation failed", validationResult.error.errors);
      return res.status(400).json({ 
        error: "Invalid request format",
        details: validationResult.error.errors
      });
    }

    const { roleRequirements = {}, filters = {} } = validationResult.data;

    // Get project details
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check for existing matches first
    const existingMatches = await checkExistingMatches(projectId);
    if (existingMatches.hasMatches) {
      log("Found existing matches", existingMatches.summary);
      const enrichedMatches = await enrichAllMatches(existingMatches);
      return res.json(formatMatchResponse(projectId, project.title, enrichedMatches));
    }

    // No existing matches, generate new ones
    const projectBrief = createProjectBrief(project, roleRequirements);
    const creativePools = await fetchCreativePools(roleRequirements, filters);
    
    log("Creative pools fetched", {
      directors: creativePools.directors?.length || 0,
      photographers: creativePools.photographers?.length || 0,
      editors: creativePools.editors?.length || 0,
      creators: creativePools.creators?.length || 0
    });

    // Generate AI matches with correct options format
    const options = {
      directorsCount: roleRequirements?.directors || DEFAULT_ROLE_REQUIREMENTS.directors,
      photographersCount: roleRequirements?.photographers || DEFAULT_ROLE_REQUIREMENTS.photographers,
      editorsCount: roleRequirements?.editors || DEFAULT_ROLE_REQUIREMENTS.editors,
      creatorsCount: roleRequirements?.creators || DEFAULT_ROLE_REQUIREMENTS.creators
    };
    
    const matches = await multiRoleAI.generateMultiRoleMatches(
      projectBrief,
      creativePools,
      options
    );

    // Save matches to database
    await saveMatchesToDatabase(projectId, matches);

    // Enrich and return matches
    const enrichedMatches = await enrichAIMatches(matches);
    return res.json(formatMatchResponse(projectId, project.title, enrichedMatches));

  } catch (error) {
    logError("Multi-role AI matching failed", error);
    res.status(500).json({ 
      error: "AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Check for existing matches in the database
async function checkExistingMatches(projectId: number) {
  const [directors, photographers, editors, creators] = await Promise.all([
    db.select().from(directorProjectMatches).where(eq(directorProjectMatches.projectId, projectId)),
    db.select().from(photographerProjectMatches).where(eq(photographerProjectMatches.projectId, projectId)),
    db.select().from(editorProjectMatches).where(eq(editorProjectMatches.projectId, projectId)),
    db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId))
  ]);

  return {
    hasMatches: directors.length > 0 || photographers.length > 0 || editors.length > 0 || creators.length > 0,
    directors,
    photographers,
    editors,
    creators,
    summary: {
      directors: directors.length,
      photographers: photographers.length,
      editors: editors.length,
      creators: creators.length
    }
  };
}

// Fetch creative pools based on requirements
async function fetchCreativePools(roleRequirements: any, filters: any) {
  const creativePools: {
    directors?: multiRoleAI.DirectorProfileMatchingData[];
    photographers?: multiRoleAI.PhotographerProfileMatchingData[];
    editors?: multiRoleAI.EditorProfileMatchingData[];
    creators?: multiRoleAI.CreatorProfileMatchingData[];
  } = {};

  const fetchPromises = [];

  if (roleRequirements.directors && roleRequirements.directors > 0) {
    fetchPromises.push(
      storage.getDirectorsForMatching(filters.directors)
        .then(directors => {
          creativePools.directors = directors.map(transformDirectorProfile);
          log(`Fetched ${directors.length} directors`);
        })
    );
  }

  if (roleRequirements.photographers && roleRequirements.photographers > 0) {
    fetchPromises.push(
      storage.getPhotographersForMatching(filters.photographers)
        .then(photographers => {
          creativePools.photographers = photographers.map(transformPhotographerProfile);
          log(`Fetched ${photographers.length} photographers`);
        })
    );
  }

  if (roleRequirements.editors && roleRequirements.editors > 0) {
    fetchPromises.push(
      storage.getEditorsForMatching(filters.editors)
        .then(editors => {
          creativePools.editors = editors.map(transformEditorProfile);
          log(`Fetched ${editors.length} editors`);
        })
    );
  }

  if (roleRequirements.creators && roleRequirements.creators > 0) {
    fetchPromises.push(
      storage.getCreatorsForMatching(filters.creators)
        .then(creators => {
          creativePools.creators = creators.map(transformCreatorProfile);
          log(`Fetched ${creators.length} creators`);
        })
        .catch(error => {
          log("Creator fetching not available", error.message);
        })
    );
  }

  await Promise.all(fetchPromises);
  return creativePools;
}

// Save matches to database
async function saveMatchesToDatabase(projectId: number, matches: any) {
  const savePromises = [];

  if (matches.directors?.length > 0) {
    savePromises.push(
      db.insert(directorProjectMatches).values(
        matches.directors.map((match: any) => ({
          directorId: match.creativeId,
          projectId: projectId,
          matchScore: match.matchScore || 0,
          matchReason: match.matchReasons?.join(', ') || '',
          aiAnalysis: createAIAnalysis(match, 'director'),
          matchStatus: "pending" as const,
          // Use AI-generated metrics if available, otherwise omit
          predictedDeliverables: match.predictedMetrics || undefined,
          riskFactors: match.matchWeaknesses || []
        }))
      )
    );
  }

  if (matches.photographers?.length > 0) {
    savePromises.push(
      db.insert(photographerProjectMatches).values(
        matches.photographers.map((match: any) => ({
          photographerId: match.creativeId,
          projectId: projectId,
          matchScore: match.matchScore || 0,
          matchReason: match.matchReasons?.join(', ') || '',
          aiAnalysis: createAIAnalysis(match, 'photographer'),
          matchStatus: "pending" as const,
          // Use AI-generated metrics if available
          predictedShootMetrics: match.predictedMetrics || undefined,
          riskFactors: match.matchWeaknesses || []
        }))
      )
    );
  }

  if (matches.editors?.length > 0) {
    savePromises.push(
      db.insert(editorProjectMatches).values(
        matches.editors.map((match: any) => ({
          editorId: match.creativeId,
          projectId: projectId,
          matchScore: match.matchScore || 0,
          matchReason: match.matchReasons?.join(', ') || '',
          aiAnalysis: createAIAnalysis(match, 'editor'),
          matchStatus: "pending" as const,
          // Use AI-generated metrics if available
          predictedEditMetrics: match.predictedMetrics || undefined,
          riskFactors: match.matchWeaknesses || []
        }))
      )
    );
  }

  if (matches.creators?.length > 0) {
    savePromises.push(
      db.insert(creatorProjectMatches).values(
        matches.creators.map((match: any) => ({
          creatorId: match.creativeId,
          projectId: projectId,
          matchScore: match.matchScore || 0,
          matchReason: match.matchReasons?.join(', ') || '',
          aiAnalysis: createAIAnalysis(match, 'creator'),
          matchStatus: "pending" as const,
          // Use actual predicted reach from AI if available
          predictedReach: match.predictedReach || match.estimatedReach || 0,
          riskFactors: match.matchWeaknesses || []
        }))
      )
    );
  }

  await Promise.all(savePromises);
  log("Saved matches to database", {
    directors: matches.directors?.length || 0,
    photographers: matches.photographers?.length || 0,
    editors: matches.editors?.length || 0,
    creators: matches.creators?.length || 0
  });
}

// Create AI analysis object with role-specific defaults
function createAIAnalysis(match: any, role: string) {
  const base = {
    creative: match.matchAreas?.creative || 0,
    technical: match.matchAreas?.technical || 0,
    practical: match.matchAreas?.practical || 0,
    personal: match.matchAreas?.personal || 0,
    strengths: match.matchStrengths || [],
    weaknesses: match.matchWeaknesses || [],
    recommendations: [match.recommendationNotes || '']
  };

  // Add role-specific fields only if provided by AI
  switch (role) {
    case 'director':
      return {
        ...base,
        visualStyle: match.matchAreas?.visualStyle,
        storytelling: match.matchAreas?.storytelling
      };
    case 'photographer':
      return {
        ...base,
        aesthetic: match.matchAreas?.aesthetic,
        portfolio: match.matchAreas?.portfolio
      };
    case 'editor':
      return {
        ...base,
        editingStyle: match.matchAreas?.editingStyle,
        softwareProficiency: match.matchAreas?.softwareProficiency
      };
    case 'creator':
      return {
        ...base,
        audienceAlignment: match.matchAreas?.audienceAlignment || match.matchAreas?.personal,
        contentStyleMatch: match.matchAreas?.contentStyleMatch || match.matchAreas?.creative,
        brandSafety: match.matchAreas?.brandSafety,
        performancePrediction: match.matchAreas?.performancePrediction || match.matchAreas?.practical,
        budgetCompatibility: match.matchAreas?.budgetCompatibility || match.matchAreas?.practical,
        availabilityMatch: match.matchAreas?.availabilityMatch || match.matchAreas?.practical
      };
    default:
      return base;
  }
}

// Enrich all matches from database
async function enrichAllMatches(existingMatches: any) {
  const [directors, photographers, editors, creators] = await Promise.all([
    enrichDirectorMatchesFromDB(existingMatches.directors),
    enrichPhotographerMatchesFromDB(existingMatches.photographers),
    enrichEditorMatchesFromDB(existingMatches.editors),
    enrichCreatorMatchesFromDB(existingMatches.creators)
  ]);

  return { directors, photographers, editors, creators };
}

// Enrich AI-generated matches
async function enrichAIMatches(matches: any) {
  const [directors, photographers, editors, creators] = await Promise.all([
    enrichDirectorMatches(matches.directors || []),
    enrichPhotographerMatches(matches.photographers || []),
    enrichEditorMatches(matches.editors || []),
    enrichCreatorMatches(matches.creators || [])
  ]);

  return { directors, photographers, editors, creators };
}

// Generic enrichment function with proper ID extraction
async function enrichMatchesGeneric<T extends EnrichedMatch>(
  matches: any[],
  fetchFunction: (id: number) => Promise<any>,
  transformFunction: (match: any, profile: any) => T | null,
  idExtractor: (match: any) => number
): Promise<T[]> {
  const enrichmentPromises = matches.map(async (match) => {
    try {
      const id = idExtractor(match);
      if (!id || isNaN(id)) {
        logError(`Invalid ID for match`, match);
        return null;
      }
      const profile = await fetchFunction(id);
      return profile ? transformFunction(match, profile) : null;
    } catch (error) {
      logError(`Failed to enrich match`, { match, error });
      return null;
    }
  });

  const results = await Promise.all(enrichmentPromises);
  return results.filter((match) => match !== null) as T[];
}

// Enrich director matches from database
async function enrichDirectorMatchesFromDB(matches: any[]): Promise<EnrichedDirectorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getDirectorWithUserForMatching(id),
    (match, director) => ({
      id: match.directorId,
      directorId: match.directorId,
      matchScore: Math.round(match.matchScore || 0),
      director: {
        id: director.director_profiles.id,
        name: director.users.name || `Director ${director.director_profiles.id}`,
        email: director.users.email,
        photoUrl: director.users.profileImageUrl,
        location: director.director_profiles.location,
        experienceLevel: director.director_profiles.experienceLevel
      },
      matchReasons: match.matchReason ? [match.matchReason] : [],
      matchStrengths: match.aiAnalysis?.strengths || [],
      matchWeaknesses: match.aiAnalysis?.weaknesses || [],
      riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
      aiAnalysis: match.aiAnalysis || {}
    }),
    (match) => match.directorId  // ID extractor for DB records
  );
}

// Enrich photographer matches from database
async function enrichPhotographerMatchesFromDB(matches: any[]): Promise<EnrichedPhotographerMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getPhotographerWithUserForMatching(id),
    (match, photographer) => ({
      id: match.photographerId,
      photographerId: match.photographerId,
      matchScore: Math.round(match.matchScore || 0),
      photographer: {
        id: photographer.photographer_profiles.id,
        name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
        email: photographer.users.email,
        photoUrl: photographer.users.profileImageUrl,
        location: photographer.photographer_profiles.location,
        specialty: photographer.photographer_profiles.specialty?.[0] || undefined, // specialty is array, take first
        experienceLevel: photographer.photographer_profiles.experienceLevel
      },
      matchReasons: match.matchReason ? [match.matchReason] : [],
      matchStrengths: match.aiAnalysis?.strengths || [],
      matchWeaknesses: match.aiAnalysis?.weaknesses || [],
      riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
      aiAnalysis: match.aiAnalysis || {}
    }),
    (match) => match.photographerId  // ID extractor for DB records
  );
}

// Enrich editor matches from database
async function enrichEditorMatchesFromDB(matches: any[]): Promise<EnrichedEditorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getEditorWithUserForMatching(id),
    (match, editor) => ({
      id: match.editorId,
      editorId: match.editorId,
      matchScore: Math.round(match.matchScore || 0),
      editor: {
        id: editor.editor_profiles.id,
        name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
        email: editor.users.email,
        photoUrl: editor.users.profileImageUrl,
        location: editor.editor_profiles.location,
        // Remove specialty if not in editor schema, keep experienceLevel
        specialty: editor.editor_profiles.specialties?.[0] || undefined,
        experienceLevel: editor.editor_profiles.experienceLevel
      },
      matchReasons: match.matchReason ? [match.matchReason] : [],
      matchStrengths: match.aiAnalysis?.strengths || [],
      matchWeaknesses: match.aiAnalysis?.weaknesses || [],
      riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
      aiAnalysis: match.aiAnalysis || {}
    }),
    (match) => match.editorId  // ID extractor for DB records
  );
}

// Enrich creator matches from database
async function enrichCreatorMatchesFromDB(matches: any[]): Promise<EnrichedCreatorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getCreatorWithUserForMatching(id),
    (match, creator) => ({
      id: match.creatorId,
      creatorId: match.creatorId,
      matchScore: Math.round(match.matchScore || 0),
      creator: {
        id: creator.creator_profiles.id,
        name: creator.users.name || `Creator ${creator.creator_profiles.id}`,
        email: creator.users.email,
        photoUrl: creator.users.profileImageUrl,
        location: creator.creator_profiles.location,
        total_followers: creator.creator_profiles.followerCount || 0,
        avg_engagement_rate: creator.creator_profiles.engagementRate || 0
      },
      matchReasons: match.matchReason ? [match.matchReason] : [],
      matchStrengths: match.strengths ? match.strengths.split(',') : (match.aiAnalysis?.strengths || []),
      matchWeaknesses: match.concerns ? match.concerns.split(',') : (match.aiAnalysis?.weaknesses || []),
      predictedReach: match.predictedReach || 0,
      riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
      aiAnalysis: match.aiAnalysis || {}
    }),
    (match) => match.creatorId  // ID extractor for DB records
  );
}

// Format the final response
function formatMatchResponse(projectId: number, projectTitle: string, matches: any) {
  const summary = {
    directorsFound: matches.directors.length,
    photographersFound: matches.photographers.length,
    editorsFound: matches.editors.length,
    creatorsFound: matches.creators.length,
    totalMatches: matches.directors.length + matches.photographers.length + 
                  matches.editors.length + matches.creators.length
  };

  return {
    projectId,
    projectTitle,
    matches,
    summary
  };
}

// Helper functions to enrich AI results with profile data
async function enrichDirectorMatches(matches: any[]): Promise<EnrichedDirectorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getDirectorWithUserForMatching(id),
    (match, director) => ({
      id: match.creativeId,
      directorId: match.creativeId,
      matchScore: Math.round(match.matchScore),
      director: {
        id: director.director_profiles.id,
        name: director.users.name || `Director ${director.director_profiles.id}`,
        email: director.users.email,
        photoUrl: director.users.profileImageUrl,
        location: director.director_profiles.location,
        experienceLevel: director.director_profiles.experienceLevel
      },
      matchReasons: match.matchReasons || [],
      matchStrengths: match.matchStrengths || [],
      matchWeaknesses: match.matchWeaknesses || [],
      riskFactors: match.matchWeaknesses || [],
      aiAnalysis: match.creativeProfile || {}
    }),
    (match) => match.creativeId  // ID extractor for AI-generated matches
  );
}

async function enrichPhotographerMatches(matches: any[]): Promise<EnrichedPhotographerMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getPhotographerWithUserForMatching(id),
    (match, photographer) => ({
      id: match.creativeId,
      photographerId: match.creativeId,
      matchScore: Math.round(match.matchScore),
      photographer: {
        id: photographer.photographer_profiles.id,
        name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
        email: photographer.users.email,
        photoUrl: photographer.users.profileImageUrl,
        location: photographer.photographer_profiles.location,
        specialty: photographer.photographer_profiles.specialty?.[0] || undefined, // specialty is array, take first
        experienceLevel: photographer.photographer_profiles.experienceLevel
      },
      matchReasons: match.matchReasons || [],
      matchStrengths: match.matchStrengths || [],
      matchWeaknesses: match.matchWeaknesses || [],
      riskFactors: match.matchWeaknesses || [],
      aiAnalysis: match.creativeProfile || {}
    }),
    (match) => match.creativeId  // ID extractor for AI-generated matches
  );
}

async function enrichEditorMatches(matches: any[]): Promise<EnrichedEditorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getEditorWithUserForMatching(id),
    (match, editor) => ({
      id: match.creativeId,
      editorId: match.creativeId,
      matchScore: Math.round(match.matchScore),
      editor: {
        id: editor.editor_profiles.id,
        name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
        email: editor.users.email,
        photoUrl: editor.users.profileImageUrl,
        location: editor.editor_profiles.location,
        specialty: editor.editor_profiles.specialties?.[0] || undefined,
        experienceLevel: editor.editor_profiles.experienceLevel
      },
      matchReasons: match.matchReasons || [],
      matchStrengths: match.matchStrengths || [],
      matchWeaknesses: match.matchWeaknesses || [],
      riskFactors: match.matchWeaknesses || [],
      aiAnalysis: match.creativeProfile || {}
    }),
    (match) => match.creativeId  // ID extractor for AI-generated matches
  );
}

async function enrichCreatorMatches(matches: any[]): Promise<EnrichedCreatorMatch[]> {
  return enrichMatchesGeneric(
    matches,
    (id) => storage.getCreatorWithUserForMatching(id),
    (match, creator) => ({
      id: match.creativeId,
      creatorId: match.creativeId,
      matchScore: Math.round(match.matchScore),
      creator: {
        id: creator.creator_profiles.id,
        name: creator.users.name || `Creator ${creator.creator_profiles.id}`,
        email: creator.users.email,
        photoUrl: creator.users.profileImageUrl,
        location: creator.creator_profiles.location,
        total_followers: creator.creator_profiles.followerCount || 0,
        avg_engagement_rate: creator.creator_profiles.engagementRate || 0
      },
      matchReasons: match.matchReasons || [],
      matchStrengths: match.matchStrengths || [],
      matchWeaknesses: match.matchWeaknesses || [],
      predictedReach: match.creativeProfile?.marketPositioning || 0,
      riskFactors: match.matchWeaknesses || [],
      aiAnalysis: match.creativeProfile || {}
    }),
    (match) => match.creativeId  // ID extractor for AI-generated matches
  );
}

// Single role matching endpoints
export async function generateDirectorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const directors = await storage.getDirectorsForMatching(filters);
    const directorProfiles = directors.map(transformDirectorProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generateDirectorMatches(projectBrief, directorProfiles, topN);

    res.json({ matches });

  } catch (error) {
    logError("Director AI matching failed", error);
    res.status(500).json({ 
      error: "Director AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function generatePhotographerMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const photographers = await storage.getPhotographersForMatching(filters);
    const photographerProfiles = photographers.map(transformPhotographerProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generatePhotographerMatches(projectBrief, photographerProfiles, topN);

    res.json({ matches });

  } catch (error) {
    logError("Photographer AI matching failed", error);
    res.status(500).json({ 
      error: "Photographer AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function generateEditorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const editors = await storage.getEditorsForMatching(filters);
    const editorProfiles = editors.map(transformEditorProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generateEditorMatches(projectBrief, editorProfiles, topN);

    res.json({ matches });

  } catch (error) {
    logError("Editor AI matching failed", error);
    res.status(500).json({ 
      error: "Editor AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Helper functions
function createProjectBrief(project: any, roleRequirements?: any): multiRoleAI.ProjectBriefMatchingData {
  const brief: multiRoleAI.ProjectBriefMatchingData = {
    id: project.id,
    title: project.title,
    description: project.description || "",
    budget: {
      min: project.budgetMin || project.extractedBudgetMin || 50000,
      max: project.budgetMax || project.extractedBudgetMax || 500000,
    },
    timeline: {
      start: new Date().toISOString(),
      end: project.deadline ? new Date(project.deadline).toISOString() : 
           new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    },
    location: project.location || "Remote",
    industry: "Commercial",
    requiredExperience: "Senior",
    visualStyle: ["Modern", "Professional"],
    requiredSkills: ["Commercial Production"],
    preferredApproach: "Collaborative",
    clientPreferences: "High quality production",
    additionalDetails: project.brief || "",
    locationDetails: {
      country: project.shootCountry || "",
      city: project.shootCity || "",
      coordinates: project.shootLat && project.shootLng ? {
        lat: project.shootLat,
        lng: project.shootLng
      } : undefined,
      allowRemote: project.allowRemote || false,
      localTalentPreferred: project.localTalentPreferred || false
    }
  };

  if (roleRequirements) {
    brief.roleRequirements = {
      directors: roleRequirements.directors ? 
        { count: roleRequirements.directors, priority: 'primary' } : undefined,
      photographers: roleRequirements.photographers ? 
        { count: roleRequirements.photographers, priority: 'primary' } : undefined,
      editors: roleRequirements.editors ? 
        { count: roleRequirements.editors, priority: 'primary' } : undefined,
      creators: roleRequirements.creators ? 
        { count: roleRequirements.creators, priority: 'primary' } : undefined,
    };
  }

  return brief;
}

// Transform functions with improved type safety and error handling
function transformDirectorProfile(director: any): multiRoleAI.DirectorProfileMatchingData {
  return {
    id: director.id,
    name: `Director ${director.id}`,
    bio: director.bio || "",
    location: director.location || "",
    experienceLevel: director.experienceLevel || "intermediate",
    geographicProfile: {
      baseLocation: director.location || "",
      territories: parseArrayField(director.territories),
      availableRegions: [director.location || ""],
      travelWillingness: director.travelWillingness || "medium",
      remoteCapable: director.remoteCapable || false,
      travelDayRateMultiplier: getNumericValue(director.travelDayRateMultiplier, 1.5),
      passports: parseArrayField(director.passports).length > 0 ? 
                 parseArrayField(director.passports) : ["US"],
      workRestrictions: director.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: director.locationStrategy || "anywhere",
      preferredCountries: parseArrayField(director.preferredCountries),
      excludedCountries: parseArrayField(director.excludedCountries),
      homeBaseCity: director.homeBaseCity || director.location || "",
      homeBaseCountry: director.homeBaseCountry || "",
      homeLat: director.homeLat,
      homeLng: director.homeLng,
      maxTravelDistance: getNumericValue(director.maxTravelDistance, 1000),
      remoteWorkAvailable: director.remoteWorkAvailable || false,
      locationNotes: director.locationNotes || ""
    }
  };
}

function transformPhotographerProfile(photographer: any): multiRoleAI.PhotographerProfileMatchingData {
  return {
    id: photographer.id,
    name: `Photographer ${photographer.id}`,
    bio: photographer.bio || "",
    location: photographer.location || "",
    experienceLevel: photographer.experienceLevel || "intermediate",
    specialty: photographer.specialty || "",
    shootingStyle: photographer.shootingStyle || "",
    equipmentList: photographer.equipmentList || "",
    studioAccess: photographer.studioAccess || false,
    studioLocation: photographer.studioLocation || "",
    publicationCredits: photographer.publicationCredits || "",
    postProductionCapable: photographer.postProductionCapable || false,
    territories: parseArrayField(photographer.territories),
    dayRate: getNumericValue(photographer.dayRate, 0),
    passports: parseArrayField(photographer.passports),
    workRestrictions: photographer.workRestrictions || "",
    portfolioUrls: parseArrayField(photographer.portfolioUrls),
    geographicProfile: {
      baseLocation: photographer.location || "",
      territories: parseArrayField(photographer.territories),
      travelWillingness: photographer.travelWillingness || "medium",
      remoteCapable: photographer.remoteWorkAvailable || 
                     photographer.postProductionCapable || false,
      passports: parseArrayField(photographer.passports).length > 0 ? 
                 parseArrayField(photographer.passports) : ["US"],
      workRestrictions: photographer.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: photographer.locationStrategy || "anywhere",
      preferredCountries: parseArrayField(photographer.preferredCountries),
      excludedCountries: parseArrayField(photographer.excludedCountries),
      homeBaseCity: photographer.homeBaseCity || photographer.location || "",
      homeBaseCountry: photographer.homeBaseCountry || "",
      homeLat: photographer.homeLat,
      homeLng: photographer.homeLng,
      maxTravelDistance: getNumericValue(photographer.maxTravelDistance, 1000),
      remoteWorkAvailable: photographer.remoteWorkAvailable || false,
      locationNotes: photographer.locationNotes || ""
    }
  };
}

function transformEditorProfile(editor: any): multiRoleAI.EditorProfileMatchingData {
  return {
    id: editor.id,
    name: `Editor ${editor.id}`,
    bio: editor.bio || "",
    location: editor.location || "",
    experienceLevel: editor.experienceLevel || "intermediate",
    softwareProficiency: editor.softwareProficiency || "",
    editingStyle: editor.editingStyle || "",
    specialties: parseArrayField(editor.specialties),
    colorGradingCapable: editor.colorGradingCapable || false,
    motionGraphicsCapable: editor.motionGraphicsCapable || false,
    soundDesignCapable: editor.soundDesignCapable || false,
    hardwareSetup: editor.hardwareSetup || "",
    remoteCapable: editor.remoteCapable || false,
    territories: parseArrayField(editor.territories),
    dayRate: getNumericValue(editor.dayRate, 0),
    passports: parseArrayField(editor.passports),
    workRestrictions: editor.workRestrictions || "",
    portfolioUrls: parseArrayField(editor.portfolioUrls),
    geographicProfile: {
      baseLocation: editor.location || "",
      territories: parseArrayField(editor.territories),
      travelWillingness: editor.travelWillingness || 
                         (editor.remoteCapable ? "high" : "medium"),
      remoteCapable: editor.remoteCapable || false,
      passports: parseArrayField(editor.passports).length > 0 ? 
                 parseArrayField(editor.passports) : ["US"],
      workRestrictions: editor.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: editor.locationStrategy || "anywhere",
      preferredCountries: parseArrayField(editor.preferredCountries),
      excludedCountries: parseArrayField(editor.excludedCountries),
      homeBaseCity: editor.homeBaseCity || editor.location || "",
      homeBaseCountry: editor.homeBaseCountry || "",
      homeLat: editor.homeLat,
      homeLng: editor.homeLng,
      maxTravelDistance: getNumericValue(editor.maxTravelDistance, 1000),
      remoteWorkAvailable: editor.remoteWorkAvailable || editor.remoteCapable || false,
      locationNotes: editor.locationNotes || ""
    }
  };
}

function transformCreatorProfile(creator: any): multiRoleAI.CreatorProfileMatchingData {
  return {
    id: creator.id,
    name: `Creator ${creator.id}`,
    bio: creator.bio || "",
    location: creator.location || "",
    contentNiches: parseArrayField(creator.contentNiches),
    platforms: parseArrayField(creator.platforms),
    contentTypes: parseArrayField(creator.contentTypes),
    experienceLevel: creator.experienceLevel || "intermediate",
    totalFollowers: getNumericValue(creator.totalFollowers, 0),
    avgEngagementRate: getNumericValue(creator.avgEngagementRate, 0),
    campaignTypes: parseArrayField(creator.campaignTypes),
    brandCollaborations: creator.brandCollaborations || "",
    contentProductionLevel: creator.contentProductionLevel || "intermediate",
    languages: parseArrayField(creator.languages),
    contentPackageRates: creator.contentPackageRates || {},
    geographicProfile: {
      baseLocation: creator.location || "",
      territories: parseArrayField(creator.territories),
      travelWillingness: creator.travelWillingness || "medium",
      remoteCapable: true,
      passports: parseArrayField(creator.passports).length > 0 ? 
                 parseArrayField(creator.passports) : ["US"],
      workRestrictions: creator.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: creator.locationStrategy || "anywhere",
      preferredCountries: parseArrayField(creator.preferredCountries),
      excludedCountries: parseArrayField(creator.excludedCountries),
      homeBaseCity: creator.homeBaseCity || creator.location || "",
      homeBaseCountry: creator.homeBaseCountry || "",
      homeLat: creator.homeLat,
      homeLng: creator.homeLng,
      maxTravelDistance: getNumericValue(creator.maxTravelDistance, 1000),
      remoteWorkAvailable: true,
      locationNotes: creator.locationNotes || ""
    }
  };
}

// GET endpoints to retrieve saved matches
export async function getMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    log(`Retrieving saved multi-role matches for project ${projectId}`);

    const existingMatches = await checkExistingMatches(projectId);
    
    if (!existingMatches.hasMatches) {
      log(`No saved matches found for project ${projectId}`);
      return res.json(formatMatchResponse(projectId, "Unknown Project", {
        directors: [],
        photographers: [],
        editors: [],
        creators: []
      }));
    }

    const enrichedMatches = await enrichAllMatches(existingMatches);
    const project = await storage.getProject(projectId);
    
    log("Multi-role matching retrieval completed", existingMatches.summary);
    
    return res.json(formatMatchResponse(
      projectId, 
      project?.title || "Unknown Project", 
      enrichedMatches
    ));

  } catch (error) {
    logError("Error retrieving multi-role matches", error);
    res.status(500).json({
      error: "Failed to retrieve matches",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Individual role GET endpoints
export async function getDirectorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const matches = await db.select()
      .from(directorProjectMatches)
      .where(eq(directorProjectMatches.projectId, projectId));
    
    const enriched = await enrichDirectorMatchesFromDB(matches);
    return res.json({ directors: enriched });

  } catch (error) {
    logError("Error retrieving director matches", error);
    res.status(500).json({ error: "Failed to retrieve director matches" });
  }
}

export async function getPhotographerMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const matches = await db.select()
      .from(photographerProjectMatches)
      .where(eq(photographerProjectMatches.projectId, projectId));
    
    const enriched = await enrichPhotographerMatchesFromDB(matches);
    return res.json({ photographers: enriched });

  } catch (error) {
    logError("Error retrieving photographer matches", error);
    res.status(500).json({ error: "Failed to retrieve photographer matches" });
  }
}

export async function getEditorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const matches = await db.select()
      .from(editorProjectMatches)
      .where(eq(editorProjectMatches.projectId, projectId));
    
    const enriched = await enrichEditorMatchesFromDB(matches);
    return res.json({ editors: enriched });

  } catch (error) {
    logError("Error retrieving editor matches", error);
    res.status(500).json({ error: "Failed to retrieve editor matches" });
  }
}

export async function getCreatorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const matches = await db.select()
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, projectId));
    
    const enriched = await enrichCreatorMatchesFromDB(matches);
    return res.json({ creators: enriched });

  } catch (error) {
    logError("Error retrieving creator matches", error);
    res.status(500).json({ error: "Failed to retrieve creator matches" });
  }
}