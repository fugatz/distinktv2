    // Generate new AI matches with enhanced algorithm
    console.log(`🔍 Generating new AI matches with enhanced algorithm`);
    const matches = await multiRoleAI.generateMultiRoleMatches(
      projectBrief,
      creativePools,
      {
        directors: roleRequirements.directors ? 
          { count: roleRequirements.directors, priority: 'primary' } :import { Request, Response } from "express";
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

// Enhanced transform functions to leverage full data model while maintaining compatibility
function transformDirectorProfile(director: any): multiRoleAI.DirectorProfileMatchingData {
  // Start with the exact structure from the original
  const transformed: multiRoleAI.DirectorProfileMatchingData = {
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
  
  // Add optional enhanced fields if they exist
  if (director.reelUrl) transformed.reelUrl = director.reelUrl;
  if (director.portfolioUrls) transformed.portfolioUrls = director.portfolioUrls;
  if (director.gender) transformed.gender = director.gender;
  if (director.nationality) transformed.nationality = director.nationality;
  if (director.dayRate) transformed.dayRate = director.dayRate;
  if (director.phoneNumber) transformed.phoneNumber = director.phoneNumber;
  if (director.immigrationStatus) transformed.immigrationStatus = director.immigrationStatus;
  if (director.instagramUrl) transformed.instagramUrl = director.instagramUrl;
  
  // Add questionnaire data if available
  if (director.questionnaire) transformed.questionnaire = director.questionnaire;
  if (director.visualStyles) transformed.visualStyles = director.visualStyles;
  if (director.influences) transformed.influences = director.influences;
  if (director.creativeApproach) transformed.creativeApproach = director.creativeApproach;
  if (director.uniqueQualities) transformed.uniqueQualities = director.uniqueQualities;
  if (director.problemSolvingExample) transformed.problemSolvingExample = director.problemSolvingExample;
  
  // Add tags if available
  if (director.tags) transformed.tags = director.tags;
  
  return transformed;
}

function transformPhotographerProfile(photographer: any): multiRoleAI.PhotographerProfileMatchingData {
  return {
    id: photographer.id,
    name: photographer.name || "",
    bio: photographer.bio || "",
    location: photographer.location || "",
    specialty: photographer.specialty || "",
    portfolioUrls: Array.isArray(photographer.portfolioUrls) ? photographer.portfolioUrls : [],
    
    // Enhanced creative profile
    creativeProfile: {
      shootingStyle: photographer.shootingStyle || "",
      visualStyles: photographer.visualStyles || [],
      influences: photographer.influences || [],
      specializations: Array.isArray(photographer.specialties) ? photographer.specialties : 
                      (photographer.specialty ? [photographer.specialty] : []),
      questionnaire: photographer.questionnaire || {},
      // New creative fields
      aestheticPreferences: photographer.aestheticPreferences || [],
      lightingTechniques: photographer.lightingTechniques || [],
      postProductionStyle: photographer.postProductionStyle || "",
    },
    
    // Enhanced technical expertise with equipment
    technicalExpertise: {
      cameras: photographer.equipmentList ? photographer.equipmentList.split(',') : [],
      lighting: photographer.lightingEquipment || [],
      software: photographer.editingSoftware || [],
      specialEquipment: photographer.specialEquipment || "",
      studioAccess: photographer.studioAccess || false,
      studioLocation: photographer.studioLocation || "",
      postProductionCapable: photographer.postProductionCapable || false,
      // New technical fields
      technicalProficiencies: photographer.technicalProficiencies || [],
      equipmentOwnership: photographer.equipmentOwnership || "partial",
    },
    
    // Enhanced professional background
    professionalBackground: {
      yearsExperience: photographer.yearsExperience || 0,
      publicationCredits: photographer.publicationCredits || "",
      clientTypes: Array.isArray(photographer.clientTypes) ? photographer.clientTypes : [],
      industryExperience: Array.isArray(photographer.industryExperience) ? photographer.industryExperience : [],
      // New professional fields
      notableBrands: photographer.notableBrands || [],
      exhibitions: photographer.exhibitions || [],
      awards: photographer.awards || "",
      portfolioHighlights: photographer.portfolioMetadata || [],
    },
    
    // Enhanced geographic profile
    geographicProfile: {
      baseLocation: photographer.location || "",
      territories: Array.isArray(photographer.territories) ? photographer.territories : [],
      travelWillingness: photographer.travelWillingness || "moderate",
      remoteCapable: photographer.remoteCapable || false,
      passports: Array.isArray(photographer.passports) ? photographer.passports : [],
      workRestrictions: photographer.workRestrictions || "None",
    },
    
    // Enhanced working preferences
    workingPreferences: {
      projectTypes: Array.isArray(photographer.projectTypes) ? photographer.projectTypes : [],
      budgetRange: photographer.budgetRange || { min: 5000, max: 50000 },
      availabilityStatus: photographer.availableForWork ? "available" : "unavailable",
      dayRate: photographer.dayRate || 0,
      // New preference fields
      shootDuration: photographer.shootDuration || "flexible",
      teamSize: photographer.teamSize || "small",
      turnaroundTime: photographer.turnaroundTime || "standard",
    },
    
    // New: Location preferences
    locationPreferences: {
      locationStrategy: photographer.locationStrategy || "anywhere",
      preferredCountries: photographer.preferredCountries || [],
      excludedCountries: photographer.excludedCountries || [],
      homeBaseCity: photographer.homeBaseCity || photographer.location || "",
      homeBaseCountry: photographer.homeBaseCountry || "",
      homeLat: photographer.homeLat,
      homeLng: photographer.homeLng,
      maxTravelDistance: photographer.maxTravelDistance || null,
      remoteWorkAvailable: photographer.remoteWorkAvailable || false,
      locationNotes: photographer.locationNotes || "",
    },
    
    // New: Tag associations
    tags: photographer.tags || [],
  };
}

function transformEditorProfile(editor: any): multiRoleAI.EditorProfileMatchingData {
  return {
    id: editor.id,
    name: editor.name || "",
    bio: editor.bio || "",
    location: editor.location || "",
    experienceLevel: editor.experienceLevel || "mid-level",
    portfolioUrls: Array.isArray(editor.portfolioUrls) ? editor.portfolioUrls : [],
    
    // Enhanced creative profile
    creativeProfile: {
      editingStyle: editor.editingStyle || "",
      visualStyles: editor.visualStyles || [],
      influences: editor.influences || [],
      specializations: Array.isArray(editor.specialties) ? editor.specialties : [],
      questionnaire: editor.questionnaire || {},
      // New creative fields
      narrativeStrengths: editor.narrativeStrengths || [],
      pacePreferences: editor.pacePreferences || [],
      colorGradingStyle: editor.colorGradingStyle || "",
      soundDesignCapability: editor.soundDesignCapability || false,
    },
    
    // Enhanced technical expertise with software proficiency
    technicalExpertise: {
      software: editor.softwareProficiency || {},
      hardware: editor.hardwareSetup || {},
      specializations: Array.isArray(editor.specialties) ? editor.specialties : [],
      workflowPreferences: editor.workflowPreferences || "",
      remoteCapable: editor.remoteCapable || false,
      // New technical fields
      renderingCapabilities: editor.renderingCapabilities || [],
      storageCapacity: editor.storageCapacity || "standard",
      collaborationTools: editor.collaborationTools || [],
      deliveryFormats: editor.deliveryFormats || [],
    },
    
    // Enhanced professional background
    professionalBackground: {
      yearsExperience: editor.yearsExperience || 0,
      creditsList: editor.creditsList || "",
      clientTypes: Array.isArray(editor.clientTypes) ? editor.clientTypes : [],
      industryExperience: Array.isArray(editor.industryExperience) ? editor.industryExperience : [],
      specialtyAreas: Array.isArray(editor.specialties) ? editor.specialties : [],
      // New professional fields
      notableProjects: editor.notableProjects || [],
      awards: editor.awards || "",
      certifications: editor.certifications || [],
      portfolioHighlights: editor.portfolioMetadata || [],
    },
    
    // Enhanced geographic profile
    geographicProfile: {
      baseLocation: editor.location || "",
      territories: Array.isArray(editor.territories) ? editor.territories : [],
      travelWillingness: editor.travelWillingness || "low",
      remoteCapable: editor.remoteCapable || true,
      passports: Array.isArray(editor.passports) ? editor.passports : [],
      workRestrictions: editor.workRestrictions || "None",
    },
    
    // Enhanced working preferences
    workingPreferences: {
      projectTypes: Array.isArray(editor.projectTypes) ? editor.projectTypes : [],
      budgetRange: editor.budgetRange || { min: 10000, max: 100000 },
      availabilityStatus: editor.availableForWork ? "available" : "unavailable",
      dayRate: editor.dayRate || 0,
      turnaroundTimes: editor.turnaroundTimes || {},
      // New preference fields
      workingHours: editor.workingHours || "flexible",
      projectLength: editor.projectLength || "any",
      revisionPolicy: editor.revisionPolicy || "standard",
      communicationStyle: editor.communicationStyle || "regular",
    },
    
    // New: Location preferences
    locationPreferences: {
      locationStrategy: editor.locationStrategy || "anywhere",
      preferredCountries: editor.preferredCountries || [],
      excludedCountries: editor.excludedCountries || [],
      homeBaseCity: editor.homeBaseCity || editor.location || "",
      homeBaseCountry: editor.homeBaseCountry || "",
      homeLat: editor.homeLat,
      homeLng: editor.homeLng,
      maxTravelDistance: editor.maxTravelDistance || null,
      remoteWorkAvailable: editor.remoteWorkAvailable || true,
      locationNotes: editor.locationNotes || "",
    },
    
    // New: Tag associations
    tags: editor.tags || [],
  };
}

function transformCreatorProfile(creator: any): multiRoleAI.CreatorProfileMatchingData {
  return {
    id: creator.id,
    name: creator.name || "",
    bio: creator.bio || "",
    location: creator.location || "",
    platforms: Array.isArray(creator.platforms) ? creator.platforms : 
               (creator.platforms && typeof creator.platforms === 'string') ? creator.platforms.split(',') : [],
    contentTypes: Array.isArray(creator.contentTypes) ? creator.contentTypes : 
                 (creator.contentTypes && typeof creator.contentTypes === 'string') ? creator.contentTypes.split(',') : [],
    experienceLevel: creator.experienceLevel,
    totalFollowers: creator.totalFollowers || 0,
    avgEngagementRate: creator.avgEngagementRate || 0,
    
    // Enhanced creative profile
    creativeProfile: {
      contentStyle: creator.contentStyle || "",
      visualStyles: creator.visualStyles || [],
      contentThemes: creator.contentThemes || [],
      tone: creator.tone || [],
      questionnaire: creator.questionnaire || {},
      // New creative fields
      contentNiche: creator.contentNiche || [],
      audienceDemographics: creator.audienceDemographics || {},
      brandValues: creator.brandValues || [],
      contentFormats: creator.contentFormats || [],
    },
    
    // Enhanced professional background
    professionalBackground: {
      campaignTypes: Array.isArray(creator.campaignTypes) ? creator.campaignTypes : [],
      brandCollaborations: creator.brandCollaborations || "",
      notableCampaigns: creator.notableCampaigns || [],
      industryExperience: creator.industryExperience || [],
      // New professional fields
      contentPackageRates: creator.contentPackageRates || {},
      previousBrands: creator.previousBrands || [],
      campaignResults: creator.campaignResults || [],
      specializations: creator.specializations || [],
    },
    
    // Enhanced platform metrics
    platformMetrics: {
      platforms: creator.platforms || [],
      totalFollowers: creator.totalFollowers || 0,
      avgEngagementRate: creator.avgEngagementRate || 0,
      audienceGrowthRate: creator.audienceGrowthRate || 0,
      // New metric fields
      platformBreakdown: creator.platformBreakdown || {},
      contentPerformance: creator.contentPerformance || {},
      audienceInsights: creator.audienceInsights || {},
      reachEstimates: creator.reachEstimates || {},
    },
    
    // Enhanced working preferences
    workingPreferences: {
      contentProductionLevel: creator.contentProductionLevel || "intermediate",
      languages: Array.isArray(creator.languages) ? creator.languages : [],
      budgetRange: creator.budgetRange || { min: 1000, max: 50000 },
      availabilityStatus: creator.availableForWork ? "available" : "unavailable",
      // New preference fields
      turnaroundTime: creator.turnaroundTime || "standard",
      exclusivityRequirements: creator.exclusivityRequirements || "non-exclusive",
      contentApprovalProcess: creator.contentApprovalProcess || "standard",
      collaborationStyle: creator.collaborationStyle || "flexible",
    },
    
    // Enhanced geographic profile
    geographicProfile: {
      baseLocation: creator.location || "",
      territories: Array.isArray(creator.territories) ? creator.territories : [],
      travelWillingness: creator.travelWillingness || "medium",
      remoteCapable: true,
      passports: Array.isArray(creator.passports) ? creator.passports : [],
      workRestrictions: creator.workRestrictions || "None",
    },
    
    // New: Location preferences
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
      locationNotes: creator.locationNotes || "",
    },
    
    // New: Tag associations
    tags: creator.tags || [],
  };
}

// Enhanced AI matching function that leverages the full data model
export async function generateMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.json({
      projectId,
      projectTitle: project?.title || "Unknown Project",
      matches: enrichedMatches,
      summary: generateMatchingSummary(enrichedMatches),
      insights: project ? generateMatchingInsights(enrichedMatches, project) : null
    });

  } catch (error) {
    console.error("Error retrieving multi-role matches:", error);
    res.status(500).json({
      error: "Failed to retrieve matches",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}status(400).json({ error: "Invalid project ID" });
    }

    console.log(`🔍 Starting enhanced multi-role matching for project ${projectId}`);

    // Parse and validate request body
    const requestBody = req.body || {
      roleRequirements: {
        directors: 3,
        photographers: 2,
        editors: 2,
        creators: 2
      }
    };

    const validationResult = multiRoleMatchingRequestSchema.safeParse(requestBody);
    if (!validationResult.success) {
      console.error("🔍 Validation failed:", validationResult.error);
      return res.status(400).json({ 
        error: "Invalid request format", 
        details: validationResult.error.errors 
      });
    }

    const { roleRequirements = {}, filters = {} } = validationResult.data;

    // Fetch project details
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Create enhanced project brief with all available data
    const projectBrief = createEnhancedProjectBrief(project);

    // Fetch creative pools based on requirements
    const creativePools: {
      directors?: multiRoleAI.DirectorProfileMatchingData[];
      photographers?: multiRoleAI.PhotographerProfileMatchingData[];
      editors?: multiRoleAI.EditorProfileMatchingData[];
      creators?: multiRoleAI.CreatorProfileMatchingData[];
    } = {};

    // Fetch and transform talent profiles
    if (roleRequirements.directors && roleRequirements.directors > 0) {
      const directors = await storage.getDirectorsForMatching(filters.directors);
      creativePools.directors = directors.map(transformDirectorProfile);
      console.log(`🔍 Found ${creativePools.directors.length} directors for matching`);
    }

    if (roleRequirements.photographers && roleRequirements.photographers > 0) {
      const photographers = await storage.getPhotographersForMatching(filters.photographers);
      creativePools.photographers = photographers.map(transformPhotographerProfile);
      console.log(`🔍 Found ${creativePools.photographers.length} photographers for matching`);
    }

    if (roleRequirements.editors && roleRequirements.editors > 0) {
      const editors = await storage.getEditorsForMatching(filters.editors);
      creativePools.editors = editors.map(transformEditorProfile);
      console.log(`🔍 Found ${creativePools.editors.length} editors for matching`);
    }

    if (roleRequirements.creators && roleRequirements.creators > 0) {
      try {
        const creators = await storage.getCreatorsForMatching(filters.creators);
        creativePools.creators = creators.map(transformCreatorProfile);
        console.log(`🔍 Found ${creativePools.creators.length} creators for matching`);
      } catch (error) {
        console.log(`🔍 Creator matching not available:`, error.message);
      }
    }

    // Check for existing saved matches
    const [savedDirectorMatches, savedPhotographerMatches, savedEditorMatches, savedCreatorMatches] = await Promise.all([
      db.select().from(directorProjectMatches).where(eq(directorProjectMatches.projectId, projectId)),
      db.select().from(photographerProjectMatches).where(eq(photographerProjectMatches.projectId, projectId)),
      db.select().from(editorProjectMatches).where(eq(editorProjectMatches.projectId, projectId)),
      db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId))
    ]);

    // If we have saved matches, enrich and return them
    if (savedDirectorMatches.length > 0 || savedPhotographerMatches.length > 0 || 
        savedEditorMatches.length > 0 || savedCreatorMatches.length > 0) {
      console.log(`🔍 Found existing matches - enriching and returning`);
      
      const enrichedMatches = await enrichSavedMatches({
        directors: savedDirectorMatches,
        photographers: savedPhotographerMatches,
        editors: savedEditorMatches,
        creators: savedCreatorMatches
      });

      return res.json({
        projectId,
        projectTitle: project.title,
        matches: enrichedMatches,
        summary: generateMatchingSummary(enrichedMatches),
        // New: Include matching insights
        insights: generateMatchingInsights(enrichedMatches, project)
      });
    }

    // Generate new AI matches with enhanced algorithm
    console.log(`🔍 Generating new AI matches with enhanced algorithm`);
    const matches = await multiRoleAI.generateEnhancedMultiRoleMatches(
      projectBrief,
      creativePools,
      {
        directors: roleRequirements.directors ? 
          { count: roleRequirements.directors, priority: 'primary' } : undefined,
        photographers: roleRequirements.photographers ? 
          { count: roleRequirements.photographers, priority: 'primary' } : undefined,
        editors: roleRequirements.editors ? 
          { count: roleRequirements.editors, priority: 'primary' } : undefined,
        creators: roleRequirements.creators ? 
          { count: roleRequirements.creators, priority: 'primary' } : undefined,
      }
    );

    // Save matches to database with enhanced metadata
    await saveEnhancedMatches(projectId, matches);

    // Enrich matches with profile data
    const enrichedMatches = await enrichGeneratedMatches(matches);

    res.json({
      projectId,
      projectTitle: project.title,
      matches: enrichedMatches,
      summary: generateMatchingSummary(enrichedMatches),
      insights: generateMatchingInsights(enrichedMatches, project)
    });

  } catch (error) {
    console.error("Enhanced multi-role AI matching error:", error);
    res.status(500).json({ 
      error: "AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Helper function to create enhanced project brief
function createEnhancedProjectBrief(project: any): multiRoleAI.ProjectBriefMatchingData {
  const brief: multiRoleAI.ProjectBriefMatchingData = {
    id: project.id,
    title: project.title,
    description: project.description || "",
    budget: {
      min: project.budgetMin || project.extractedBudgetMin || 50000,
      max: project.budgetMax || project.extractedBudgetMax || 500000,
    },
    timeline: {
      start: project.startDate || new Date().toISOString(),
      end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    },
    location: project.location || "Remote",
    industry: project.industry || "Commercial",
    requiredExperience: project.requiredExperience || "Senior",
    visualStyle: project.visualStyle || ["Modern", "Professional"],
    requiredSkills: project.requiredSkills || ["Commercial Production"],
    preferredApproach: project.preferredApproach || "Collaborative",
    clientPreferences: project.clientPreferences || "High quality production",
    additionalDetails: project.brief || project.description || "",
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
  
  // Add role requirements if passed
  if (project.roleRequirements) {
    brief.roleRequirements = project.roleRequirements;
  }
  
  return brief;
}

// Helper function to save enhanced matches
async function saveEnhancedMatches(projectId: number, matches: any) {
  const savePromises = [];

  if (matches.directors && matches.directors.length > 0) {
    savePromises.push(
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
            strengths: match.matchStrengths || [],
            weaknesses: match.matchWeaknesses || [],
            recommendations: match.recommendations || [],
            // New: Enhanced insights
            collaborationFit: match.collaborationFit || {},
            portfolioRelevance: match.portfolioRelevance || [],
            riskMitigation: match.riskMitigation || [],
          },
          matchStatus: "pending" as const,
          // New: Predicted outcomes
          predictedDeliverables: match.predictedDeliverables || [],
          riskFactors: match.riskFactors || [],
        }))
      )
    );
  }

  if (matches.photographers && matches.photographers.length > 0) {
    savePromises.push(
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
            aesthetic: match.matchAreas?.aesthetic || 0,
            portfolio: match.matchAreas?.portfolio || 0,
            strengths: match.matchStrengths || [],
            weaknesses: match.matchWeaknesses || [],
            recommendations: match.recommendations || [],
          },
          matchStatus: "pending" as const,
          predictedDeliverables: match.predictedDeliverables || [],
          equipmentMatch: match.equipmentMatch || {},
        }))
      )
    );
  }

  if (matches.editors && matches.editors.length > 0) {
    savePromises.push(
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
            workflow: match.matchAreas?.workflow || 0,
            software: match.matchAreas?.software || 0,
            strengths: match.matchStrengths || [],
            weaknesses: match.matchWeaknesses || [],
            recommendations: match.recommendations || [],
          },
          matchStatus: "pending" as const,
          workflowCompatibility: match.workflowCompatibility || {},
          turnaroundEstimate: match.turnaroundEstimate || {},
        }))
      )
    );
  }

  if (matches.creators && matches.creators.length > 0) {
    savePromises.push(
      db.insert(creatorProjectMatches).values(
        matches.creators.map((match: any) => ({
          creatorId: match.creativeId,
          projectId: projectId,
          matchScore: match.matchScore || 0,
          matchReason: match.matchReasons?.join(', ') || '',
          aiAnalysis: {
            audienceAlignment: match.matchAreas?.audience || 0,
            contentStyleMatch: match.matchAreas?.creative || 0,
            brandSafety: match.matchAreas?.brandSafety || 85,
            performancePrediction: match.matchAreas?.performance || 0,
            budgetCompatibility: match.matchAreas?.practical || 0,
            availabilityMatch: match.matchAreas?.availability || 0,
            strengths: match.matchStrengths || [],
            concerns: match.matchWeaknesses || [],
            recommendations: match.recommendations || [],
          },
          matchStatus: "pending" as const,
          predictedReach: match.predictedReach || 0,
          riskFactors: match.riskFactors || [],
        }))
      )
    );
  }

  await Promise.all(savePromises);
  console.log(`💾 Saved enhanced AI matches to database`);
}

// Helper function to enrich saved matches
async function enrichSavedMatches(savedMatches: any) {
  const [enrichedDirectors, enrichedPhotographers, enrichedEditors, enrichedCreators] = await Promise.all([
    enrichDirectorMatches(savedMatches.directors),
    enrichPhotographerMatches(savedMatches.photographers),
    enrichEditorMatches(savedMatches.editors),
    enrichCreatorMatches(savedMatches.creators)
  ]);

  return {
    directors: enrichedDirectors.filter(Boolean),
    photographers: enrichedPhotographers.filter(Boolean),
    editors: enrichedEditors.filter(Boolean),
    creators: enrichedCreators.filter(Boolean)
  };
}

// Helper function to enrich generated matches
async function enrichGeneratedMatches(matches: any) {
  return {
    directors: await enrichDirectorMatches(matches.directors || []),
    photographers: await enrichPhotographerMatches(matches.photographers || []),
    editors: await enrichEditorMatches(matches.editors || []),
    creators: await enrichCreatorMatches(matches.creators || [])
  };
}

// Enhanced enrichment functions
async function enrichDirectorMatches(matches: any[]) {
  if (!matches || matches.length === 0) return [];
  
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      try {
        const director = await storage.getDirectorWithUserForMatching(
          match.directorId || match.creativeId
        );
        
        if (director) {
          return {
            id: director.director_profiles.id,
            directorId: director.director_profiles.id,
            matchScore: Math.round(match.matchScore || 0),
            director: {
              id: director.director_profiles.id,
              name: director.users.name || `Director ${director.director_profiles.id}`,
              email: director.users.email,
              photoUrl: director.users.profileImageUrl,
              location: director.director_profiles.location,
              experienceLevel: director.director_profiles.experienceLevel,
              reelUrl: director.director_profiles.reelUrl,
              // New: Additional profile data
              bio: director.director_profiles.bio,
              specialties: director.specialties || [],
              verified: director.users.verified || false,
            },
            matchReasons: match.matchReasons || (match.matchReason ? [match.matchReason] : []),
            matchStrengths: match.matchStrengths || match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.matchWeaknesses || match.aiAnalysis?.weaknesses || [],
            riskFactors: match.riskFactors || [],
            aiAnalysis: match.aiAnalysis || match.creativeProfile || {},
            // New: Enhanced match insights
            collaborationFit: match.collaborationFit || {},
            portfolioRelevance: match.portfolioRelevance || [],
            recommendations: match.recommendations || match.aiAnalysis?.recommendations || [],
          };
        }
        return null;
      } catch (error) {
        console.error(`Error enriching director ${match.directorId}:`, error);
        return null;
      }
    })
  );
  
  return enrichedMatches.filter(Boolean);
}

async function enrichPhotographerMatches(matches: any[]) {
  if (!matches || matches.length === 0) return [];
  
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      try {
        const photographer = await storage.getPhotographerWithUserForMatching(
          match.photographerId || match.creativeId
        );
        
        if (photographer) {
          return {
            id: photographer.photographer_profiles.id,
            photographerId: photographer.photographer_profiles.id,
            matchScore: Math.round(match.matchScore || 0),
            photographer: {
              id: photographer.photographer_profiles.id,
              name: photographer.users.name || `Photographer ${photographer.photographer_profiles.id}`,
              email: photographer.users.email,
              photoUrl: photographer.users.profileImageUrl,
              location: photographer.photographer_profiles.location,
              specialty: photographer.photographer_profiles.specialty,
              // New: Additional profile data
              bio: photographer.photographer_profiles.bio,
              studioAccess: photographer.photographer_profiles.studioAccess,
              equipmentList: photographer.photographer_profiles.equipmentList,
              verified: photographer.users.verified || false,
            },
            matchReasons: match.matchReasons || (match.matchReason ? [match.matchReason] : []),
            matchStrengths: match.matchStrengths || match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.matchWeaknesses || match.aiAnalysis?.weaknesses || [],
            riskFactors: match.riskFactors || [],
            aiAnalysis: match.aiAnalysis || match.technicalProfile || {},
            // New: Equipment compatibility
            equipmentMatch: match.equipmentMatch || {},
            portfolioRelevance: match.portfolioRelevance || [],
          };
        }
        return null;
      } catch (error) {
        console.error(`Error enriching photographer ${match.photographerId}:`, error);
        return null;
      }
    })
  );
  
  return enrichedMatches.filter(Boolean);
}

async function enrichEditorMatches(matches: any[]) {
  if (!matches || matches.length === 0) return [];
  
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      try {
        const editor = await storage.getEditorWithUserForMatching(
          match.editorId || match.creativeId
        );
        
        if (editor) {
          return {
            id: editor.editor_profiles.id,
            editorId: editor.editor_profiles.id,
            matchScore: Math.round(match.matchScore || 0),
            editor: {
              id: editor.editor_profiles.id,
              name: editor.users.name || `Editor ${editor.editor_profiles.id}`,
              email: editor.users.email,
              photoUrl: editor.users.profileImageUrl,
              location: editor.editor_profiles.location,
              experienceLevel: editor.editor_profiles.experienceLevel,
              // New: Additional profile data
              bio: editor.editor_profiles.bio,
              softwareProficiency: editor.editor_profiles.softwareProficiency,
              remoteCapable: editor.editor_profiles.remoteCapable,
              specialties: editor.specialties || [],
              verified: editor.users.verified || false,
            },
            matchReasons: match.matchReasons || (match.matchReason ? [match.matchReason] : []),
            matchStrengths: match.matchStrengths || match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.matchWeaknesses || match.aiAnalysis?.weaknesses || [],
            riskFactors: match.riskFactors || [],
            aiAnalysis: match.aiAnalysis || match.technicalProfile || {},
            // New: Workflow compatibility
            workflowCompatibility: match.workflowCompatibility || {},
            turnaroundEstimate: match.turnaroundEstimate || {},
          };
        }
        return null;
      } catch (error) {
        console.error(`Error enriching editor ${match.editorId}:`, error);
        return null;
      }
    })
  );
  
  return enrichedMatches.filter(Boolean);
}

async function enrichCreatorMatches(matches: any[]) {
  if (!matches || matches.length === 0) return [];
  
  const enrichedMatches = await Promise.all(
    matches.map(async (match) => {
      try {
        const creator = await storage.getCreatorWithUserForMatching(
          match.creatorId || match.creativeId
        );
        
        if (creator) {
          return {
            id: creator.creator_profiles.id,
            creatorId: creator.creator_profiles.id,
            matchScore: Math.round(match.matchScore || 0),
            creator: {
              id: creator.creator_profiles.id,
              name: creator.users.name || `Creator ${creator.creator_profiles.id}`,
              email: creator.users.email,
              photoUrl: creator.users.profileImageUrl,
              location: creator.creator_profiles.location,
              totalFollowers: creator.creator_profiles.followerCount || 0,
              avgEngagementRate: creator.creator_profiles.engagementRate || 0,
              // New: Additional profile data
              bio: creator.creator_profiles.bio,
              platforms: creator.platforms || [],
              contentNiche: creator.contentNiche || [],
              verified: creator.users.verified || false,
            },
            matchReasons: match.matchReasons || (match.matchReason ? [match.matchReason] : []),
            matchStrengths: match.matchStrengths || match.aiAnalysis?.strengths || [],
            matchWeaknesses: match.matchWeaknesses || match.aiAnalysis?.concerns || [],
            predictedReach: match.predictedReach || match.creativeProfile?.marketPositioning || 0,
            riskFactors: match.riskFactors || [],
            aiAnalysis: match.aiAnalysis || match.creativeProfile || {},
            // New: Platform-specific insights
            platformMetrics: match.platformMetrics || {},
            audienceInsights: match.audienceInsights || {},
          };
        }
        return null;
      } catch (error) {
        console.error(`Error enriching creator ${match.creatorId}:`, error);
        return null;
      }
    })
  );
  
  return enrichedMatches.filter(Boolean);
}

// Helper function to generate matching summary
function generateMatchingSummary(matches: any) {
  return {
    directorsFound: matches.directors.length,
    photographersFound: matches.photographers.length,
    editorsFound: matches.editors.length,
    creatorsFound: matches.creators.length,
    totalMatches: 
      matches.directors.length + 
      matches.photographers.length + 
      matches.editors.length + 
      matches.creators.length,
    // New: Quality metrics
    averageMatchScores: {
      directors: calculateAverageScore(matches.directors),
      photographers: calculateAverageScore(matches.photographers),
      editors: calculateAverageScore(matches.editors),
      creators: calculateAverageScore(matches.creators),
    },
    highQualityMatches: {
      directors: matches.directors.filter(m => m.matchScore >= 80).length,
      photographers: matches.photographers.filter(m => m.matchScore >= 80).length,
      editors: matches.editors.filter(m => m.matchScore >= 80).length,
      creators: matches.creators.filter(m => m.matchScore >= 80).length,
    }
  };
}

// Helper function to generate matching insights
function generateMatchingInsights(matches: any, project: any) {
  return {
    // Geographic distribution
    geographicDiversity: analyzeGeographicDiversity(matches),
    
    // Experience level distribution
    experienceDistribution: analyzeExperienceDistribution(matches),
    
    // Budget alignment
    budgetAlignment: analyzeBudgetAlignment(matches, project),
    
    // Creative style alignment
    creativeAlignment: analyzeCreativeAlignment(matches, project),
    
    // Availability insights
    availabilityInsights: analyzeAvailability(matches, project),
    
    // Team composition recommendations
    teamComposition: generateTeamCompositionRecommendations(matches),
  };
}

// Utility functions for insights
function calculateAverageScore(matches: any[]): number {
  if (matches.length === 0) return 0;
  const sum = matches.reduce((acc, match) => acc + match.matchScore, 0);
  return Math.round(sum / matches.length);
}

function analyzeGeographicDiversity(matches: any) {
  const locations = new Set();
  const allMatches = [
    ...matches.directors,
    ...matches.photographers,
    ...matches.editors,
    ...matches.creators
  ];
  
  allMatches.forEach(match => {
    const location = match.director?.location || 
                    match.photographer?.location || 
                    match.editor?.location || 
                    match.creator?.location;
    if (location) locations.add(location);
  });
  
  return {
    uniqueLocations: locations.size,
    locations: Array.from(locations),
    remoteCapable: allMatches.filter(m => 
      m.aiAnalysis?.remoteCapable || 
      m.editor?.remoteCapable || 
      m.creator
    ).length
  };
}

function analyzeExperienceDistribution(matches: any) {
  const distribution = {
    emerging: 0,
    midLevel: 0,
    established: 0,
    veteran: 0
  };
  
  const allMatches = [
    ...matches.directors,
    ...matches.editors
  ];
  
  allMatches.forEach(match => {
    const level = match.director?.experienceLevel || match.editor?.experienceLevel;
    if (level) {
      if (level.includes('emerging')) distribution.emerging++;
      else if (level.includes('mid')) distribution.midLevel++;
      else if (level.includes('established')) distribution.established++;
      else if (level.includes('veteran')) distribution.veteran++;
    }
  });
  
  return distribution;
}

function analyzeBudgetAlignment(matches: any, project: any) {
  const projectBudget = {
    min: project.budgetMin || 0,
    max: project.budgetMax || 0
  };
  
  const budgetAnalysis = {
    withinBudget: 0,
    aboveBudget: 0,
    belowBudget: 0,
    averageDayRate: 0
  };
  
  // Analyze director and photographer day rates
  const talentWithRates = [
    ...matches.directors.map(m => m.director?.dayRate || 0),
    ...matches.photographers.map(m => m.photographer?.dayRate || 0)
  ].filter(rate => rate > 0);
  
  if (talentWithRates.length > 0) {
    budgetAnalysis.averageDayRate = Math.round(
      talentWithRates.reduce((sum, rate) => sum + rate, 0) / talentWithRates.length
    );
  }
  
  return budgetAnalysis;
}

function analyzeCreativeAlignment(matches: any, project: any) {
  const projectStyles = new Set(project.visualStyle || []);
  const projectTones = new Set(project.tone || []);
  
  let styleMatches = 0;
  let toneMatches = 0;
  
  const allMatches = [...matches.directors, ...matches.photographers, ...matches.creators];
  
  allMatches.forEach(match => {
    const talentStyles = match.aiAnalysis?.visualStyles || [];
    const talentTones = match.aiAnalysis?.tone || [];
    
    if (talentStyles.some(style => projectStyles.has(style))) styleMatches++;
    if (talentTones.some(tone => projectTones.has(tone))) toneMatches++;
  });
  
  return {
    styleAlignment: allMatches.length > 0 ? (styleMatches / allMatches.length) * 100 : 0,
    toneAlignment: allMatches.length > 0 ? (toneMatches / allMatches.length) * 100 : 0,
    perfectMatches: allMatches.filter(m => m.matchScore >= 90).length
  };
}

function analyzeAvailability(matches: any, project: any) {
  const available = {
    directors: matches.directors.filter(m => m.director?.availableForWork !== false).length,
    photographers: matches.photographers.filter(m => m.photographer?.availableForWork !== false).length,
    editors: matches.editors.filter(m => m.editor?.availableForWork !== false).length,
    creators: matches.creators.filter(m => m.creator?.availableForWork !== false).length
  };
  
  return {
    availableNow: available,
    percentageAvailable: {
      directors: matches.directors.length > 0 ? 
        Math.round((available.directors / matches.directors.length) * 100) : 0,
      photographers: matches.photographers.length > 0 ? 
        Math.round((available.photographers / matches.photographers.length) * 100) : 0,
      editors: matches.editors.length > 0 ? 
        Math.round((available.editors / matches.editors.length) * 100) : 0,
      creators: matches.creators.length > 0 ? 
        Math.round((available.creators / matches.creators.length) * 100) : 0,
    }
  };
}

function generateTeamCompositionRecommendations(matches: any) {
  const recommendations = [];
  
  // Check for strong creative partnerships
  if (matches.directors.length > 0 && matches.photographers.length > 0) {
    const topDirector = matches.directors[0];
    const topPhotographer = matches.photographers[0];
    
    if (topDirector.matchScore >= 85 && topPhotographer.matchScore >= 85) {
      recommendations.push({
        type: "strong_pairing",
        message: "Top director and photographer show excellent compatibility",
        confidence: "high"
      });
    }
  }
  
  // Check for remote team viability
  const remoteCapableCount = [
    ...matches.editors.filter(m => m.editor?.remoteCapable),
    ...matches.creators
  ].length;
  
  if (remoteCapableCount > 2) {
    recommendations.push({
      type: "remote_viable",
      message: "Strong remote collaboration potential with editors and creators",
      confidence: "high"
    });
  }
  
  // Check for experience balance
  const experienceLevels = analyzeExperienceDistribution(matches);
  if (experienceLevels.veteran > 0 && experienceLevels.emerging > 0) {
    recommendations.push({
      type: "mentorship_opportunity",
      message: "Good mix of veteran and emerging talent for knowledge transfer",
      confidence: "medium"
    });
  }
  
  return recommendations;
}

// Additional endpoints remain the same but use enhanced transform functions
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

    const projectBrief = createEnhancedProjectBrief(project);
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

    const projectBrief = createEnhancedProjectBrief(project);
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

    const projectBrief = createEnhancedProjectBrief(project);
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

export async function generateCreatorMatches(req: Request, res: Response) {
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

    const creators = await storage.getCreatorsForMatching(filters);
    const creatorProfiles = creators.map(transformCreatorProfile);

    const projectBrief = createEnhancedProjectBrief(project);
    const matches = await multiRoleAI.generateCreatorMatches(projectBrief, creatorProfiles, topN);

    res.json({ matches });

  } catch (error) {
    console.error("Creator AI matching error:", error);
    res.status(500).json({ 
      error: "Creator AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// GET endpoints to retrieve saved matches remain the same
export async function getMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    console.log(`🔍 Retrieving saved multi-role matches for project ${projectId}`);

    // Get saved matches
    const [savedDirectorMatches, savedPhotographerMatches, savedEditorMatches, savedCreatorMatches] = await Promise.all([
      db.select().from(directorProjectMatches).where(eq(directorProjectMatches.projectId, projectId)),
      db.select().from(photographerProjectMatches).where(eq(photographerProjectMatches.projectId, projectId)),
      db.select().from(editorProjectMatches).where(eq(editorProjectMatches.projectId, projectId)),
      db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId))
    ]);

    // Get project details
    const project = await storage.getProject(projectId);

    // Enrich and return matches
    const enrichedMatches = await enrichSavedMatches({
      directors: savedDirectorMatches,
      photographers: savedPhotographerMatches,
      editors: savedEditorMatches,
      creators: savedCreatorMatches
    });

    return res.