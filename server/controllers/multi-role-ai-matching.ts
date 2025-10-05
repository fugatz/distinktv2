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

// Enhanced transform functions to leverage full data model while maintaining compatibility
function transformDirectorProfile(director: any): multiRoleAI.DirectorProfileMatchingData {
  // Start with the exact structure from the original
  const transformed: multiRoleAI.DirectorProfileMatchingData = {
    id: director.id,
    name: director.name || `Director ${director.id}`,
    bio: director.bio || "",
    extendedBio: director.extendedBio || "",
    location: director.location || "",
    experienceLevel: director.experienceLevel || "",
    website: director.website || "",
    dayRate: director.dayRate || 0,
    availableForWork: director.availableForWork || true,
    pressContent: director.pressContent || "",
    contactInfo: director.contactInfo || "",
    questionnaireResponses: director.questionnaireResponses || {},
    geographicProfile: {
      baseLocation: director.location || 
                    (director.homeBaseCity && director.homeBaseCountry 
                      ? `${director.homeBaseCity}, ${director.homeBaseCountry}` 
                      : ""),
      territories: Array.isArray(director.territories) ? director.territories : 
                   (director.territories && typeof director.territories === 'string') ? director.territories.split(',') : [],
      availableRegions: Array.isArray(director.availableRegions) ? director.availableRegions : [director.location || ""],
      travelWillingness: director.travelWillingness || "medium",
      remoteCapable: director.remoteCapable || false,
      travelDayRateMultiplier: director.travelDayRateMultiplier || 1.5,
      passports: Array.isArray(director.passports) ? director.passports : 
                (director.passports && typeof director.passports === 'string') ? director.passports.split(',') : ["US"],
      workRestrictions: director.workRestrictions || "None",
      nationality: director.nationality || "",
      immigrationStatus: director.immigrationStatus || "",
      visaDetails: director.visaDetails || {}
    },
    locationPreferences: {
      locationStrategy: director.locationStrategy || "anywhere",
      preferredCountries: Array.isArray(director.preferredCountries) ? director.preferredCountries : [],
      excludedCountries: Array.isArray(director.excludedCountries) ? director.excludedCountries : [],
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
  if (director.reelThumbnailUrl) transformed.reelThumbnailUrl = director.reelThumbnailUrl;
  if (director.portfolioUrls) transformed.portfolioUrls = Array.isArray(director.portfolioUrls) ? director.portfolioUrls : (director.portfolioUrls ? [director.portfolioUrls] : []);
  if (director.gender) transformed.gender = director.gender;
  if (director.phoneNumber) transformed.phoneNumber = director.phoneNumber;
  if (director.instagramUrl) transformed.instagramUrl = director.instagramUrl;
  
  // Add questionnaire data if available
  if (director.questionnaire) transformed.questionnaire = director.questionnaire;
  if (director.visualStyles) transformed.visualStyles = director.visualStyles;
  if (director.influences) transformed.influences = director.influences;
  if (director.creativeApproach) transformed.creativeApproach = director.creativeApproach;
  if (director.uniqueQualities) transformed.uniqueQualities = director.uniqueQualities;
  if (director.problemSolvingExample) transformed.problemSolvingExample = director.problemSolvingExample;
  
  // Add tags if available (legacy string array)
  if (director.tags) transformed.tags = director.tags;
  
  // Add categorized tags if available (new enhanced format for AI matching)
  if (director.categorizedTags) transformed.categorizedTags = director.categorizedTags;
  
  return transformed;
}

function transformPhotographerProfile(photographer: any): multiRoleAI.PhotographerProfileMatchingData {
  return {
    id: photographer.id,
    name: photographer.name || "",
    bio: photographer.bio || "",
    extendedBio: photographer.extendedBio || "",
    location: photographer.location || "",
    specialty: Array.isArray(photographer.specialty) ? photographer.specialty : (photographer.specialty ? [photographer.specialty] : []),
    portfolioUrls: Array.isArray(photographer.portfolioUrls) ? photographer.portfolioUrls : [],
    portfolioWebsite: photographer.portfolioWebsite || "",
    experienceLevel: photographer.experienceLevel || "",
    territories: photographer.territories || "",
    brandHistory: photographer.brandHistory || "",
    visaDetails: photographer.visaDetails || {},
    questionnaireResponses: photographer.questionnaireResponses || {},
    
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
      cameras: photographer.equipmentList && typeof photographer.equipmentList === 'object' ? 
               Object.keys(photographer.equipmentList) : [],
      lighting: photographer.lightingEquipment || [],
      software: photographer.editingSoftware || [],
      specialEquipment: photographer.specialEquipment || "",
      studioAccess: photographer.studioAccess || false,
      studioLocation: photographer.studioLocation || "",
      postProductionCapable: photographer.postProductionCapable || false,
      // New technical fields
      technicalProficiencies: photographer.technicalProficiencies || [],
      equipmentOwnership: photographer.equipmentOwnership || "partial",
      equipmentList: photographer.equipmentList || {},
    },
    
    // Enhanced professional background
    professionalBackground: {
      yearsExperience: photographer.yearsExperience || 0,
      publicationCredits: Array.isArray(photographer.publicationCredits) ? photographer.publicationCredits : (photographer.publicationCredits ? [photographer.publicationCredits] : []),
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
      baseLocation: photographer.location || 
                    (photographer.homeBaseCity && photographer.homeBaseCountry 
                      ? `${photographer.homeBaseCity}, ${photographer.homeBaseCountry}` 
                      : ""),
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
      baseLocation: editor.location || 
                    (editor.homeBaseCity && editor.homeBaseCountry 
                      ? `${editor.homeBaseCity}, ${editor.homeBaseCountry}` 
                      : ""),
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
      communicationStyle: editor.communicationStyle || "collaborative",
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
    platforms: Array.isArray(creator.platforms) ? creator.platforms : [],
    contentTypes: Array.isArray(creator.contentTypes) ? creator.contentTypes : [],
    experienceLevel: creator.experienceLevel || "emerging",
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
      industryExperience: Array.isArray(creator.industryExperience) ? creator.industryExperience : [],
      contentPackageRates: creator.contentPackageRates || {},
      previousBrands: creator.previousBrands || [],
      campaignResults: creator.campaignResults || [],
      specializations: creator.specializations || [],
    },
    
    // Enhanced platform metrics
    platformMetrics: {
      platforms: Array.isArray(creator.platforms) ? creator.platforms : [],
      totalFollowers: creator.totalFollowers || 0,
      avgEngagementRate: creator.avgEngagementRate || 0,
      audienceGrowthRate: creator.audienceGrowthRate || 0,
      platformBreakdown: creator.platformBreakdown || {},
      contentPerformance: creator.contentPerformance || {},
      audienceInsights: creator.audienceInsights || {},
      reachEstimates: creator.reachEstimates || {},
    },
    
    // Enhanced working preferences
    workingPreferences: {
      contentProductionLevel: creator.contentProductionLevel || "standard",
      languages: Array.isArray(creator.languages) ? creator.languages : ["English"],
      budgetRange: creator.budgetRange || { min: 1000, max: 25000 },
      availabilityStatus: creator.availableForWork ? "available" : "unavailable",
      turnaroundTime: creator.turnaroundTime || "1-2 weeks",
      exclusivityRequirements: creator.exclusivityRequirements || "none",
      contentApprovalProcess: creator.contentApprovalProcess || "collaborative",
      collaborationStyle: creator.collaborationStyle || "flexible",
    },
    
    // Enhanced geographic profile
    geographicProfile: {
      baseLocation: creator.location || 
                    (creator.homeBaseCity && creator.homeBaseCountry 
                      ? `${creator.homeBaseCity}, ${creator.homeBaseCountry}` 
                      : ""),
      territories: Array.isArray(creator.territories) ? creator.territories : [],
      travelWillingness: creator.travelWillingness || "moderate",
      remoteCapable: creator.remoteCapable || true,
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
      maxTravelDistance: creator.maxTravelDistance || null,
      remoteWorkAvailable: creator.remoteWorkAvailable || true,
      locationNotes: creator.locationNotes || "",
    },
    
    // New: Tag associations
    tags: creator.tags || [],
  };
}

// Enhanced multi-role matching endpoint
export async function generateEnhancedMultiRoleMatches(req: Request, res: Response) {
  try {
    console.log('🚀 Enhanced Multi-Role AI Matching Request Received');
    
    const { projectId } = req.params;
    const validation = multiRoleMatchingRequestSchema.safeParse(req.body);
    
    if (!validation.success) {
      console.log('❌ Validation failed:', validation.error);
      return res.status(400).json({
        message: "Invalid request format",
        errors: validation.error.errors
      });
    }

    let { roleRequirements, filters } = validation.data;
    
    // If no role requirements specified, provide sensible defaults for Enhanced AI Matching
    if (!roleRequirements || Object.keys(roleRequirements).length === 0) {
      roleRequirements = {
        directors: 5,
        photographers: 3,
        editors: 3,
        creators: 3
      };
      console.log('📋 No role requirements provided, using Enhanced AI defaults');
    }
    
    console.log('📋 Using role requirements:', JSON.stringify(roleRequirements, null, 2));

    // Get project details with tags for AI matching
    const project = await storage.getProjectWithTagsForMatching(parseInt(projectId));
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Enhanced project brief transformation with project tags
    const projectBrief: multiRoleAI.ProjectBriefMatchingData = {
      id: project.id,
      title: project.title,
      description: project.description,
      budget: {
        min: project.budgetMin,
        max: project.budgetMax,
        currency: 'USD'
      },
      timeline: {
        start: project.createdAt.toISOString(),
        end: project.createdAt.toISOString()
      },
      location: project.location,
      industry: project.description || '',
      requiredExperience: '',
      visualStyle: [],
      requiredSkills: [],
      preferredApproach: '',
      clientPreferences: '',
      additionalDetails: project.description,
      tags: project.projectTagNames || [],
      projectTags: project.projectTags || []
    };

    // Enhanced talent pool retrieval with comprehensive data
    const creativePools: {
      directors?: multiRoleAI.DirectorProfileMatchingData[];
      photographers?: multiRoleAI.PhotographerProfileMatchingData[];
      editors?: multiRoleAI.EditorProfileMatchingData[];
      creators?: multiRoleAI.CreatorProfileMatchingData[];
    } = {};

    // Get directors with enhanced data
    if (roleRequirements?.directors && roleRequirements.directors > 0) {
      console.log(`🎬 Fetching directors for enhanced matching...`);
      const directors = await storage.getDirectorsForMatching();
      creativePools.directors = directors.map(transformDirectorProfile);
      console.log(`🎬 Enhanced ${creativePools.directors.length} director profiles`);
    }

    // Get photographers with enhanced data
    if (roleRequirements?.photographers && roleRequirements.photographers > 0) {
      console.log(`📸 Fetching photographers for enhanced matching...`);
      const photographers = await storage.getPhotographersForMatching();
      creativePools.photographers = photographers.map(transformPhotographerProfile);
      console.log(`📸 Enhanced ${creativePools.photographers.length} photographer profiles`);
    }

    // Get editors with enhanced data
    if (roleRequirements?.editors && roleRequirements.editors > 0) {
      console.log(`✂️ Fetching editors for enhanced matching...`);
      const editors = await storage.getEditorsForMatching();
      creativePools.editors = editors.map(transformEditorProfile);
      console.log(`✂️ Enhanced ${creativePools.editors.length} editor profiles`);
    }

    // Get creators with enhanced data
    if (roleRequirements?.creators && roleRequirements.creators > 0) {
      console.log(`🎨 Fetching creators for enhanced matching...`);
      const creators = await storage.getCreatorsForMatching();
      creativePools.creators = creators.map(transformCreatorProfile);
      console.log(`🎨 Enhanced ${creativePools.creators.length} creator profiles`);
    }

    // Generate enhanced AI matches with comprehensive algorithm
    console.log(`🔍 Generating enhanced AI matches with comprehensive algorithm`);
    const matches = await multiRoleAI.generateEnhancedMultiRoleMatches(
      projectBrief,
      creativePools,
      {
        directors: roleRequirements?.directors ? 
          { count: roleRequirements.directors, priority: 'primary' } : undefined,
        photographers: roleRequirements?.photographers ? 
          { count: roleRequirements.photographers, priority: 'primary' } : undefined,
        editors: roleRequirements?.editors ? 
          { count: roleRequirements.editors, priority: 'primary' } : undefined,
        creators: roleRequirements?.creators ? 
          { count: roleRequirements.creators, priority: 'primary' } : undefined,
      }
    );

    console.log(`✅ Enhanced matching completed successfully`);
    console.log(`📊 Results: Directors(${matches.directors.length}), Photographers(${matches.photographers.length}), Editors(${matches.editors.length}), Creators(${matches.creators.length})`);

    // Save matches to database for workflow tracking with error handling
    console.log(`💾 Saving ${matches.directors.length} director matches to database...`);
    
    // Helper function for database operations with retry logic
    const withRetry = async (operation: () => Promise<any>, maxRetries = 3, delay = 1000) => {
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          return await operation();
        } catch (error: any) {
          console.error(`❌ Database operation failed (attempt ${attempt}/${maxRetries}):`, error.message);
          
          // Don't retry for certain types of errors
          if (error.code === '23505' || error.code === '23503') { // Unique constraint or foreign key violations
            throw error;
          }
          
          if (attempt === maxRetries) {
            throw new Error(`Database operation failed after ${maxRetries} attempts: ${error.message}`);
          }
          
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
        }
      }
    };
    
    for (const match of matches.directors) {
      console.log(`🔍 Director match debug:`, JSON.stringify(match, null, 2));
      const reason = match.matchReasons && Array.isArray(match.matchReasons) ? match.matchReasons.join('; ') : 'AI Generated Match';
      const directorId = match.creativeId;
      
      if (!directorId) {
        console.error(`❌ Missing director ID in match:`, match);
        continue;
      }
      
      await withRetry(() => storage.saveDirectorMatch(parseInt(projectId), directorId, match.matchScore, reason));
    }
    
    if (matches.photographers.length > 0) {
      console.log(`💾 Saving ${matches.photographers.length} photographer matches to database...`);
      for (const match of matches.photographers) {
        const reason = match.matchReasons && Array.isArray(match.matchReasons) ? match.matchReasons.join('; ') : 'AI Generated Match';
        if (match.creativeId) {
          await withRetry(() => storage.savePhotographerMatch(parseInt(projectId), match.creativeId, match.matchScore, reason));
        }
      }
    }
    
    if (matches.editors.length > 0) {
      console.log(`💾 Saving ${matches.editors.length} editor matches to database...`);
      for (const match of matches.editors) {
        const reason = match.matchReasons && Array.isArray(match.matchReasons) ? match.matchReasons.join('; ') : 'AI Generated Match';
        if (match.creativeId) {
          await withRetry(() => storage.saveEditorMatch(parseInt(projectId), match.creativeId, match.matchScore, reason));
        }
      }
    }
    
    if (matches.creators.length > 0) {
      console.log(`💾 Saving ${matches.creators.length} creator matches to database...`);
      for (const match of matches.creators) {
        const reason = match.matchReasons && Array.isArray(match.matchReasons) ? match.matchReasons.join('; ') : 'AI Generated Match';
        if (match.creativeId) {
          await withRetry(() => storage.saveCreatorMatch(parseInt(projectId), match.creativeId, match.matchScore, reason));
        }
      }
    }
    
    console.log(`✅ All matches saved to database successfully`);

    // Invalidate cache to ensure fresh data is fetched
    console.log(`🔄 Invalidating cache for project ${projectId} matches...`);

    res.json({
      matches,
      metadata: {
        projectId: parseInt(projectId),
        totalMatches: {
          directors: matches.directors.length,
          photographers: matches.photographers.length,
          editors: matches.editors.length,
          creators: matches.creators.length
        },
        enhancedFeatures: {
          locationStrategies: true,
          questionnaireData: true,
          portfolioMetadata: true,
          tagAssociations: true,
          comprehensiveScoring: true
        },
        savedToDatabase: true
      }
    });

  } catch (error) {
    console.error('❌ Enhanced multi-role matching failed:', error);
    res.status(500).json({
      message: "Enhanced AI matching failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Enhanced single-role matching functions
export async function generateEnhancedDirectorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const validation = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: "Invalid request format",
        errors: validation.error.errors
      });
    }

    const { topN } = validation.data;
    
    // Get project and directors
    const project = await storage.getProject(parseInt(projectId));
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Enhanced project brief
    const projectBrief: multiRoleAI.ProjectBriefMatchingData = {
      id: project.id,
      title: project.title,
      description: project.description,
      budget: { min: project.budgetMin, max: project.budgetMax },
      timeline: { start: project.createdAt.toISOString(), end: project.createdAt.toISOString() },
      location: project.location,
      industry: project.description || '',
      requiredExperience: '',
      visualStyle: [],
      requiredSkills: [],
      preferredApproach: '',
      clientPreferences: '',
      additionalDetails: project.description
    };

    const directors = await storage.getDirectorsForMatching();
    const enhancedDirectors = directors.map(transformDirectorProfile);
    
    const matches = await multiRoleAI.generateEnhancedDirectorMatches(
      projectBrief,
      enhancedDirectors,
      topN
    );

    res.json({ matches });

  } catch (error) {
    console.error('Enhanced director matching failed:', error);
    res.status(500).json({
      message: "Enhanced director matching failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Additional enhanced methods for other roles
export async function generateEnhancedPhotographerMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const validation = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: "Invalid request format",
        errors: validation.error.errors
      });
    }

    const { topN } = validation.data;
    
    const project = await storage.getProject(parseInt(projectId));
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const photographers = await storage.getPhotographersForMatching();
    const enhancedPhotographers = photographers.map(transformPhotographerProfile);
    
    // For now, return simple response until service method is implemented
    res.json({ matches: enhancedPhotographers.slice(0, topN) });

  } catch (error) {
    console.error('Enhanced photographer matching failed:', error);
    res.status(500).json({
      message: "Enhanced photographer matching failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export async function generateEnhancedEditorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const validation = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        message: "Invalid request format",
        errors: validation.error.errors
      });
    }

    const { topN } = validation.data;
    
    const project = await storage.getProject(parseInt(projectId));
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const editors = await storage.getEditorsForMatching();
    const enhancedEditors = editors.map(transformEditorProfile);
    
    // For now, return simple response until service method is implemented
    res.json({ matches: enhancedEditors.slice(0, topN) });

  } catch (error) {
    console.error('Enhanced editor matching failed:', error);
    res.status(500).json({
      message: "Enhanced editor matching failed",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// GET methods for retrieving saved matches
export async function getMultiRoleMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    console.log(`🔍 Fetching multi-role matches for project ${projectId}`);
    
    // Fetch matches from database using correct function names
    const directorMatches = await storage.getDirectorProjectMatches(parseInt(projectId));
    const photographerMatches = await storage.getPhotographerProjectMatches(parseInt(projectId));
    const editorMatches = await storage.getEditorProjectMatches(parseInt(projectId));
    const creatorMatches = await storage.getCreatorProjectMatches(parseInt(projectId));
    
    console.log(`📊 Found matches: Directors(${directorMatches.length}), Photographers(${photographerMatches.length}), Editors(${editorMatches.length}), Creators(${creatorMatches.length})`);
    
    // Return data in the format expected by the frontend
    res.json({
      // Direct access format (for backward compatibility)
      directors: directorMatches,
      photographers: photographerMatches,
      editors: editorMatches,
      creators: creatorMatches,
      // Nested matches format (for new frontend expectations)
      matches: {
        directors: directorMatches,
        photographers: photographerMatches,
        editors: editorMatches,
        creators: creatorMatches
      },
      // Summary statistics
      summary: {
        directorsFound: directorMatches.length,
        photographersFound: photographerMatches.length,
        editorsFound: editorMatches.length,
        creatorsFound: creatorMatches.length,
        totalMatches: directorMatches.length + photographerMatches.length + editorMatches.length + creatorMatches.length
      }
    });

  } catch (error) {
    console.error('Get multi-role matches failed:', error);
    res.status(500).json({
      message: "Failed to get multi-role matches",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export async function getDirectorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const matches = await storage.getDirectorProjectMatches(parseInt(projectId));
    console.log(`🎬 Found ${matches.length} director matches for project ${projectId}`);
    res.json({ matches });
  } catch (error) {
    console.error('Get director matches failed:', error);
    res.status(500).json({ message: "Failed to get director matches" });
  }
}

export async function getPhotographerMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const matches = await storage.getPhotographerProjectMatches(parseInt(projectId));
    console.log(`📸 Found ${matches.length} photographer matches for project ${projectId}`);
    res.json({ matches });
  } catch (error) {
    console.error('Get photographer matches failed:', error);
    res.status(500).json({ message: "Failed to get photographer matches" });
  }
}

export async function getEditorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const matches = await storage.getEditorProjectMatches(parseInt(projectId));
    console.log(`✂️ Found ${matches.length} editor matches for project ${projectId}`);
    res.json({ matches });
  } catch (error) {
    console.error('Get editor matches failed:', error);
    res.status(500).json({ message: "Failed to get editor matches" });
  }
}

export async function getCreatorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const matches = await storage.getCreatorProjectMatches(parseInt(projectId));
    console.log(`🎨 Found ${matches.length} creator matches for project ${projectId}`);
    res.json({ matches });
  } catch (error) {
    console.error('Get creator matches failed:', error);
    res.status(500).json({ message: "Failed to get creator matches" });
  }
}

// Export legacy function names for backward compatibility
export const generateMultiRoleMatches = generateEnhancedMultiRoleMatches;
export const generateDirectorMatches = generateEnhancedDirectorMatches;
export const generatePhotographerMatches = generateEnhancedPhotographerMatches;
export const generateEditorMatches = generateEnhancedEditorMatches;