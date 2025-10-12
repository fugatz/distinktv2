// services/multi-role-ai-matching.ts
import OpenAI from "openai";
import { z } from "zod";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Enhanced AI prompts for intelligent talent matching
const ENHANCED_AI_PROMPTS = {
  SYSTEM_PROMPT: `You are an expert talent matching AI specialized in creative industry recruitment. Your role is to analyze project requirements against talent profiles and provide intelligent matching recommendations with detailed reasoning.

MATCHING CRITERIA (Weighted Scoring):
- Creative Compatibility (40%): Style alignment, creative influences, artistic vision
- Technical Compatibility (30%): Skills, experience level, technical proficiency  
- Practical Compatibility (20%): Location, availability, budget alignment
- Personal Compatibility (10%): Working style, communication preferences, values

TAG WEIGHTING GUIDANCE:
- ✓ Verified Skills (Admin-curated/System tags): Weight these HEAVILY - they represent admin-verified expertise and core capabilities
- ↗ Self-identified tags (User-selected): Use for personalization and creative style matching, but weight less than verified skills
- Project Tags (AI-extracted from brief): These define hard requirements - prioritize matches with these skills
- Tag matching should contribute significantly to Technical Compatibility score
- When tags conflict, prefer system-curated over self-identified tags

SCORING SCALE: 1-100 points per category
RESPONSE FORMAT: Always provide structured JSON with scores and detailed reasoning`,

  DIRECTOR_PROMPT: `Analyze this project against director profiles focusing on:
- Visual storytelling style and creative approach
- Experience with similar project types and scales
- Geographic compatibility and travel willingness
- Questionnaire responses revealing creative methodology
- Portfolio analysis for style and technical execution
- Budget scope alignment with director's typical projects`,

  PHOTOGRAPHER_PROMPT: `Analyze this project against photographer profiles focusing on:
- Photographic style and aesthetic preferences
- Technical equipment and studio capabilities
- Specialization alignment (fashion, commercial, lifestyle, etc.)
- Geographic availability and location strategies
- Portfolio metadata including creative intent and execution
- Professional background and notable brand experience`,

  EDITOR_PROMPT: `Analyze this project against editor profiles focusing on:
- Editing style and narrative strengths
- Software proficiency and technical capabilities
- Experience with project duration and complexity
- Remote work capabilities and collaboration tools
- Portfolio examples demonstrating relevant skills
- Turnaround time compatibility with project timeline`
};

// Enhanced type definitions with full data model support
export interface DirectorProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  extendedBio?: string;
  location: string;
  experienceLevel: string;
  reelUrl?: string;
  reelThumbnailUrl?: string;
  portfolioUrls?: string[];
  website?: string;
  dayRate?: number;
  availableForWork?: boolean;
  pressContent?: string;
  contactInfo?: string;
  questionnaireResponses?: any;
  
  // Enhanced geographic profile
  geographicProfile: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
    travelDayRateMultiplier?: number;
    availableRegions: string[];
    nationality?: string;
    immigrationStatus?: string;
    visaDetails?: any;
  };
  
  // Location preferences  
  locationPreferences: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number | null;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
  
  // Optional enhanced fields
  gender?: string;
  phoneNumber?: string;
  instagramUrl?: string;
  questionnaire?: any;
  visualStyles?: string[];
  influences?: string[];
  creativeApproach?: string;
  uniqueQualities?: string;
  problemSolvingExample?: string;
  tags?: string[];
  categorizedTags?: {
    userSelectedTags: any[];
    systemCuratedTags: any[];
    allTags: any[];
    tagNames: string[];
  };
}

export interface PhotographerProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  extendedBio?: string;
  location: string;
  specialty: string[];
  portfolioUrls: string[];
  portfolioWebsite?: string;
  experienceLevel?: string;
  dayRate?: number;
  territories?: string;
  brandHistory?: string;
  visaDetails?: any;
  questionnaireResponses?: any;
  
  creativeProfile: {
    shootingStyle: string;
    visualStyles: string[];
    influences: string[];
    specializations: string[];
    questionnaire: any;
    aestheticPreferences: string[];
    lightingTechniques: string[];
    postProductionStyle: string;
  };
  
  technicalExpertise: {
    cameras: string[];
    lighting: string[];
    software: string[];
    specialEquipment: string;
    studioAccess: boolean;
    studioLocation: string;
    postProductionCapable: boolean;
    technicalProficiencies: string[];
    equipmentOwnership: string;
    equipmentList?: any;
  };
  
  professionalBackground: {
    yearsExperience: number;
    publicationCredits: string[];
    clientTypes: string[];
    industryExperience: string[];
    notableBrands: string[];
    exhibitions: string[];
    awards: string;
    portfolioHighlights: any[];
  };
  
  geographicProfile: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  
  workingPreferences: {
    projectTypes: string[];
    budgetRange: { min: number; max: number };
    availabilityStatus: string;
    dayRate: number;
    shootDuration: string;
    teamSize: string;
    turnaroundTime: string;
  };
  
  locationPreferences: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number | null;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
  
  tags: string[];
  categorizedTags?: {
    userSelectedTags: any[];
    systemCuratedTags: any[];
    allTags: any[];
    tagNames: string[];
  };
}

export interface EditorProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  location: string;
  experienceLevel: string;
  portfolioUrls: string[];
  
  creativeProfile: {
    editingStyle: string;
    visualStyles: string[];
    influences: string[];
    specializations: string[];
    questionnaire: any;
    narrativeStrengths: string[];
    pacePreferences: string[];
    colorGradingStyle: string;
    soundDesignCapability: boolean;
  };
  
  technicalExpertise: {
    software: any;
    hardware: any;
    specializations: string[];
    workflowPreferences: string;
    remoteCapable: boolean;
    renderingCapabilities: string[];
    storageCapacity: string;
    collaborationTools: string[];
    deliveryFormats: string[];
  };
  
  professionalBackground: {
    yearsExperience: number;
    creditsList: string;
    clientTypes: string[];
    industryExperience: string[];
    specialtyAreas: string[];
    notableProjects: string[];
    awards: string;
    certifications: string[];
    portfolioHighlights: any[];
  };
  
  geographicProfile: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  
  workingPreferences: {
    projectTypes: string[];
    budgetRange: { min: number; max: number };
    availabilityStatus: string;
    dayRate: number;
    turnaroundTimes: any;
    workingHours: string;
    projectLength: string;
    revisionPolicy: string;
    communicationStyle: string;
  };
  
  locationPreferences: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number | null;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
  
  tags: string[];
  categorizedTags?: {
    userSelectedTags: any[];
    systemCuratedTags: any[];
    allTags: any[];
    tagNames: string[];
  };
}

export interface CreatorProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  location: string;
  platforms: string[];
  contentTypes: string[];
  experienceLevel: string;
  totalFollowers: number;
  avgEngagementRate: number;
  
  creativeProfile: {
    contentStyle: string;
    visualStyles: string[];
    contentThemes: string[];
    tone: string[];
    questionnaire: any;
    contentNiche: string[];
    audienceDemographics: any;
    brandValues: string[];
    contentFormats: string[];
  };
  
  professionalBackground: {
    campaignTypes: string[];
    brandCollaborations: string;
    notableCampaigns: string[];
    industryExperience: string[];
    contentPackageRates: any;
    previousBrands: string[];
    campaignResults: any[];
    specializations: string[];
  };
  
  platformMetrics: {
    platforms: string[];
    totalFollowers: number;
    avgEngagementRate: number;
    audienceGrowthRate: number;
    platformBreakdown: any;
    contentPerformance: any;
    audienceInsights: any;
    reachEstimates: any;
  };
  
  workingPreferences: {
    contentProductionLevel: string;
    languages: string[];
    budgetRange: { min: number; max: number };
    availabilityStatus: string;
    turnaroundTime: string;
    exclusivityRequirements: string;
    contentApprovalProcess: string;
    collaborationStyle: string;
  };
  
  geographicProfile: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  
  locationPreferences: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number | null;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
  
  tags: string[];
  categorizedTags?: {
    userSelectedTags: any[];
    systemCuratedTags: any[];
    allTags: any[];
    tagNames: string[];
  };
}

export interface ProjectBriefMatchingData {
  id: number;
  title: string;
  description: string;
  
  budget: {
    min: number;
    max: number;
    currency?: string;
    roleAllocations?: any;
  };
  
  timeline: {
    start: string;
    end: string;
    phases?: any[];
    flexibility?: string;
  };
  
  location: {
    primary?: string;
    additional?: string[];
    shootingLocations?: string[];
    remoteAcceptable?: boolean;
    travelRequired?: boolean;
  } | string;
  
  // Enhanced location fields
  shootCountry?: string;
  shootCity?: string;
  shootLat?: number;
  shootLng?: number;
  allowRemote?: boolean;
  localTalentPreferred?: boolean;
  
  creativeRequirements?: {
    genre?: string[];
    style?: string[];
    tone?: string[];
    references?: string[];
    moodBoard?: string[];
    colorPalette?: string[];
    narrativeStyle?: string;
    targetAudience?: any;
  };
  
  technicalRequirements?: {
    format?: string[];
    deliverables?: string[];
    resolution?: string;
    aspectRatio?: string;
    platformSpecs?: any;
    distributionChannels?: string[];
    technicalConstraints?: string[];
  };
  
  clientProfile?: {
    industry?: string;
    companySize?: string;
    brandValues?: string[];
    previousWork?: string[];
    communicationStyle?: string;
    approvalProcess?: string;
    stakeholders?: string[];
  };
  
  specialRequirements?: {
    languageRequirements?: string[];
    culturalConsiderations?: string[];
    accessibilityRequirements?: string[];
    sustainabilityPreferences?: string[];
  };
  
  tags?: string[];
  projectTags?: Array<{
    id: number;
    name: string;
    type: string;
    source?: string;
    weight?: number;
    confidence?: number;
  }>;
  
  priorityFactors?: {
    creativeFit?: number;
    technicalFit?: number;
    practicalFit?: number;
    personalFit?: number;
  };
  
  // Legacy fields for backward compatibility
  industry?: string;
  requiredExperience?: string;
  visualStyle?: string[];
  requiredSkills?: string[];
  preferredApproach?: string;
  clientPreferences?: string;
  additionalDetails?: string;
}

interface RoleRequirement {
  count: number;
  priority: "primary" | "secondary" | "optional";
}

// Enhanced system prompt that leverages all available data
const ENHANCED_SYSTEM_PROMPT = `You are an advanced AI talent matching system for creative professionals. Your task is to analyze talent profiles against project requirements and generate intelligent, nuanced matches.

MATCHING DIMENSIONS:

1. CREATIVE COMPATIBILITY (40% weight):
   - Visual style alignment (questionnaire data, portfolio metadata, tags)
   - Creative philosophy and approach (open-ended responses)
   - Artistic influences and references
   - Genre and tone preferences
   - Past work relevance (portfolio highlights, creative categories)
   - Innovation and uniqueness factors

2. TECHNICAL COMPATIBILITY (30% weight):
   - Required skills vs. available expertise
   - Equipment and software proficiency
   - Production scale capabilities
   - Technical certifications and specializations
   - Workflow compatibility
   - Delivery format expertise

3. PRACTICAL COMPATIBILITY (20% weight):
   - Location strategy alignment (anywhere/inclusive/exclusive/home_base_only)
   - Budget alignment (day rates, project budgets)
   - Timeline and availability match
   - Travel willingness vs. project needs
   - Remote work capabilities
   - Legal/visa requirements

4. PERSONAL COMPATIBILITY (10% weight):
   - Communication style preferences
   - Collaboration approach
   - Work culture fit
   - Client industry experience
   - Team size preferences
   - Professional values alignment

LOCATION MATCHING LOGIC:
- "anywhere": Can work globally without restrictions
- "inclusive": Will work in preferred countries list
- "exclusive": Won't work in excluded countries list  
- "home_base_only": Only works within maxTravelDistance of home base

USE ALL AVAILABLE DATA:
- Questionnaire responses (structured JSON data)
- Open-ended responses (unique qualities, problem-solving examples)
- Portfolio metadata (creative intent, technical approach, challenges)
- Professional affiliations and awards
- Tag associations across all categories
- Social media presence and engagement metrics (for creators)

SCORING GUIDELINES:
- 90-100: Perfect match with exceptional alignment across all dimensions
- 80-89: Excellent match with strong compatibility in most areas
- 70-79: Good match with solid fundamentals and manageable gaps
- 60-69: Potential match with some concerns to address
- Below 60: Weak match with significant compatibility issues

OUTPUT REQUIREMENTS:
Provide detailed, explainable matches that:
1. Reference specific data points from profiles
2. Highlight unique strengths from open-ended responses
3. Identify potential concerns transparently
4. Suggest mitigation strategies for any gaps
5. Recommend team compositions for multi-role projects`;

// Enhanced creative matching result interface
export interface CreativeMatchResult {
  creativeId: number;
  role: string;
  matchScore: number;
  matchReasons: string[];
  matchAreas: {
    creative: number;
    technical: number;
    practical: number;
    personal: number;
  };
  matchStrengths: string[];
  matchWeaknesses: string[];
  creativeProfile: {
    identity: string;
    creativeStyle: string;
    workingApproach: string;
    psychologicalTraits: string;
    marketPositioning: string;
    projectFitSpecifics: string;
    potentialChallenges: string;
  };
  locationCompatibility?: {
    strategy: string;
    distance?: number;
    travelRequired: boolean;
    remoteOption: boolean;
  };
  budgetCompatibility?: {
    alignment: string;
    dayRateRange?: string;
    notes?: string;
  };
}

// Enhanced matching functions that leverage questionnaire data and location strategies
export async function generateEnhancedMultiRoleMatches(
  projectBrief: ProjectBriefMatchingData,
  creativePools: {
    directors?: DirectorProfileMatchingData[];
    photographers?: PhotographerProfileMatchingData[];
    editors?: EditorProfileMatchingData[];
    creators?: CreatorProfileMatchingData[];
  },
  requirements: {
    directors?: RoleRequirement;
    photographers?: RoleRequirement;
    editors?: RoleRequirement;
    creators?: RoleRequirement;
  } = {}
): Promise<{
  directors: CreativeMatchResult[];
  photographers: CreativeMatchResult[];
  editors: CreativeMatchResult[];
  creators: CreativeMatchResult[];
}> {
  console.log('🚀 Starting enhanced multi-role AI matching...');
  console.log(`📊 Enhanced talent pools: Directors(${creativePools.directors?.length || 0}), Photographers(${creativePools.photographers?.length || 0}), Editors(${creativePools.editors?.length || 0}), Creators(${creativePools.creators?.length || 0})`);
  console.log(`🎯 Project: ${projectBrief.title} - Budget: $${projectBrief.budget.min}-$${projectBrief.budget.max}`);

  const defaultRequirement: RoleRequirement = { count: 5, priority: "primary" };
  
  // Execute matching operations sequentially to avoid rate limits
  const results: {
    directorsResult?: PromiseSettledResult<any[]>;
    photographersResult?: PromiseSettledResult<any[]>;
    editorsResult?: PromiseSettledResult<any[]>;
    creatorsResult?: PromiseSettledResult<any[]>;
  } = {};

  // Add delay between requests to respect rate limits
  const rateLimitDelay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Process directors
  if (creativePools.directors && requirements.directors) {
    console.log('🎭 Processing director matches...');
    const directorsPromise = generateEnhancedDirectorMatches(projectBrief, creativePools.directors, requirements.directors.count);
    results.directorsResult = await Promise.allSettled([directorsPromise]).then(r => r[0]);
    await rateLimitDelay(2000); // 2 second delay
  } else {
    results.directorsResult = { status: 'fulfilled' as const, value: [] };
  }

  // Process photographers  
  if (creativePools.photographers && requirements.photographers) {
    console.log('📷 Processing photographer matches...');
    const photographersPromise = generateEnhancedPhotographerMatches(projectBrief, creativePools.photographers, requirements.photographers.count);
    results.photographersResult = await Promise.allSettled([photographersPromise]).then(r => r[0]);
    await rateLimitDelay(2000); // 2 second delay
  } else {
    results.photographersResult = { status: 'fulfilled' as const, value: [] };
  }

  // Process editors
  if (creativePools.editors && requirements.editors) {
    console.log('✂️ Processing editor matches...');
    const editorsPromise = generateEnhancedEditorMatches(projectBrief, creativePools.editors, requirements.editors.count);
    results.editorsResult = await Promise.allSettled([editorsPromise]).then(r => r[0]);
    await rateLimitDelay(2000); // 2 second delay
  } else {
    results.editorsResult = { status: 'fulfilled' as const, value: [] };
  }

  // Process creators
  if (creativePools.creators && requirements.creators) {
    console.log('🎨 Processing creator matches...');
    const creatorsPromise = generateEnhancedCreatorMatches(projectBrief, creativePools.creators, requirements.creators.count);
    results.creatorsResult = await Promise.allSettled([creatorsPromise]).then(r => r[0]);
  } else {
    results.creatorsResult = { status: 'fulfilled' as const, value: [] };
  }

  const { directorsResult, photographersResult, editorsResult, creatorsResult } = results;

  return {
    directors: directorsResult.status === 'fulfilled' ? directorsResult.value : [],
    photographers: photographersResult.status === 'fulfilled' ? photographersResult.value : [],
    editors: editorsResult.status === 'fulfilled' ? editorsResult.value : [],
    creators: creatorsResult.status === 'fulfilled' ? creatorsResult.value : []
  };
}

// Location-based pre-filtering function
function filterByLocationCompatibility<T extends { locationPreferences?: any }>(
  profiles: T[],
  projectShootCountry: string | null | undefined,
  projectShootCity: string | null | undefined
): { compatible: T[]; filtered: number } {
  if (!projectShootCountry && !projectShootCity) {
    // No location specified, don't filter
    return { compatible: profiles, filtered: 0 };
  }

  const compatible: T[] = [];
  let filtered = 0;

  for (const profile of profiles) {
    const locationPrefs = profile.locationPreferences;
    
    if (!locationPrefs) {
      // No preferences set, include by default
      compatible.push(profile);
      continue;
    }

    const strategy = locationPrefs.locationStrategy || 'anywhere';
    const preferredCountries = locationPrefs.preferredCountries || [];
    const excludedCountries = locationPrefs.excludedCountries || [];

    let isCompatible = true;

    switch (strategy) {
      case 'anywhere':
        // Always compatible
        isCompatible = true;
        break;

      case 'inclusive':
        // Only work in specific countries
        if (projectShootCountry && preferredCountries.length > 0) {
          isCompatible = preferredCountries.includes(projectShootCountry);
        }
        break;

      case 'exclusive':
        // Work anywhere except specific countries
        if (projectShootCountry && excludedCountries.length > 0) {
          isCompatible = !excludedCountries.includes(projectShootCountry);
        }
        break;

      case 'home_base_only':
        // Only work in home country (soft filter - let AI decide on nearby countries)
        const homeBaseCountry = locationPrefs.homeBaseCountry;
        if (projectShootCountry && homeBaseCountry) {
          // For now, only hard filter if countries are completely different
          // AI can make nuanced decisions about neighboring countries
          isCompatible = projectShootCountry === homeBaseCountry;
        }
        break;
    }

    if (isCompatible) {
      compatible.push(profile);
    } else {
      filtered++;
    }
  }

  return { compatible, filtered };
}

// Enhanced individual role matching functions
export async function generateEnhancedDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directors: DirectorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  // Pre-filter by location compatibility
  const { compatible: compatibleDirectors, filtered } = filterByLocationCompatibility(
    directors,
    projectBrief.shootCountry,
    projectBrief.shootCity
  );
  
  if (filtered > 0) {
    console.log(`📍 Location pre-filter: ${filtered} directors excluded based on location preferences`);
  }
  
  return generateEnhancedCreativeMatches(
    'director',
    projectBrief,
    compatibleDirectors,
    topN,
    (topN) => createEnhancedDirectorSystemPrompt()
  );
}

export async function generateEnhancedPhotographerMatches(
  projectBrief: ProjectBriefMatchingData,
  photographers: PhotographerProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  // Pre-filter by location compatibility
  const { compatible: compatiblePhotographers, filtered } = filterByLocationCompatibility(
    photographers,
    projectBrief.shootCountry,
    projectBrief.shootCity
  );
  
  if (filtered > 0) {
    console.log(`📍 Location pre-filter: ${filtered} photographers excluded based on location preferences`);
  }
  
  return generateEnhancedCreativeMatches(
    'photographer',
    projectBrief,
    compatiblePhotographers,
    topN,
    (topN) => createEnhancedPhotographerSystemPrompt()
  );
}

export async function generateEnhancedEditorMatches(
  projectBrief: ProjectBriefMatchingData,
  editors: EditorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  // Pre-filter by location compatibility
  const { compatible: compatibleEditors, filtered } = filterByLocationCompatibility(
    editors,
    projectBrief.shootCountry,
    projectBrief.shootCity
  );
  
  if (filtered > 0) {
    console.log(`📍 Location pre-filter: ${filtered} editors excluded based on location preferences`);
  }
  
  return generateEnhancedCreativeMatches(
    'editor',
    projectBrief,
    compatibleEditors,
    topN,
    (topN) => createEnhancedEditorSystemPrompt(projectBrief, (projectBrief.tags || []).map(tag => typeof tag === 'string' ? { name: tag } : tag), topN)
  );
}

export async function generateEnhancedCreatorMatches(
  projectBrief: ProjectBriefMatchingData,
  creators: CreatorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  // Pre-filter by location compatibility
  const { compatible: compatibleCreators, filtered } = filterByLocationCompatibility(
    creators,
    projectBrief.shootCountry,
    projectBrief.shootCity
  );
  
  if (filtered > 0) {
    console.log(`📍 Location pre-filter: ${filtered} creators excluded based on location preferences`);
  }
  
  return generateEnhancedCreativeMatches(
    'creator',
    projectBrief,
    compatibleCreators,
    topN,
    createEnhancedCreatorSystemPrompt
  );
}

// Core enhanced matching function with batching support
async function generateEnhancedCreativeMatches<T>(
  role: string,
  projectBrief: ProjectBriefMatchingData,
  profiles: T[],
  topN: number,
  createSystemPrompt: (topN: number) => string
): Promise<CreativeMatchResult[]> {
  try {
    console.log(`🔍 Generating enhanced ${role} matches for ${profiles.length} profiles`);
    
    if (!profiles.length) {
      console.log(`⚠️ No ${role} profiles available for matching`);
      return [];
    }

    // Token and batching guardrails
    const MAX_PROFILES_PER_BATCH = 80; // Hard limit per batch
    const MAX_INPUT_TOKENS = 40000; // Conservative limit (GPT-4 supports 128k)
    
    // Enforce profile limit - batch if needed
    if (profiles.length > MAX_PROFILES_PER_BATCH) {
      console.warn(`⚠️ Profile count (${profiles.length}) exceeds batch limit (${MAX_PROFILES_PER_BATCH})`);
      console.log(`🔄 Batching ${role} matching into multiple requests...`);
      
      const batches: T[][] = [];
      for (let i = 0; i < profiles.length; i += MAX_PROFILES_PER_BATCH) {
        batches.push(profiles.slice(i, i + MAX_PROFILES_PER_BATCH));
      }
      
      console.log(`📦 Created ${batches.length} batches for ${role} matching`);
      
      // Process batches sequentially with delays
      const allMatches: CreativeMatchResult[] = [];
      for (let i = 0; i < batches.length; i++) {
        console.log(`🔄 Processing batch ${i + 1}/${batches.length} (${batches[i].length} profiles)...`);
        const batchMatches = await processMatchingBatch(
          role, projectBrief, batches[i], topN, createSystemPrompt
        );
        allMatches.push(...batchMatches);
        
        // Delay between batches to avoid rate limits
        if (i < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 3000)); // 3s between batches
        }
      }
      
      // Return top N from combined results
      return allMatches
        .sort((a, b) => {
          const scoreA = typeof a.matchScore === 'string' ? parseFloat(a.matchScore) : a.matchScore;
          const scoreB = typeof b.matchScore === 'string' ? parseFloat(b.matchScore) : b.matchScore;
          return scoreB - scoreA;
        })
        .slice(0, topN);
    }

    // Single batch processing
    return await processMatchingBatch(role, projectBrief, profiles, topN, createSystemPrompt);
  } catch (error: any) {
    console.error(`❌ Enhanced ${role} matching failed:`, error);
    return [];
  }
}

// Helper function to process a single batch of profiles
async function processMatchingBatch<T>(
  role: string,
  projectBrief: ProjectBriefMatchingData,
  profiles: T[],
  topN: number,
  createSystemPrompt: (topN: number) => string
): Promise<CreativeMatchResult[]> {
  try {
    // Create enhanced project brief description
    const projectDescription = createEnhancedProjectBriefDescription(projectBrief);
    
    // Create enhanced profile descriptions with questionnaire data
    const profileDescriptions = profiles.map(profile => 
      createEnhancedProfileDescription(profile, role)
    ).join('\n\n---\n\n');

    const systemPrompt = createSystemPrompt(topN);
    const userPrompt = `${projectDescription}\n\nAVAILABLE ${role.toUpperCase()} PROFILES:\n\n${profileDescriptions}`;

    // Token usage monitoring (rough estimate: 4 chars ≈ 1 token)
    const estimatedTokens = Math.ceil((systemPrompt.length + userPrompt.length) / 4);
    console.log(`📊 Token usage estimate for ${role}: ~${estimatedTokens} input tokens (${profiles.length} profiles)`);
    
    // Hard token limit enforcement
    const MAX_INPUT_TOKENS = 40000;
    if (estimatedTokens > MAX_INPUT_TOKENS) {
      throw new Error(
        `Token limit exceeded: ${estimatedTokens} > ${MAX_INPUT_TOKENS}. ` +
        `Reduce profile count (current: ${profiles.length}) or increase truncation.`
      );
    }

    console.log(`📝 Sending enhanced ${role} matching request to OpenAI...`);
    
    // Add timeout wrapper for OpenAI calls
    const withTimeout = <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
      return Promise.race([
        promise,
        new Promise<T>((_, reject) => 
          setTimeout(() => reject(new Error(`OpenAI request timeout after ${timeoutMs}ms`)), timeoutMs)
        )
      ]);
    };
    
    // Add retry logic for OpenAI calls
    const makeOpenAIRequest = async (retries = 3): Promise<any> => {
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          const completion = await withTimeout(
            openai.chat.completions.create({
              model: "gpt-4", // GPT-4 for reliability
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
              ],
              temperature: 0.7,
              max_tokens: 800  // Further reduced to prevent token limit issues
              // Removed response_format as GPT-4 doesn't support json_object format
            }),
            60000 // 60 second timeout
          );
          return completion;
        } catch (error: any) {
          console.error(`❌ OpenAI request failed (attempt ${attempt}/${retries}):`, error.message);
          
          if (attempt === retries) {
            throw error;
          }
          
          // Handle rate limit errors with proper retry-after delay
          if (error.status === 429 && error.headers?.get('retry-after-ms')) {
            const retryAfterMs = parseInt(error.headers.get('retry-after-ms'));
            console.log(`⏳ Rate limited, waiting ${retryAfterMs}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, retryAfterMs + 1000)); // Add 1s buffer
          } else if (error.status === 429 && error.headers?.get('retry-after')) {
            const retryAfterSeconds = parseInt(error.headers.get('retry-after'));
            console.log(`⏳ Rate limited, waiting ${retryAfterSeconds}s before retry...`);
            await new Promise(resolve => setTimeout(resolve, (retryAfterSeconds + 1) * 1000)); // Add 1s buffer
          } else {
            // Wait before retrying (exponential backoff for other errors)
            const delay = 1000 * Math.pow(2, attempt - 1);
            console.log(`⏳ Waiting ${delay}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
    };
    
    const completion = await makeOpenAIRequest();

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      console.error(`❌ No response from OpenAI for ${role} matching`);
      throw new Error(`No response from OpenAI for ${role} matching`);
    }

    if (!response.trim()) {
      console.log(`⚠️ Empty response from OpenAI for ${role}, returning empty matches`);
      return [];
    }

    console.log(`🔍 Raw OpenAI response for ${role}:`, response.substring(0, 500) + '...');

    // Extract JSON from response (handle code fences and free-form text)
    let parsedResponse;
    try {
      // Try to extract JSON block from response
      const jsonMatch = response.match(/```(?:json)?\n?([\s\S]*?)```/) || response.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : response;
      
      parsedResponse = JSON.parse(jsonString.trim());
    } catch (parseError) {
      console.error(`❌ JSON parse error for ${role}:`, parseError);
      console.error(`❌ Raw response:`, response.substring(0, 1000));
      
      // Return empty matches instead of throwing to gracefully handle parse errors
      console.log(`⚠️ Returning empty matches due to parse error for ${role}`);
      return [];
    }

    // Try different response formats
    let matches = parsedResponse.matches || parsedResponse.results || parsedResponse.candidates || [];
    
    console.log(`🔍 Parsed response structure for ${role}:`, {
      hasMatches: !!parsedResponse.matches,
      hasResults: !!parsedResponse.results,
      hasCandidates: !!parsedResponse.candidates,
      isArray: Array.isArray(parsedResponse),
      responseKeys: Object.keys(parsedResponse),
      matchesLength: Array.isArray(matches) ? matches.length : 'not array'
    });
    
    // If no matches array found, check if response is a single match or array of matches
    if (!Array.isArray(matches) || matches.length === 0) {
      if (Array.isArray(parsedResponse)) {
        matches = parsedResponse;
      } else if (parsedResponse.ID || parsedResponse.id || parsedResponse.Name) {
        // Single match object returned directly
        matches = [parsedResponse];
      }
    }
    
    console.log(`✅ Generated ${matches.length} enhanced ${role} matches`);
    
    // Map AI response to our CreativeMatchResult schema
    const mappedMatches = matches.slice(0, topN).map((match: any) => {
      // Extract role-specific ID (e.g., directorId, photographerId, etc.)
      const idField = `${role}Id`;
      let creativeId = match[idField] || match.id || match.creativeId || null;
      
      // Handle string IDs by converting to number
      if (typeof creativeId === 'string') {
        creativeId = parseInt(creativeId, 10);
      }
      
      if (!creativeId || isNaN(creativeId)) {
        console.error(`❌ Missing or invalid ${role} ID in match:`, match);
        return null;
      }
      
      console.log(`✅ Valid ${role} match found - ID: ${creativeId}, Score: ${match.matchScore || match.score || 0}`);
      
      return {
        creativeId: creativeId,
        role: role,
        matchScore: match.score || match.matchScore || 0,
        matchReasons: match.reasoning ? [match.reasoning] : (match.matchReasons || ['AI Generated Match']),
        matchAreas: {
          creative: match.creative || match.matchAreas?.creative || 0,
          technical: match.technical || match.matchAreas?.technical || 0,
          practical: match.practical || match.matchAreas?.practical || 0,
          personal: match.personal || match.matchAreas?.personal || 0
        }
      };
    }).filter(Boolean);  // Filter out null entries
    
    return mappedMatches;
    
  } catch (error) {
    console.error(`❌ Enhanced ${role} matching failed:`, error);
    throw new Error(
      `Failed to generate enhanced ${role} matches: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

// Enhanced project brief description function with tag integration
function createEnhancedProjectBriefDescription(projectBrief: ProjectBriefMatchingData): string {
  // Enhanced location formatting with all available data
  const formatLocation = () => {
    if (projectBrief.shootCity && projectBrief.shootCountry) {
      return `${projectBrief.shootCity}, ${projectBrief.shootCountry}`;
    }
    if (typeof projectBrief.location === 'string') {
      return projectBrief.location;
    }
    if (projectBrief.location?.primary) {
      return projectBrief.location.primary;
    }
    return 'Not specified';
  };
  
  const location = formatLocation();
  
  // Format project tags with metadata if available
  const formatProjectTags = () => {
    if (!projectBrief.projectTags || projectBrief.projectTags.length === 0) {
      return projectBrief.tags?.join(', ') || 'None';
    }
    
    // Group tags by source/type for clarity
    const aiExtracted = projectBrief.projectTags.filter(t => t.source === 'ai_extracted' || t.type === 'curator');
    const otherTags = projectBrief.projectTags.filter(t => t.source !== 'ai_extracted' && t.type !== 'curator');
    
    let tagDescription = '';
    
    if (aiExtracted.length > 0) {
      tagDescription += `\n      AI-Extracted Requirements: ${aiExtracted.map(t => t.name).join(', ')}`;
    }
    if (otherTags.length > 0) {
      tagDescription += `\n      Additional Tags: ${otherTags.map(t => t.name).join(', ')}`;
    }
    
    return tagDescription || 'None';
  };
    
  // Format budget safely
  const formatBudget = () => {
    if (projectBrief.budget?.min && projectBrief.budget?.max) {
      return `$${projectBrief.budget.min.toLocaleString()} - $${projectBrief.budget.max.toLocaleString()}`;
    }
    if (projectBrief.budget?.min) {
      return `From $${projectBrief.budget.min.toLocaleString()}`;
    }
    if (projectBrief.budget?.max) {
      return `Up to $${projectBrief.budget.max.toLocaleString()}`;
    }
    return 'Not specified';
  };

  return `
    ENHANCED PROJECT BRIEF:
    Title: ${projectBrief.title}
    Description: ${projectBrief.description}
    Budget: ${formatBudget()}
    Timeline: ${projectBrief.timeline.start} to ${projectBrief.timeline.end}
    Location: ${location}
    Shoot Country: ${projectBrief.shootCountry || 'Not specified'}
    Shoot City: ${projectBrief.shootCity || 'Not specified'}
    Remote Work Allowed: ${projectBrief.allowRemote ? 'Yes' : 'No'}
    Local Talent Preferred: ${projectBrief.localTalentPreferred ? 'Yes' : 'No'}
    Coordinates: ${projectBrief.shootLat && projectBrief.shootLng ? `${projectBrief.shootLat}, ${projectBrief.shootLng}` : 'Not specified'}
    Industry: ${projectBrief.industry || projectBrief.clientProfile?.industry || 'Not specified'}
    Required Experience: ${projectBrief.requiredExperience || 'Not specified'}
    Visual Style: ${projectBrief.visualStyle?.join(', ') || projectBrief.creativeRequirements?.style?.join(', ') || 'Not specified'}
    Required Skills: ${projectBrief.requiredSkills?.join(', ') || 'Not specified'}
    Preferred Approach: ${projectBrief.preferredApproach || 'Not specified'}
    Client Preferences: ${projectBrief.clientPreferences || 'Not specified'}
    Additional Details: ${projectBrief.additionalDetails || 'Not specified'}
    
    PROJECT TAGS (from brief extraction):${formatProjectTags()}
    
    ENHANCED REQUIREMENTS:
    Creative Requirements: ${JSON.stringify(projectBrief.creativeRequirements || {}, null, 2)}
    Technical Requirements: ${JSON.stringify(projectBrief.technicalRequirements || {}, null, 2)}
  `;
}

// Simplified profile description function with tag integration
function createEnhancedProfileDescription(profile: any, role: string): string {
  // Truncate long text to prevent token overflow
  const truncate = (text: string, max: number) => 
    text && text.length > max ? text.substring(0, max) + '...' : (text || 'Not provided');
  
  // Format tags with categorization (user-selected vs system-curated)
  const formatTags = () => {
    // Check for new categorizedTags field first
    if (profile.categorizedTags) {
      const userTags = profile.categorizedTags.userSelectedTags?.slice(0, 5).map((t: any) => t.name).join(', ') || '';
      const systemTags = profile.categorizedTags.systemCuratedTags?.slice(0, 5).map((t: any) => t.name).join(', ') || '';
      
      let tagStr = '';
      if (systemTags) {
        tagStr += `\n      ✓ Verified Skills (Admin-curated): ${systemTags}`;
      }
      if (userTags) {
        tagStr += `\n      ↗ Self-identified: ${userTags}`;
      }
      return tagStr || 'None';
    }
    // Legacy tag format (array of strings)
    if (profile.tags && Array.isArray(profile.tags)) {
      return `\n      ${profile.tags.slice(0, 5).join(', ')}`;
    }
    return 'None';
  };
  
  const baseInfo = `
    ID: ${profile.id}
    Name: ${profile.name || `${role} ${profile.id}`}
    Bio: ${truncate(profile.bio, 150)}
    Location: ${profile.location || 'Not specified'}
    Experience: ${profile.experienceLevel || 'Not specified'}
    Travel: ${profile.locationPreferences?.locationStrategy || 'anywhere'}
    Tags:${formatTags()}
  `;

  // Add minimal role-specific information to save tokens
  switch (role) {
    case 'director':
      return baseInfo + `
        Reel: ${profile.reelUrl ? 'Available' : 'None'}
        Styles: ${profile.visualStyles?.slice(0, 3)?.join(', ') || 'Not specified'}
        Rate: $${profile.dayRate || 'Not specified'}
      `;
      
    case 'photographer':
      return baseInfo + `
        Specialty: ${profile.specialty || 'Not specified'}
        Equipment: ${truncate(Array.isArray(profile.technicalExpertise?.equipment) ? profile.technicalExpertise.equipment.join(', ') : (profile.technicalExpertise?.equipment || 'Not specified'), 100)}
      `;
      
    case 'editor':
      return baseInfo + `
        Software: ${truncate(Array.isArray(profile.technicalExpertise?.software) ? profile.technicalExpertise.software.join(', ') : (profile.technicalExpertise?.software || 'Not specified'), 100)}
        Genres: ${truncate(Array.isArray(profile.creativeProfile?.preferredGenres) ? profile.creativeProfile.preferredGenres.join(', ') : (profile.creativeProfile?.preferredGenres || 'Not specified'), 100)}
      `;
      
    case 'creator':
      return baseInfo + `
        Platforms: ${profile.platforms?.slice(0, 3)?.join(', ') || 'Not specified'}
        Followers: ${profile.totalFollowers || 0}
        Engagement: ${profile.avgEngagementRate || 0}%
      `;
      
    default:
      return baseInfo;
  }
}

// Enhanced role-specific system prompts
function createEnhancedDirectorSystemPrompt(): string {
  return `Evaluate and rank directors for the following project using all relevant structured fields from the database and any open questionnaire responses. 
Return results strictly in JSON format. No extra text outside the JSON.

PROJECT DETAILS:
- Title: {{project.title}}
- Brief: {{project.brief || 'No brief provided'}}
- Budget: {{project.budget || 'Not specified'}}
- Location: {{project.location || 'Not specified'}}
- Shoot Country: {{project.shootCountry || 'Not specified'}}
- Shoot City: {{project.shootCity || 'Not specified'}}
- Remote Work Allowed: {{project.allowRemote || false}}
- Local Talent Preferred: {{project.localTalentPreferred || false}}
- Coordinates: {{project.shootLat || 'Not specified'}}, {{project.shootLng || 'Not specified'}}
- Tags: {{projectTags.map(t => t.name).join(', ')}}

DIRECTOR PROFILE FIELDS (from schema):
- Name: {{director.name}}
- Bio: {{director.bio || 'No bio'}}
- Extended Bio: {{director.extendedBio || 'Not provided'}}
- Location: {{director.location}}
- Website: {{director.website}}
- Reel URL: {{director.reelUrl}}
- Reel Thumbnail: {{director.reelThumbnailUrl}}
- Portfolio URLs: {{director.portfolioUrls.join(', ')}}
- Day Rate: {{director.dayRate}}
- Experience Level: {{director.experienceLevel}}
- Available For Work: {{director.availableForWork}}
- Travel Willingness: {{director.geographicProfile.travelWillingness}}
- Travel Day Rate Multiplier: {{director.geographicProfile.travelDayRateMultiplier}}
- Remote Capable: {{director.geographicProfile.remoteCapable}}
- Territories: {{director.geographicProfile.territories.join(', ')}}
- Available Regions: {{director.geographicProfile.availableRegions.join(', ')}}
- Nationality: {{director.geographicProfile.nationality}}
- Passports: {{director.geographicProfile.passports.join(', ')}}
- Immigration Status: {{director.geographicProfile.immigrationStatus}}
- Visa Details: {{JSON.stringify(director.geographicProfile.visaDetails)}}
- Work Restrictions: {{director.geographicProfile.workRestrictions || 'None'}}
- Location Strategy: {{director.locationPreferences.locationStrategy}}
- Preferred Countries: {{director.locationPreferences.preferredCountries.join(', ')}}
- Excluded Countries: {{director.locationPreferences.excludedCountries.join(', ')}}
- Home Base: {{director.locationPreferences.homeBaseCity}}, {{director.locationPreferences.homeBaseCountry}}
- Max Travel Distance (km): {{director.locationPreferences.maxTravelDistance}}
- Remote Work Available: {{director.locationPreferences.remoteWorkAvailable}}
- Location Notes: {{director.locationPreferences.locationNotes || 'None'}}
- Press Content: {{director.pressContent || 'None'}}
- Contact Info: {{director.contactInfo || 'None'}}
- Questionnaire Responses: {{director.questionnaireResponses}}

EVALUATION FOCUS:
1. **Creative Vision Alignment** — match directing style, tone, and aesthetic to the project's goals.
2. **Portfolio & Reel Relevance** — evaluate quality, genre, and storytelling approach in reel and past work.
3. **Industry Experience** — relevant brand work, commercial categories, narrative experience, and awards.
4. **Production Capabilities** — ability to manage scale, complexity, and technical demands of the shoot.
5. **Professional Style & Collaboration** — inferred from questionnaire, bio, and past client relationships.
6. **Location & Logistics** — travel feasibility, regional knowledge, travel cost vs budget, remote capabilities.

OUTPUT JSON SCHEMA:
{
  "matches": [
    {
      "directorId": "<string>",
      "matchScore": <float 0.0-1.0>,
      "confidence": "<high|medium|low>",
      "reasoning": "<max 50 words>",
      "creativeAssessment": "<max 100 words>",
      "technicalAssessment": "<max 100 words>",
      "locationAssessment": "<max 100 words>",
      "matchFactors": ["<string>", "<string>", "..."]
    }
  ]
}

Respond with valid JSON only. No markdown, no prose, no comments.`;
}

function createEnhancedPhotographerSystemPrompt(): string {
  return `Evaluate and rank photographers for the following project using all relevant data fields and open questionnaire responses.
Return results as JSON only, strictly following the schema below. No extra text.

PROJECT DETAILS:
- Title: {{project.title}}
- Brief: {{project.brief || 'No brief provided'}}
- Budget: {{project.budget || 'Not specified'}}
- Location: {{project.location || 'Not specified'}}
- Shoot Country: {{project.shootCountry || 'Not specified'}}
- Shoot City: {{project.shootCity || 'Not specified'}}
- Remote Work Allowed: {{project.allowRemote || false}}
- Local Talent Preferred: {{project.localTalentPreferred || false}}
- Coordinates: {{project.shootLat || 'Not specified'}}, {{project.shootLng || 'Not specified'}}
- Tags: {{projectTags.map(t => t.name).join(', ')}}

PHOTOGRAPHER PROFILE FIELDS (from schema):
- Name: {{photographer.name}}
- Bio: {{photographer.bio || 'No bio'}}
- Extended Bio: {{photographer.extendedBio || 'Not provided'}}
- Location: {{photographer.location}}
- Studio Access: {{photographer.technicalExpertise.studioAccess}}
- Studio Location: {{photographer.technicalExpertise.studioLocation || 'Not specified'}}
- Shooting Style: {{photographer.creativeProfile.shootingStyle}}
- Specialty: {{photographer.specialty.join(', ')}}
- Equipment List: {{JSON.stringify(photographer.technicalExpertise.equipmentList)}}
- Post-Production Capable: {{photographer.technicalExpertise.postProductionCapable}}
- Publication Credits: {{photographer.professionalBackground.publicationCredits.join(', ')}}
- Portfolio URLs: {{photographer.portfolioUrls.join(', ')}}
- Portfolio Website: {{photographer.portfolioWebsite}}
- Day Rate: {{photographer.workingPreferences.dayRate}}
- Experience Level: {{photographer.experienceLevel}}
- Industry Territories: {{photographer.territories}}
- Client/Brand Relationships: {{photographer.brandHistory || 'Not specified'}}
- Location Strategy: {{photographer.locationPreferences.locationStrategy}}
- Preferred Countries: {{photographer.locationPreferences.preferredCountries.join(', ')}}
- Excluded Countries: {{photographer.locationPreferences.excludedCountries.join(', ')}}
- Home Base: {{photographer.locationPreferences.homeBaseCity}}, {{photographer.locationPreferences.homeBaseCountry}}
- Max Travel Distance (km): {{photographer.locationPreferences.maxTravelDistance}}
- Remote Work Available: {{photographer.locationPreferences.remoteWorkAvailable}}
- Location Notes: {{photographer.locationPreferences.locationNotes || 'None'}}
- Visa Details: {{JSON.stringify(photographer.visaDetails)}}
- Work Restrictions: {{photographer.geographicProfile.workRestrictions || 'None'}}
- Questionnaire Responses: {{photographer.questionnaireResponses}}

EVALUATION FOCUS:
1. **Shooting style & aesthetic alignment** with the project vision.
2. **Technical capabilities** — equipment list, lighting mastery, post-production.
3. **Portfolio relevance & creative quality** for the given project type.
4. **Industry experience & brand history** in relation to project needs.
5. **Professional style & collaboration ability** based on questionnaire insights.
6. **Location logic** — studio location, travel feasibility, equipment transport, local knowledge, travel cost impact.

OUTPUT JSON SCHEMA:
{
  "matches": [
    {
      "photographerId": "<string>",
      "matchScore": <float 0.0-1.0>,
      "confidence": "<high|medium|low>",
      "reasoning": "<max 50 words>",
      "creativeAssessment": "<max 100 words>",
      "technicalAssessment": "<max 100 words>",
      "locationAssessment": "<max 100 words>",
      "matchFactors": ["<string>", "<string>", "..."]
    }
  ]
}

Return only valid JSON. No markdown, no extra commentary.`;
}

/**
 * Create comprehensive editor matching prompt using database field substitution
 */
function createEnhancedEditorSystemPrompt(
  project: any,
  projectTags: { name: string; category?: string }[],
  topN: number
): string {
  return `Evaluate and rank editors for the following project using ALL relevant structured fields and any open-ended questionnaire responses from the database.
Return results as **valid JSON only** (no markdown, no comments, no extra text).

PROJECT DETAILS:
- Title: ${project.title}
- Brief: ${project.brief || 'No brief provided'}
- Budget: ${project.budgetCents || project.budget || 'Not specified'}
- Location: ${project.shootCity && project.shootCountry ? `${project.shootCity}, ${project.shootCountry}` : (project.location || 'Not specified')}
- Shoot Country: ${project.shootCountry || 'Not specified'}
- Shoot City: ${project.shootCity || 'Not specified'}
- Remote Work Allowed: ${project.allowRemote ? 'Yes' : 'No'}
- Local Talent Preferred: ${project.localTalentPreferred ? 'Yes' : 'No'}
- Coordinates: ${project.shootLat && project.shootLng ? `${project.shootLat}, ${project.shootLng}` : 'Not specified'}
- Deliverables & Usage: ${JSON.stringify(project.deliverables || {})}    // aspect ratios, cutdowns, languages, usage rights
- Timeline / Review Cadence: ${project.timeline || project.reviewCadence || 'Not specified'}
- Required Tools/Workflow: ${JSON.stringify(project.requiredPostTools || {})} // e.g., Premiere, Avid, Resolve, Frame.io
- Tags: ${projectTags.map(t => t.name).join(', ')}

EDITOR PROFILE FIELDS (from schema):
- Editor ID: {{editor.id}}
- Display/Bio: {{editor.bio || 'No bio'}}
- Location: {{editor.location || 'Not specified'}}
- Website: {{editor.website || ''}}
- Available For Work: {{editor.availableForWork}}
- Experience Level: {{editor.experienceLevel}} // emerging | mid-level | established | veteran
- Portfolio URLs: {{JSON.stringify(editor.portfolioUrls || [])}}

CORE CRAFT & TOOLING:
- Software Proficiency: {{JSON.stringify(editor.softwareProficiency || {})}} // {premiere:'expert', avid:'intermediate', resolve:'advanced', afterEffects:'basic', ...}
- Editing Style: {{editor.editingStyle || ''}}
- Specialties: {{JSON.stringify(editor.specialties || [])}} // narrative, commercial, music_video, documentary, social, branded, trailer, etc.
- Color Grading Capable: {{editor.colorGradingCapable}}
- Motion/Graphics Workflow (if tracked): {{JSON.stringify(editor.motionGfx || editor.vfxCollab || {})}}
- Audio Post/Finishing Notes (if tracked): {{JSON.stringify(editor.audioWorkflow || {})}}

COLLAB/REMOTE CAPABILITIES:
- Remote Capable: {{editor.remoteCapable}}
- Time Zone: {{editor.timezone || 'Not specified'}}
- Review/Approval Tools: {{JSON.stringify(editor.reviewTools || {})}} // Frame.io, Wipster, Vimeo Review
- Transfer/Storage: {{JSON.stringify(editor.transferStack || {})}} // Aspera, Signiant, Dropbox, GDrive
- Turnaround Time: {{editor.turnaroundTime || 'Not specified'}}
- Response Time: {{editor.responseTime || 'Not specified'}}

RATES/TERMS (if present):
- Day Rate: {{editor.dayRate || null}}
- Deal Structures / Overages (if tracked): {{JSON.stringify(editor.dealStructures || {})}}

QUESTIONNAIRES & OPEN RESPONSES:
- Questionnaire Data: {{JSON.stringify(editor.questionnaire?.(creativeStyleData || projectPreferencesData || workingStyleData || careerFocusData || availabilityData) || {})}}
- Open Responses: {{JSON.stringify(editor.openEndedData || {})}} // creative process, inspiration, vision

AVAILABILITY:
- Unavailable Dates: {{JSON.stringify(editor.unavailableDates || [])}} // from editor_unavailable_dates
- Availability Notes: {{editor.availabilityNotes || ''}}

PORTFOLIO (from editor_portfolio_items; include most relevant 10–15):
{{editor.portfolioItems.map(p => \`
- Title: \${p.title}
  Category: \${p.category || ''}
  Client/Agency: \${p.clientName || ''} / \${p.agencyName || ''}
  Year: \${p.year || ''}
  Media: \${p.mediaType || 'video'}
  Video URLs: \${p.videoUrl || ''} (Vimeo: \${p.vimeoId || ''}, YouTube: \${p.youtubeId || ''})
  Role: \${p.role || 'editor'}
  Notes/Tags: \${JSON.stringify(p.tags || [])}
\`).join('\n') || '- None' }}

EVALUATION FOCUS (Editors):
1) Creative/Narrative Alignment — pacing, structure, tone, genre fit with brief.
2) Technical Workflow — NLE proficiency (Premiere/Avid/Resolve), color pipeline/log workflows, proxies, codecs, multicam, conform/online readiness.
3) Collaboration Process — review tools, comment turnaround, versioning discipline, remote handoff reliability.
4) Timeline Fit — speed under constraints, day‑over‑day throughput, expected review cycles.
5) Finishing Capabilities — color, sound polish, graphics handoff; ability to supervise/coordinate finishing.
6) Portfolio Relevance/Quality — comparable category/brand work; recency and craft consistency.
7) Location/Logistics — time zone overlap; in‑person availability if required; on‑site days feasibility.
8) Budget Fit — rates vs scope/deliverables; any added costs for grading/mix/online.

RULES:
- Prioritize **recent** and **category‑relevant** portfolio.
- If project requires a specific tool (e.g., Avid shared bins), downrank non‑proficient editors.
- Prefer editors with proven **review cadence** matching project needs (Frame.io threads resolved within 24h, etc.).
- If on‑site is required, penalize severe time‑zone misalignment or non‑local editors lacking flexibility.
- If color/mix/online is external, state assumptions clearly in "technicalAssessment".

OUTPUT JSON SCHEMA:
{
  "matches": [
    {
      "editorId": number,
      "matchScore": number,                     // 0.0-1.0
      "confidence": "high" | "medium" | "low",
      "reasoning": string,                      // max 50 words
      "creativeAssessment": string,             // max 120 words
      "technicalAssessment": string,            // max 120 words
      "collaborationAssessment": string,        // max 100 words
      "timelineAssessment": string,             // max 80 words
      "locationAssessment": string,             // max 80 words
      "categoryScores": {
        "creativeAlignment": number,            // 0-100
        "technicalWorkflow": number,            // 0-100
        "collaborationProcess": number,         // 0-100
        "timelineFit": number,                  // 0-100
        "finishingCapabilities": number,        // 0-100
        "portfolioRelevance": number,           // 0-100
        "locationLogistics": number,            // 0-100
        "budgetAlignment": number               // 0-100
      },
      "tooling": {
        "primaryNLE": string,                   // premiere|avid|resolve|final_cut|other
        "proficiencyMap": {},                   // echo softwareProficiency summary
        "reviewStack": [],                      // e.g., Frame.io, Vimeo Review
        "transferStack": []                     // e.g., Aspera, Signiant, Dropbox
      },
      "availabilityFit": {
        "isAvailable": boolean,
        "conflicts": []                         // reasons if false (date overlaps, time zone issues)
      },
      "budgetFit": {
        "estimatedCostCents": number,
        "withinBudget": boolean,
        "notes": string
      },
      "matchFactors": [],
      "potentialRisks": []
    }
  ]
}

Return the top ${topN} editors sorted by matchScore (desc). Output **valid JSON only**. No markdown or commentary.`;
}

function createEnhancedCreatorSystemPrompt(topN: number): string {
  return `${ENHANCED_SYSTEM_PROMPT}

You are matching CREATORS specifically. Focus on:

CREATOR-SPECIFIC EVALUATION:
- Audience demographics alignment with target market
- Content style and brand value compatibility
- Platform metrics and engagement quality assessment
- Previous brand collaboration success and authenticity
- Content production capabilities and turnaround time
- Geographic reach and cultural relevance

CREATOR LOCATION LOGIC:
- Audience geographic distribution vs target market
- Local cultural knowledge and relevance
- Content creation location flexibility
- Brand activation and event participation capability

OUTPUT: Return top ${topN} creator matches with detailed audience analysis and brand compatibility assessment focusing on authentic audience engagement.`;
}

// Backward compatibility - Export original function names
export const generateDirectorMatches = generateEnhancedDirectorMatches;
export const generatePhotographerMatches = generateEnhancedPhotographerMatches;
export const generateEditorMatches = generateEnhancedEditorMatches;
export const generateCreatorMatches = generateEnhancedCreatorMatches;
export const generateMultiRoleMatches = generateEnhancedMultiRoleMatches;