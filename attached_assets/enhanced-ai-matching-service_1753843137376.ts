// services/multi-role-ai-matching.ts
import OpenAI from "openai";
import { z } from "zod";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Enhanced type definitions with full data model support
export interface DirectorProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  location: string;
  experienceLevel: string;
  reelUrl: string;
  portfolioUrls: string[];
  
  // Enhanced creative profile
  creativeProfile: {
    visualStyles: string[];
    influences: string[];
    creativeApproach: string;
    uniqueQualities: string;
    problemSolvingExample: string;
    questionnaire: any;
    creativeStrengths: string[];
    narrativePreferences: string[];
    technicalExpertise: string[];
    collaborationStyle: string;
  };
  
  // Enhanced geographic profile
  geographicProfile: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    maxTravelDistance: number | null;
    locationNotes: string;
  };
  
  // Enhanced technical capabilities
  technicalCapabilities: {
    cameras: string[];
    software: string[];
    specialEquipment: string;
    postProductionCapable: boolean;
    technicalProficiencies: string[];
    productionScale: string;
    specializations: string[];
  };
  
  // Enhanced professional background
  professionalBackground: {
    yearsExperience: number;
    clientTypes: string[];
    industryExperience: string[];
    awards: string;
    notableBrands: string[];
    publicationCredits: string[];
    professionalAffiliations: string[];
    portfolioHighlights: any[];
  };
  
  // Enhanced working preferences
  workingPreferences: {
    projectTypes: string[];
    budgetRange: { min: number; max: number };
    availabilityStatus: string;
    dayRate: number;
    crewPreferences: string;
    collaborationStyle: string;
    communicationPreferences: string[];
    workingHours: string;
    projectDuration: string;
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
  
  // Open-ended responses
  openEndedResponses: {
    uniqueQualities: string;
    problemSolvingExample: string;
    creativePhilosophy: string;
    careerHighlight: string;
    futureGoals: string;
  };
  
  tags: string[];
}

export interface PhotographerProfileMatchingData {
  id: number;
  name: string;
  bio: string;
  location: string;
  specialty: string;
  portfolioUrls: string[];
  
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
  };
  
  professionalBackground: {
    yearsExperience: number;
    publicationCredits: string;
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
}

export interface ProjectBriefMatchingData {
  id: number;
  title: string;
  description: string;
  
  budget: {
    min: number;
    max: number;
    currency: string;
    roleAllocations: any;
  };
  
  timeline: {
    start: string;
    end: string;
    phases: any[];
    flexibility: string;
  };
  
  location: {
    primary: string;
    additional: string[];
    shootingLocations: string[];
    remoteAcceptable: boolean;
    travelRequired: boolean;
  };
  
  creativeRequirements: {
    genre: string[];
    style: string[];
    tone: string[];
    references: string[];
    moodBoard: string[];
    colorPalette: string[];
    narrativeStyle: string;
    targetAudience: any;
  };
  
  technicalRequirements: {
    format: string[];
    deliverables: string[];
    resolution: string;
    aspectRatio: string;
    platformSpecs: any;
    distributionChannels: string[];
    technicalConstraints: string[];
  };
  
  clientProfile: {
    industry: string;
    companySize: string;
    brandValues: string[];
    previousWork: string[];
    communicationStyle: string;
    approvalProcess: string;
    stakeholders: string[];
  };
  
  specialRequirements: {
    languageRequirements: string[];
    culturalConsiderations: string[];
    accessibilityRequirements: string[];
    sustainabilityPreferences: string[];
  };
  
  tags: string[];
  
  priorityFactors: {
    creativeFit: number;
    technicalFit: number;
    practicalFit: number;
    personalFit: number;
  };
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

// Enhanced matching functions
export async function generateEnhancedMultiRoleMatches(
  projectBrief: ProjectBriefMatchingData,
  creativePools: {
    directors?: DirectorProfileMatchingData[];
    photographers?: PhotographerProfileMatchingData[];
    editors?: EditorProfileMatchingData[];
    creators?: CreatorProfileMatchingData[];
  },
  roleRequirements: {
    directors?: RoleRequirement;
    photographers?: RoleRequirement;
    editors?: RoleRequirement;
    creators?: RoleRequirement;
  }
) {
  const matches: any = {};

  // Generate matches for each role
  if (roleRequirements.directors && creativePools.directors) {
    matches.directors = await generateDirectorMatches(
      projectBrief,
      creativePools.directors,
      roleRequirements.directors.count
    );
  }

  if (roleRequirements.photographers && creativePools.photographers) {
    matches.photographers = await generatePhotographerMatches(
      projectBrief,
      creativePools.photographers,
      roleRequirements.photographers.count
    );
  }

  if (roleRequirements.editors && creativePools.editors) {
    matches.editors = await generateEditorMatches(
      projectBrief,
      creativePools.editors,
      roleRequirements.editors.count
    );
  }

  if (roleRequirements.creators && creativePools.creators) {
    matches.creators = await generateCreatorMatches(
      projectBrief,
      creativePools.creators,
      roleRequirements.creators.count
    );
  }

  return matches;
}

export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  topN: number = 5
) {
  const prompt = `
    Project Brief:
    ${JSON.stringify(projectBrief, null, 2)}
    
    Director Profiles:
    ${JSON.stringify(directorProfiles, null, 2)}
    
    Task: Analyze each director against the project requirements. Return the top ${topN} matches.
    
    Focus on:
    1. Creative vision alignment using questionnaire data and open-ended responses
    2. Visual style compatibility from portfolio metadata
    3. Location strategy fit (check locationStrategy field carefully)
    4. Experience with similar projects (from portfolio highlights)
    5. Communication and collaboration style
    6. Budget and timeline feasibility
    
    For each match, provide:
    - creativeId: director's ID
    - matchScore: 0-100
    - matchReasons: array of specific reasons
    - matchStrengths: array of key strengths
    - matchWeaknesses: array of potential concerns
    - recommendations: array of suggestions
    - collaborationFit: object with team dynamics insights
    - portfolioRelevance: array of relevant past projects
    - riskMitigation: array of risk mitigation strategies
    - matchAreas: object with scores for creative, technical, practical, personal
    
    Return as JSON array.
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: ENHANCED_SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000,
    });

    const response = JSON.parse(completion.choices[0].message.content || "{}");
    return response.matches || [];
  } catch (error) {
    console.error("Error generating director matches:", error);
    return [];
  }
}

export async function generatePhotographerMatches(
  projectBrief: ProjectBriefMatchingData,
  photographerProfiles: PhotographerProfileMatchingData[],
  topN: number = 5
) {
  const prompt = `
    Project Brief:
    ${JSON.stringify(projectBrief, null, 2)}
    
    Photographer Profiles:
    ${JSON.stringify(photographerProfiles, null, 2)}
    
    Task: Analyze each photographer against the project requirements. Return the top ${topN} matches.
    
    Focus on:
    1. Visual aesthetic alignment (shooting style, influences, portfolio)
    2. Technical capability match (equipment, studio, post-production)
    3. Specialty relevance to project needs
    4. Location and travel compatibility
    5. Experience with similar clients/industries
    6. Budget alignment
    
    For each match, provide:
    - creativeId: photographer's ID
    - matchScore: 0-100
    - matchReasons: array of specific reasons
    - matchStrengths: array of key strengths
    - matchWeaknesses: array of potential concerns
    - recommendations: array of suggestions
    - equipmentMatch: object with equipment compatibility details
    - portfolioRelevance: array of relevant past work
    - matchAreas: object with scores for creative, technical, practical, personal, aesthetic, portfolio
    
    Return as JSON array.
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: ENHANCED_SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000,
    });

    const response = JSON.parse(completion.choices[0].message.content || "{}");
    return response.matches || [];
  } catch (error) {
    console.error("Error generating photographer matches:", error);
    return [];
  }
}

export async function generateEditorMatches(
  projectBrief: ProjectBriefMatchingData,
  editorProfiles: EditorProfileMatchingData[],
  topN: number = 5
) {
  const prompt = `
    Project Brief:
    ${JSON.stringify(projectBrief, null, 2)}
    
    Editor Profiles:
    ${JSON.stringify(editorProfiles, null, 2)}
    
    Task: Analyze each editor against the project requirements. Return the top ${topN} matches.
    
    Focus on:
    1. Editing style and narrative approach
    2. Software proficiency for project needs
    3. Experience with similar content types
    4. Remote collaboration capabilities
    5. Turnaround time expectations
    6. Technical delivery requirements
    
    For each match, provide:
    - creativeId: editor's ID
    - matchScore: 0-100
    - matchReasons: array of specific reasons
    - matchStrengths: array of key strengths
    - matchWeaknesses: array of potential concerns
    - recommendations: array of suggestions
    - workflowCompatibility: object with workflow fit details
    - turnaroundEstimate: object with timeline estimates
    - matchAreas: object with scores for creative, technical, practical, personal, workflow, software
    
    Return as JSON array.
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: ENHANCED_SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000,
    });

    const response = JSON.parse(completion.choices[0].message.content || "{}");
    return response.matches || [];
  } catch (error) {
    console.error("Error generating editor matches:", error);
    return [];
  }
}

export async function generateCreatorMatches(
  projectBrief: ProjectBriefMatchingData,
  creatorProfiles: CreatorProfileMatchingData[],
  topN: number = 5
) {
  const prompt = `
    Project Brief:
    ${JSON.stringify(projectBrief, null, 2)}
    
    Creator Profiles:
    ${JSON.stringify(creatorProfiles, null, 2)}
    
    Task: Analyze each creator against the project requirements. Return the top ${topN} matches.
    
    Focus on:
    1. Audience demographics alignment
    2. Content style and brand fit
    3. Platform relevance and reach
    4. Engagement rates and performance metrics
    5. Previous brand collaboration success
    6. Content production capabilities
    
    For each match, provide:
    - creativeId: creator's ID
    - matchScore: 0-100
    - matchReasons: array of specific reasons
    - matchStrengths: array of key strengths
    - matchWeaknesses: array of potential concerns
    - recommendations: array of suggestions
    - predictedReach: estimated audience reach
    - platformMetrics: object with platform-specific insights
    - audienceInsights: object with audience analysis
    - matchAreas: object with scores for audience, creative, brandSafety, performance, practical, availability
    
    Return as JSON array.
  `;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        { role: "system", content: ENHANCED_SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000,
    });

    const response = JSON.parse(completion.choices[0].message.content || "{}");
    return response.matches || [];
  } catch (error) {
    console.error("Error generating creator matches:", error);
    return [];
  }
}

// Export for backward compatibility
export const generateMultiRoleMatches = generateEnhancedMultiRoleMatches;