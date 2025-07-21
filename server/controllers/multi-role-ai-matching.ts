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

export async function generateMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    console.log(`🔍 Raw request body:`, req.body);
    console.log(`🔍 Request body type:`, typeof req.body);
    console.log(`🔍 Request headers:`, req.headers);

    // Debug the actual request body received
    console.log(`🔍 Raw request body keys:`, Object.keys(req.body));
    console.log(`🔍 Raw request body length:`, Object.keys(req.body).length);
    
    // If body is empty, provide default for testing
    const requestBody = Object.keys(req.body).length === 0 ? 
      { roleRequirements: { directors: 5, photographers: 3, editors: 3, creators: 3 } } : req.body;
    
    console.log(`🔍 Using request body:`, requestBody);

    // Validate request body
    const validationResult = multiRoleMatchingRequestSchema.safeParse(requestBody);
    if (!validationResult.success) {
      console.log(`🔍 Validation failed:`, validationResult.error.errors);
      return res.status(400).json({ 
        error: "Invalid request format",
        details: validationResult.error.errors
      });
    }

    const { roleRequirements = {}, filters = {} } = validationResult.data;
    console.log(`🔍 Parsed roleRequirements:`, roleRequirements);
    console.log(`🔍 Parsed filters:`, filters);

    // Get project details
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Prepare project brief for AI matching
    const projectBrief: multiRoleAI.ProjectBriefMatchingData = {
      id: project.id,
      title: project.title,
      description: project.description || "",
      budget: {
        min: project.budgetMin || project.extractedBudgetMin || 50000,
        max: project.budgetMax || project.extractedBudgetMax || 500000,
      },
      timeline: {
        start: new Date().toISOString(),
        end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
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
      },
      roleRequirements: {
        directors: roleRequirements.directors ? { count: roleRequirements.directors, priority: 'primary' } : undefined,
        photographers: roleRequirements.photographers ? { count: roleRequirements.photographers, priority: 'primary' } : undefined,
        editors: roleRequirements.editors ? { count: roleRequirements.editors, priority: 'primary' } : undefined,
        creators: roleRequirements.creators ? { count: roleRequirements.creators, priority: 'primary' } : undefined,
      }
    };

    // Fetch creative pools based on requirements
    const creativePools: {
      directors?: multiRoleAI.DirectorProfileMatchingData[];
      photographers?: multiRoleAI.PhotographerProfileMatchingData[];
      editors?: multiRoleAI.EditorProfileMatchingData[];
      creators?: multiRoleAI.CreatorProfileMatchingData[];
    } = {};

    // Fetch directors if requested
    console.log(`🔍 Role requirements:`, roleRequirements);
    console.log(`🔍 Checking directors: roleRequirements.directors=${roleRequirements.directors}`);
    if (roleRequirements.directors && roleRequirements.directors > 0) {
      console.log(`🔍 Fetching directors for matching...`);
      const directors = await storage.getDirectorsForMatching(filters.directors);
      console.log(`🔍 Found ${directors.length} directors from storage`);
      creativePools.directors = directors.map(transformDirectorProfile);
      console.log(`🔍 Transformed ${creativePools.directors.length} director profiles`);
    } else {
      console.log(`🔍 Skipping director fetch - directors not requested or count is 0`);
    }

    // Fetch photographers if requested
    if (roleRequirements.photographers && roleRequirements.photographers > 0) {
      console.log(`🔍 Fetching photographers for matching...`);
      const photographers = await storage.getPhotographersForMatching(filters.photographers);
      console.log(`🔍 Found ${photographers.length} photographers from storage`);
      creativePools.photographers = photographers.map(transformPhotographerProfile);
      console.log(`🔍 Transformed ${creativePools.photographers.length} photographer profiles`);
    } else {
      console.log(`🔍 Skipping photographer fetch - photographers not requested or count is 0`);
    }

    // Fetch editors if requested
    if (roleRequirements.editors && roleRequirements.editors > 0) {
      console.log(`🔍 Fetching editors for matching...`);
      const editors = await storage.getEditorsForMatching(filters.editors);
      console.log(`🔍 Found ${editors.length} editors from storage`);
      creativePools.editors = editors.map(transformEditorProfile);
      console.log(`🔍 Transformed ${creativePools.editors.length} editor profiles`);
    } else {
      console.log(`🔍 Skipping editor fetch - editors not requested or count is 0`);
    }

    // Fetch creators if requested
    if (roleRequirements.creators && roleRequirements.creators > 0) {
      console.log(`🔍 Fetching creators for matching...`);
      try {
        const creators = await storage.getCreatorsForMatching(filters.creators);
        console.log(`🔍 Found ${creators.length} creators from storage`);
        creativePools.creators = creators.map(transformCreatorProfile);
        console.log(`🔍 Transformed ${creativePools.creators.length} creator profiles`);
      } catch (error) {
        console.log(`🔍 Creator fetching not available:`, error.message);
      }
    } else {
      console.log(`🔍 Skipping creator fetch - creators not requested or count is 0`);
    }

    // Check for any saved matches across all talent types
    console.log(`🔍 DEBUGGING: Querying for saved matches for project ${projectId}...`);
    const [savedDirectorMatches, savedPhotographerMatches, savedEditorMatches, savedCreatorMatches] = await Promise.all([
      db.select().from(directorProjectMatches).where(eq(directorProjectMatches.projectId, projectId)),
      db.select().from(photographerProjectMatches).where(eq(photographerProjectMatches.projectId, projectId)),
      db.select().from(editorProjectMatches).where(eq(editorProjectMatches.projectId, projectId)),
      db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId))
    ]);
    console.log(`🔍 DEBUGGING: Raw database query results - Directors: ${savedDirectorMatches.length}, Photographers: ${savedPhotographerMatches.length}, Editors: ${savedEditorMatches.length}, Creators: ${savedCreatorMatches.length}`);
    console.log(`🔍 DEBUGGING: Director sample data:`, savedDirectorMatches[0]);
    console.log(`🔍 DEBUGGING: Creator sample data:`, savedCreatorMatches[0]);

    const hasAnyMatches = savedDirectorMatches.length > 0 || savedPhotographerMatches.length > 0 || 
                          savedEditorMatches.length > 0 || savedCreatorMatches.length > 0;

    if (hasAnyMatches) {
      console.log(`Found saved matches for project ${projectId}: Directors: ${savedDirectorMatches.length}, Photographers: ${savedPhotographerMatches.length}, Editors: ${savedEditorMatches.length}, Creators: ${savedCreatorMatches.length}`);
      
      // Enrich all saved matches
      const [enrichedDirectors, enrichedPhotographers, enrichedEditors, enrichedCreators] = await Promise.all([
        // Enrich director matches
        Promise.all(savedDirectorMatches.map(async (match) => {
          console.log(`🔍 Enriching director match: directorId=${match.directorId}`);
          const director = await storage.getDirectorWithUserForMatching(match.directorId);
          console.log(`🔍 Director lookup result:`, director ? 'Found' : 'Not found');
          if (director) {
            const enriched = {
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
            };
            console.log(`🔍 Enriched director: ${enriched.director.name}`);
            return enriched;
          }
          console.log(`🔍 Director ${match.directorId} not found in database`);
          return null;
        })),
        
        // Enrich photographer matches
        Promise.all(savedPhotographerMatches.map(async (match) => {
          console.log(`🔍 Enriching photographer match: photographerId=${match.photographerId}`);
          const photographer = await storage.getPhotographerWithUserForMatching(match.photographerId);
          if (photographer) {
            return {
              id: match.photographerId,
              photographerId: match.photographerId,
              matchScore: Math.round(match.matchScore || 0),
              photographer: {
                id: photographer.photographer_profiles.id,
                name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
                email: photographer.users.email,
                photoUrl: photographer.users.profileImageUrl,
                location: photographer.photographer_profiles.location,
                specialty: photographer.photographer_profiles.specialty
              },
              matchReasons: match.matchReason ? [match.matchReason] : [],
              matchStrengths: match.aiAnalysis?.strengths || [],
              matchWeaknesses: match.aiAnalysis?.weaknesses || [],
              riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
              aiAnalysis: match.aiAnalysis || {}
            };
          }
          return null;
        })),
        
        // Enrich editor matches
        Promise.all(savedEditorMatches.map(async (match) => {
          console.log(`🔍 Enriching editor match: editorId=${match.editorId}`);
          const editor = await storage.getEditorWithUserForMatching(match.editorId);
          if (editor) {
            return {
              id: match.editorId,
              editorId: match.editorId,
              matchScore: Math.round(match.matchScore || 0),
              editor: {
                id: editor.editor_profiles.id,
                name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
                email: editor.users.email,
                photoUrl: editor.users.profileImageUrl,
                location: editor.editor_profiles.location,
                experienceLevel: editor.editor_profiles.experienceLevel
              },
              matchReasons: match.matchReason ? [match.matchReason] : [],
              matchStrengths: match.aiAnalysis?.strengths || [],
              matchWeaknesses: match.aiAnalysis?.weaknesses || [],
              riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
              aiAnalysis: match.aiAnalysis || {}
            };
          }
          return null;
        })),
        
        // Enrich creator matches
        Promise.all(savedCreatorMatches.map(async (match) => {
          const creator = await storage.getCreatorWithUserForMatching(match.creatorId);
          if (creator) {
            return {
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
            };
          }
          return null;
        }))
      ]);

      console.log(`🔍 Enrichment results - Directors: ${enrichedDirectors.length} raw, ${enrichedDirectors.filter(Boolean).length} valid`);
      console.log(`🔍 Enrichment results - Photographers: ${enrichedPhotographers.length} raw, ${enrichedPhotographers.filter(Boolean).length} valid`);
      console.log(`🔍 Enrichment results - Editors: ${enrichedEditors.length} raw, ${enrichedEditors.filter(Boolean).length} valid`);
      console.log(`🔍 Enrichment results - Creators: ${enrichedCreators.length} raw, ${enrichedCreators.filter(Boolean).length} valid`);
      
      const validDirectors = enrichedDirectors.filter(Boolean);
      const validPhotographers = enrichedPhotographers.filter(Boolean);
      const validEditors = enrichedEditors.filter(Boolean);
      const validCreators = enrichedCreators.filter(Boolean);
      
      console.log(`Multi-role matching completed - Directors: ${validDirectors.length}, Photographers: ${validPhotographers.length}, Editors: ${validEditors.length}, Creators: ${validCreators.length}`);
      
      return res.json({
        projectId,
        projectTitle: project.title,
        matches: {
          directors: validDirectors,
          photographers: validPhotographers,
          editors: validEditors,
          creators: validCreators
        },
        summary: {
          directorsFound: validDirectors.length,
          photographersFound: validPhotographers.length,
          editorsFound: validEditors.length,
          creatorsFound: validCreators.length,
          totalMatches: validDirectors.length + validPhotographers.length + validEditors.length + validCreators.length
        }
      });
    }

    // No saved matches, run the AI matching
    const matches = await multiRoleAI.generateMultiRoleMatches(
      projectBrief,
      creativePools,
      roleRequirements
    );

    // Save AI results to database for future retrieval
    await Promise.all([
      // Save director matches
      matches.directors && matches.directors.length > 0 ? 
        db.insert(directorProjectMatches).values(
          matches.directors.map((match: any) => ({
            directorId: match.creativeId,
            projectId: projectId,
            matchScore: match.matchScore || 0,
            matchReason: match.matchReasons?.join(', ') || '',
            aiAnalysis: {
              creative: match.matchAreas?.creative || 0,
              technical: match.matchAreas?.technical || 0,
              practical: match.matchAreas?.practical || 0,
              personal: match.matchAreas?.personal || 0,
              visualStyle: 85, // Default
              storytelling: 85, // Default
              strengths: match.matchStrengths || [],
              weaknesses: match.matchWeaknesses || [],
              recommendations: [match.recommendationNotes || '']
            },
            matchStatus: "pending" as const,
            predictedDeliverables: {
              treatmentQuality: 85,
              onTimeDelivery: 90,
              budgetAdherence: 85,
              clientSatisfaction: 88
            },
            riskFactors: match.matchWeaknesses || []
          }))
        ) : Promise.resolve(),

      // Save photographer matches
      matches.photographers && matches.photographers.length > 0 ?
        db.insert(photographerProjectMatches).values(
          matches.photographers.map((match: any) => ({
            photographerId: match.creativeId,
            projectId: projectId,
            matchScore: match.matchScore || 0,
            matchReason: match.matchReasons?.join(', ') || '',
            aiAnalysis: {
              creative: match.matchAreas?.creative || 0,
              technical: match.matchAreas?.technical || 0,
              practical: match.matchAreas?.practical || 0,
              personal: match.matchAreas?.personal || 0,
              aesthetic: 85, // Default
              portfolio: 85, // Default
              strengths: match.matchStrengths || [],
              weaknesses: match.matchWeaknesses || [],
              recommendations: [match.recommendationNotes || '']
            },
            matchStatus: "pending" as const,
            predictedShootMetrics: {
              imageQuality: 88,
              shotVariety: 85,
              postProcessingSpeed: 80,
              clientCollaboration: 87
            },
            riskFactors: match.matchWeaknesses || []
          }))
        ) : Promise.resolve(),

      // Save editor matches
      matches.editors && matches.editors.length > 0 ?
        db.insert(editorProjectMatches).values(
          matches.editors.map((match: any) => ({
            editorId: match.creativeId,
            projectId: projectId,
            matchScore: match.matchScore || 0,
            matchReason: match.matchReasons?.join(', ') || '',
            aiAnalysis: {
              creative: match.matchAreas?.creative || 0,
              technical: match.matchAreas?.technical || 0,
              practical: match.matchAreas?.practical || 0,
              personal: match.matchAreas?.personal || 0,
              editingStyle: 85, // Default
              softwareProficiency: 88, // Default
              strengths: match.matchStrengths || [],
              weaknesses: match.matchWeaknesses || [],
              recommendations: [match.recommendationNotes || '']
            },
            matchStatus: "pending" as const,
            predictedEditMetrics: {
              editingSpeed: 85,
              creativeFlair: 88,
              revisionHandling: 87,
              technicalExecution: 90
            },
            riskFactors: match.matchWeaknesses || []
          }))
        ) : Promise.resolve(),

      // Save creator matches (to the existing creator table)
      matches.creators && matches.creators.length > 0 ?
        db.insert(creatorProjectMatches).values(
          matches.creators.map((match: any) => ({
            creatorId: match.creativeId,
            projectId: projectId,
            matchScore: match.matchScore || 0,
            matchReason: match.matchReasons?.join(', ') || '',
            aiAnalysis: {
              audienceAlignment: match.matchAreas?.personal || 0,
              contentStyleMatch: match.matchAreas?.creative || 0,
              brandSafety: 85, // Default value
              performancePrediction: match.matchAreas?.practical || 0,
              budgetCompatibility: match.matchAreas?.practical || 0,
              availabilityMatch: match.matchAreas?.practical || 0,
              strengths: match.matchStrengths || [],
              concerns: match.matchWeaknesses || [],
              recommendations: [match.recommendationNotes || '']
            },
            matchStatus: "pending" as const,
            predictedReach: 10000 + Math.floor(Math.random() * 90000), // Estimated reach
            riskFactors: match.matchWeaknesses || []
          }))
        ) : Promise.resolve()
    ]);

    console.log(`💾 Saved AI matches to database - Directors: ${matches.directors?.length || 0}, Photographers: ${matches.photographers?.length || 0}, Editors: ${matches.editors?.length || 0}, Creators: ${matches.creators?.length || 0}`);

    // Enrich AI results with profile data for frontend display
    const enrichedMatches = {
      directors: await enrichDirectorMatches(matches.directors),
      photographers: await enrichPhotographerMatches(matches.photographers),
      editors: await enrichEditorMatches(matches.editors),
      creators: await enrichCreatorMatches(matches.creators)
    };

    res.json({
      projectId,
      projectTitle: project.title,
      matches: enrichedMatches,
      summary: {
        directorsFound: enrichedMatches.directors.length,
        photographersFound: enrichedMatches.photographers.length,
        editorsFound: enrichedMatches.editors.length,
        creatorsFound: enrichedMatches.creators.length,
        totalMatches: enrichedMatches.directors.length + enrichedMatches.photographers.length + enrichedMatches.editors.length + enrichedMatches.creators.length
      }
    });

  } catch (error) {
    console.error("Multi-role AI matching error:", error);
    res.status(500).json({ 
      error: "AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Helper functions to enrich AI results with profile data
async function enrichDirectorMatches(matches: any[]): Promise<any[]> {
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      const director = await storage.getDirectorWithUserForMatching(match.creativeId);
      if (director) {
        return {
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
          aiAnalysis: match.creativeProfile || {}
        };
      }
      return null;
    })
  );
  return enrichedMatches.filter(Boolean);
}

async function enrichPhotographerMatches(matches: any[]): Promise<any[]> {
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      const photographer = await storage.getPhotographerWithUserForMatching(match.creativeId);
      if (photographer) {
        return {
          id: match.creativeId,
          photographerId: match.creativeId,
          matchScore: Math.round(match.matchScore),
          photographer: {
            id: photographer.photographer_profiles.id,
            name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
            email: photographer.users.email,
            photoUrl: photographer.users.profileImageUrl,
            location: photographer.photographer_profiles.location,
            specialty: photographer.photographer_profiles.specialty,
            experienceLevel: photographer.photographer_profiles.experienceLevel
          },
          matchReasons: match.matchReasons || [],
          matchStrengths: match.matchStrengths || [],
          matchWeaknesses: match.matchWeaknesses || [],
          aiAnalysis: match.creativeProfile || {}
        };
      }
      return null;
    })
  );
  return enrichedMatches.filter(Boolean);
}

async function enrichEditorMatches(matches: any[]): Promise<any[]> {
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      const editor = await storage.getEditorWithUserForMatching(match.creativeId);
      if (editor) {
        return {
          id: match.creativeId,
          editorId: match.creativeId,
          matchScore: Math.round(match.matchScore),
          editor: {
            id: editor.editor_profiles.id,
            name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
            email: editor.users.email,
            photoUrl: editor.users.profileImageUrl,
            location: editor.editor_profiles.location,
            specialty: editor.editor_profiles.specialty,
            experienceLevel: editor.editor_profiles.experienceLevel
          },
          matchReasons: match.matchReasons || [],
          matchStrengths: match.matchStrengths || [],
          matchWeaknesses: match.matchWeaknesses || [],
          aiAnalysis: match.creativeProfile || {}
        };
      }
      return null;
    })
  );
  return enrichedMatches.filter(Boolean);
}

async function enrichCreatorMatches(matches: any[]): Promise<any[]> {
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      const creator = await storage.getCreatorWithUserForMatching(match.creativeId);
      if (creator) {
        return {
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
        };
      }
      return null;
    })
  );
  return enrichedMatches.filter(Boolean);
}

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
    console.error("Director AI matching error:", error);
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
    console.error("Photographer AI matching error:", error);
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
    console.error("Editor AI matching error:", error);
    res.status(500).json({ 
      error: "Editor AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Helper functions
function createProjectBrief(project: any): multiRoleAI.ProjectBriefMatchingData {
  return {
    id: project.id,
    title: project.title,
    description: project.description || "",
    budget: {
      min: project.budgetMin || project.extractedBudgetMin || 50000,
      max: project.budgetMax || project.extractedBudgetMax || 500000,
    },
    timeline: {
      start: new Date().toISOString(),
      end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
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
}

function transformDirectorProfile(director: any): multiRoleAI.DirectorProfileMatchingData {
  return {
    id: director.id,
    name: `Director ${director.id}`,
    bio: director.bio,
    location: director.location,
    experienceLevel: director.experienceLevel,
    geographicProfile: {
      baseLocation: director.location || "",
      territories: Array.isArray(director.territories) ? director.territories : 
                   (director.territories && typeof director.territories === 'string') ? director.territories.split(',') : [],
      availableRegions: [director.location || ""],
      travelWillingness: director.travelWillingness || "medium",
      remoteCapable: director.remoteCapable || false,
      travelDayRateMultiplier: director.travelDayRateMultiplier || 1.5,
      passports: Array.isArray(director.passports) ? director.passports : 
                (director.passports && typeof director.passports === 'string') ? director.passports.split(',') : ["US"],
      workRestrictions: director.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: director.locationStrategy || "anywhere",
      preferredCountries: director.preferredCountries || [],
      excludedCountries: director.excludedCountries || [],
      homeBaseCity: director.homeBaseCity || director.location || "",
      homeBaseCountry: director.homeBaseCountry || "",
      homeLat: director.homeLat,
      homeLng: director.homeLng,
      maxTravelDistance: director.maxTravelDistance || 1000,
      remoteWorkAvailable: director.remoteWorkAvailable || false,
      locationNotes: director.locationNotes || ""
    }
  };
}

function transformPhotographerProfile(photographer: any): multiRoleAI.PhotographerProfileMatchingData {
  return {
    id: photographer.id,
    name: `Photographer ${photographer.id}`,
    bio: photographer.bio,
    location: photographer.location,
    experienceLevel: photographer.experienceLevel,
    specialty: photographer.specialty,
    shootingStyle: photographer.shootingStyle,
    equipmentList: photographer.equipmentList,
    studioAccess: photographer.studioAccess,
    studioLocation: photographer.studioLocation,
    publicationCredits: photographer.publicationCredits,
    postProductionCapable: photographer.postProductionCapable,
    territories: Array.isArray(photographer.territories) ? photographer.territories : 
                (photographer.territories && typeof photographer.territories === 'string') ? photographer.territories.split(',') : [],
    dayRate: photographer.dayRate,
    passports: Array.isArray(photographer.passports) ? photographer.passports : 
              (photographer.passports && typeof photographer.passports === 'string') ? photographer.passports.split(',') : [],
    workRestrictions: photographer.workRestrictions,
    portfolioUrls: Array.isArray(photographer.portfolioUrls) ? photographer.portfolioUrls : 
                  (photographer.portfolioUrls && typeof photographer.portfolioUrls === 'string') ? photographer.portfolioUrls.split(',') : [],
    geographicProfile: {
      baseLocation: photographer.location || "",
      territories: Array.isArray(photographer.territories) ? photographer.territories : 
                  (photographer.territories && typeof photographer.territories === 'string') ? photographer.territories.split(',') : [],
      travelWillingness: photographer.travelWillingness || "medium",
      remoteCapable: photographer.remoteWorkAvailable || photographer.postProductionCapable || false,
      passports: Array.isArray(photographer.passports) ? photographer.passports : 
                (photographer.passports && typeof photographer.passports === 'string') ? photographer.passports.split(',') : [],
      workRestrictions: photographer.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: photographer.locationStrategy || "anywhere",
      preferredCountries: photographer.preferredCountries || [],
      excludedCountries: photographer.excludedCountries || [],
      homeBaseCity: photographer.homeBaseCity || photographer.location || "",
      homeBaseCountry: photographer.homeBaseCountry || "",
      homeLat: photographer.homeLat,
      homeLng: photographer.homeLng,
      maxTravelDistance: photographer.maxTravelDistance || 1000,
      remoteWorkAvailable: photographer.remoteWorkAvailable || false,
      locationNotes: photographer.locationNotes || ""
    }
  };
}

function transformEditorProfile(editor: any): multiRoleAI.EditorProfileMatchingData {
  return {
    id: editor.id,
    name: `Editor ${editor.id}`,
    bio: editor.bio,
    location: editor.location,
    experienceLevel: editor.experienceLevel,
    softwareProficiency: editor.softwareProficiency,
    editingStyle: editor.editingStyle,
    specialties: Array.isArray(editor.specialties) ? editor.specialties : 
                (editor.specialties && typeof editor.specialties === 'string') ? editor.specialties.split(',') : [],
    colorGradingCapable: editor.colorGradingCapable,
    motionGraphicsCapable: editor.motionGraphicsCapable,
    soundDesignCapable: editor.soundDesignCapable,
    hardwareSetup: editor.hardwareSetup,
    remoteCapable: editor.remoteCapable,
    territories: Array.isArray(editor.territories) ? editor.territories : 
                (editor.territories && typeof editor.territories === 'string') ? editor.territories.split(',') : [],
    dayRate: editor.dayRate,
    passports: Array.isArray(editor.passports) ? editor.passports : 
              (editor.passports && typeof editor.passports === 'string') ? editor.passports.split(',') : [],
    workRestrictions: editor.workRestrictions,
    portfolioUrls: Array.isArray(editor.portfolioUrls) ? editor.portfolioUrls : 
                  (editor.portfolioUrls && typeof editor.portfolioUrls === 'string') ? editor.portfolioUrls.split(',') : [],
    geographicProfile: {
      baseLocation: editor.location || "",
      territories: Array.isArray(editor.territories) ? editor.territories : 
                  (editor.territories && typeof editor.territories === 'string') ? editor.territories.split(',') : [],
      travelWillingness: editor.travelWillingness || (editor.remoteCapable ? "high" : "medium"),
      remoteCapable: editor.remoteCapable || false,
      passports: Array.isArray(editor.passports) ? editor.passports : 
                (editor.passports && typeof editor.passports === 'string') ? editor.passports.split(',') : [],
      workRestrictions: editor.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: editor.locationStrategy || "anywhere",
      preferredCountries: editor.preferredCountries || [],
      excludedCountries: editor.excludedCountries || [],
      homeBaseCity: editor.homeBaseCity || editor.location || "",
      homeBaseCountry: editor.homeBaseCountry || "",
      homeLat: editor.homeLat,
      homeLng: editor.homeLng,
      maxTravelDistance: editor.maxTravelDistance || 1000,
      remoteWorkAvailable: editor.remoteWorkAvailable || editor.remoteCapable || false,
      locationNotes: editor.locationNotes || ""
    }
  };
}

function transformCreatorProfile(creator: any): multiRoleAI.CreatorProfileMatchingData {
  return {
    id: creator.id,
    name: `Creator ${creator.id}`,
    bio: creator.bio,
    location: creator.location,
    contentNiches: Array.isArray(creator.contentNiches) ? creator.contentNiches : 
                  (creator.contentNiches && typeof creator.contentNiches === 'string') ? creator.contentNiches.split(',') : [],
    platforms: Array.isArray(creator.platforms) ? creator.platforms : 
              (creator.platforms && typeof creator.platforms === 'string') ? creator.platforms.split(',') : [],
    contentTypes: Array.isArray(creator.contentTypes) ? creator.contentTypes : 
                 (creator.contentTypes && typeof creator.contentTypes === 'string') ? creator.contentTypes.split(',') : [],
    experienceLevel: creator.experienceLevel,
    totalFollowers: creator.totalFollowers || 0,
    avgEngagementRate: creator.avgEngagementRate || 0,
    campaignTypes: Array.isArray(creator.campaignTypes) ? creator.campaignTypes : 
                  (creator.campaignTypes && typeof creator.campaignTypes === 'string') ? creator.campaignTypes.split(',') : [],
    brandCollaborations: creator.brandCollaborations || "",
    contentProductionLevel: creator.contentProductionLevel || "intermediate",
    languages: Array.isArray(creator.languages) ? creator.languages : 
              (creator.languages && typeof creator.languages === 'string') ? creator.languages.split(',') : [],
    contentPackageRates: creator.contentPackageRates || {},
    geographicProfile: {
      baseLocation: creator.location || "",
      territories: Array.isArray(creator.territories) ? creator.territories : 
                  (creator.territories && typeof creator.territories === 'string') ? creator.territories.split(',') : [],
      travelWillingness: creator.travelWillingness || "medium",
      remoteCapable: true,
      passports: Array.isArray(creator.passports) ? creator.passports : 
                (creator.passports && typeof creator.passports === 'string') ? creator.passports.split(',') : [],
      workRestrictions: creator.workRestrictions || "None"
    },
    locationPreferences: {
      locationStrategy: creator.locationStrategy || "anywhere",
      preferredCountries: creator.preferredCountries || [],
      excludedCountries: creator.excludedCountries || [],
      homeBaseCity: creator.homeBaseCity || creator.location || "",
      homeBaseCountry: creator.homeBaseCountry || "",
      homeLat: creator.homeLat,
      homeLng: creator.homeLng,
      maxTravelDistance: creator.maxTravelDistance || 1000,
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

    console.log(`🔍 Retrieving saved multi-role matches for project ${projectId}`);

    // Check for saved matches across ALL talent types
    console.log(`🔍 DEBUGGING: Querying all talent match tables for project ${projectId}...`);
    const [savedDirectorMatches, savedPhotographerMatches, savedEditorMatches, savedCreatorMatches] = await Promise.all([
      db.select().from(directorProjectMatches).where(eq(directorProjectMatches.projectId, projectId)),
      db.select().from(photographerProjectMatches).where(eq(photographerProjectMatches.projectId, projectId)),
      db.select().from(editorProjectMatches).where(eq(editorProjectMatches.projectId, projectId)),
      db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId))
    ]);

    console.log(`🔍 DEBUGGING: Match counts - Directors: ${savedDirectorMatches.length}, Photographers: ${savedPhotographerMatches.length}, Editors: ${savedEditorMatches.length}, Creators: ${savedCreatorMatches.length}`);
    console.log(`🔍 DEBUGGING: Sample director match:`, savedDirectorMatches[0]);

    // Check if there are any matches at all
    const totalMatches = savedDirectorMatches.length + savedPhotographerMatches.length + savedEditorMatches.length + savedCreatorMatches.length;
    if (totalMatches === 0) {
      console.log(`No saved matches found for project ${projectId}`);
      return res.json({
        projectId,
        matches: {
          directors: [],
          photographers: [],
          editors: [],
          creators: []
        },
        summary: {
          directorsFound: 0,
          photographersFound: 0,
          editorsFound: 0,
          creatorsFound: 0,
          totalMatches: 0
        }
      });
    }

    // Enrich matches from all talent types
    console.log(`🔍 DEBUGGING: Starting enrichment process...`);
    console.log(`🔍 DEBUGGING: About to enrich - Directors: ${savedDirectorMatches.length}, Photographers: ${savedPhotographerMatches.length}, Editors: ${savedEditorMatches.length}, Creators: ${savedCreatorMatches.length}`);
    
    const [enrichedDirectors, enrichedPhotographers, enrichedEditors, enrichedCreators] = await Promise.all([
      // Enrich director matches
      Promise.all(savedDirectorMatches.map(async (match) => {
        try {
          console.log(`🔍 Enriching director match: directorId=${match.directorId}`);
          const director = await storage.getDirectorWithUserForMatching(match.directorId);
          console.log(`🔍 Director lookup result:`, director ? 'Found' : 'Not found');
          if (director) {
          const enriched = {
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
          };
          console.log(`🔍 Enriched director: ${enriched.director.name}`);
          return enriched;
        }
        console.log(`🔍 Director ${match.directorId} not found in database`);
        return null;
        } catch (error) {
          console.error(`🔍 Error enriching director ${match.directorId}:`, error);
          return null;
        }
      })),

      // Enrich photographer matches
      Promise.all(savedPhotographerMatches.map(async (match) => {
        console.log(`🔍 Enriching photographer match: photographerId=${match.photographerId}`);
        const photographer = await storage.getPhotographerWithUserForMatching(match.photographerId);
        if (photographer) {
          return {
            id: match.photographerId,
            photographerId: match.photographerId,
            matchScore: Math.round(match.matchScore || 0),
            photographer: {
              id: photographer.photographer_profiles.id,
              name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
              email: photographer.users.email,
              photoUrl: photographer.users.profileImageUrl,
              location: photographer.photographer_profiles.location,
              specialty: photographer.photographer_profiles.specialty
            },
            matchReasons: match.matchReason ? [match.matchReason] : [],
            matchStrengths: match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.aiAnalysis?.weaknesses || [],
            riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
            aiAnalysis: match.aiAnalysis || {}
          };
        }
        return null;
      })),

      // Enrich editor matches
      Promise.all(savedEditorMatches.map(async (match) => {
        console.log(`🔍 Enriching editor match: editorId=${match.editorId}`);
        const editor = await storage.getEditorWithUserForMatching(match.editorId);
        if (editor) {
          return {
            id: match.editorId,
            editorId: match.editorId,
            matchScore: Math.round(match.matchScore || 0),
            editor: {
              id: editor.editor_profiles.id,
              name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
              email: editor.users.email,
              photoUrl: editor.users.profileImageUrl,
              location: editor.editor_profiles.location,
              experienceLevel: editor.editor_profiles.experienceLevel
            },
            matchReasons: match.matchReason ? [match.matchReason] : [],
            matchStrengths: match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.aiAnalysis?.weaknesses || [],
            riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
            aiAnalysis: match.aiAnalysis || {}
          };
        }
        return null;
      })),

      // Enrich creator matches  
      Promise.all(savedCreatorMatches.map(async (match) => {
        const creator = await storage.getCreatorWithUserForMatching(match.creatorId);
        if (creator) {
          return {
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
            matchStrengths: match.strengths ? match.strengths.split(',') : [],
            matchWeaknesses: match.concerns ? match.concerns.split(',') : [],
            predictedReach: match.predictedReach || 0,
            riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : [],
            aiAnalysis: match.aiAnalysis || {}
          };
        }
        return null;
      }))
    ]);

    console.log(`🔍 Enrichment results - Directors: ${enrichedDirectors.length} raw, ${enrichedDirectors.filter(Boolean).length} valid`);
    console.log(`🔍 Enrichment results - Photographers: ${enrichedPhotographers.length} raw, ${enrichedPhotographers.filter(Boolean).length} valid`);
    console.log(`🔍 Enrichment results - Editors: ${enrichedEditors.length} raw, ${enrichedEditors.filter(Boolean).length} valid`);
    console.log(`🔍 Enrichment results - Creators: ${enrichedCreators.length} raw, ${enrichedCreators.filter(Boolean).length} valid`);

    const validDirectors = enrichedDirectors.filter(Boolean);
    const validPhotographers = enrichedPhotographers.filter(Boolean);
    const validEditors = enrichedEditors.filter(Boolean);
    const validCreators = enrichedCreators.filter(Boolean);

    const project = await storage.getProject(projectId);
    
    console.log(`Multi-role matching retrieval completed - Directors: ${validDirectors.length}, Photographers: ${validPhotographers.length}, Editors: ${validEditors.length}, Creators: ${validCreators.length}`);
    
    return res.json({
      projectId,
      projectTitle: project?.title || "Unknown Project",
      matches: {
        directors: validDirectors,
        photographers: validPhotographers,
        editors: validEditors,
        creators: validCreators
      },
      summary: {
        directorsFound: validDirectors.length,
        photographersFound: validPhotographers.length,
        editorsFound: validEditors.length,
        creatorsFound: validCreators.length,
        totalMatches: validDirectors.length + validPhotographers.length + validEditors.length + validCreators.length
      }
    });

  } catch (error) {
    console.error("Error retrieving multi-role matches:", error);
    res.status(500).json({
      error: "Failed to retrieve matches",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function getDirectorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const multiRoleData = await getMultiRoleMatches(req, { ...res, json: (data: any) => data } as any);
    if (multiRoleData && typeof multiRoleData === 'object' && 'matches' in multiRoleData) {
      return res.json({ directors: multiRoleData.matches.directors || [] });
    }

    return res.json({ directors: [] });
  } catch (error) {
    console.error("Error retrieving director matches:", error);
    res.status(500).json({ error: "Failed to retrieve director matches" });
  }
}

export async function getPhotographerMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const multiRoleData = await getMultiRoleMatches(req, { ...res, json: (data: any) => data } as any);
    if (multiRoleData && typeof multiRoleData === 'object' && 'matches' in multiRoleData) {
      return res.json({ photographers: multiRoleData.matches.photographers || [] });
    }

    return res.json({ photographers: [] });
  } catch (error) {
    console.error("Error retrieving photographer matches:", error);
    res.status(500).json({ error: "Failed to retrieve photographer matches" });
  }
}

export async function getEditorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const multiRoleData = await getMultiRoleMatches(req, { ...res, json: (data: any) => data } as any);
    if (multiRoleData && typeof multiRoleData === 'object' && 'matches' in multiRoleData) {
      return res.json({ editors: multiRoleData.matches.editors || [] });
    }

    return res.json({ editors: [] });
  } catch (error) {
    console.error("Error retrieving editor matches:", error);
    res.status(500).json({ error: "Failed to retrieve editor matches" });
  }
}

export async function getCreatorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const multiRoleData = await getMultiRoleMatches(req, { ...res, json: (data: any) => data } as any);
    if (multiRoleData && typeof multiRoleData === 'object' && 'matches' in multiRoleData) {
      return res.json({ creators: multiRoleData.matches.creators || [] });
    }

    return res.json({ creators: [] });
  } catch (error) {
    console.error("Error retrieving creator matches:", error);
    res.status(500).json({ error: "Failed to retrieve creator matches" });
  }
}