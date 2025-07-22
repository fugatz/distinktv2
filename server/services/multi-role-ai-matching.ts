import OpenAI from "openai";

// Configuration constants
const AI_CONFIG = {
  DEFAULT_MODEL: process.env.OPENAI_MODEL || "gpt-4.1",
  FALLBACK_MODEL: "gpt-4o",
  MAX_RETRIES: 3,
  BASE_DELAY: 1000,
  MAX_PROFILES_PER_REQUEST: 15,
  DEFAULT_TEMPERATURE: 0.5,
  TIMEOUT_MS: 30000,
  USE_STRUCTURED_OUTPUTS: true, // Enable GPT-4.1 structured JSON
  TOKEN_LIMITS: {
    "gpt-4.1": 200000,
    "gpt-4o": 128000,
    "gpt-4o-mini": 128000,
    "gpt-3.5-turbo": 16384,
    "gpt-4": 8192
  },
  ESTIMATED_TOKENS_PER_PROFILE: 300,
  ESTIMATED_TOKENS_PER_BRIEF: 500
} as const;

// JSON Schema for structured talent matching responses
const TALENT_MATCH_SCHEMA = {
  type: "object",
  properties: {
    matches: {
      type: "array",
      items: {
        type: "object",
        properties: {
          creativeId: { type: "integer" },
          role: { type: "string", enum: ["director", "photographer", "editor", "creator"] },
          matchScore: { type: "integer", minimum: 0, maximum: 100 },
          matchReasons: {
            type: "array",
            items: { type: "string" },
            minItems: 1
          },
          matchAreas: {
            type: "object",
            properties: {
              creative: { type: "integer", minimum: 0, maximum: 100 },
              technical: { type: "integer", minimum: 0, maximum: 100 },
              practical: { type: "integer", minimum: 0, maximum: 100 },
              personal: { type: "integer", minimum: 0, maximum: 100 }
            },
            required: ["creative", "technical", "practical", "personal"],
            additionalProperties: false
          },
          matchStrengths: {
            type: "array",
            items: { type: "string" },
            minItems: 1
          },
          matchWeaknesses: {
            type: "array",
            items: { type: "string" }
          },
          recommendationNotes: { type: "string" }
        },
        required: [
          "creativeId", "role", "matchScore", "matchReasons", 
          "matchAreas", "matchStrengths", "matchWeaknesses", "recommendationNotes"
        ],
        additionalProperties: false
      }
    },
    analysisMetadata: {
      type: "object",
      properties: {
        totalProfilesAnalyzed: { type: "integer" },
        averageMatchScore: { type: "number" },
        analysisConfidence: { type: "string", enum: ["high", "medium", "low"] },
        keyFactors: {
          type: "array",
          items: { type: "string" }
        }
      },
      required: ["totalProfilesAnalyzed", "averageMatchScore", "analysisConfidence", "keyFactors"],
      additionalProperties: false
    }
  },
  required: ["matches", "analysisMetadata"],
  additionalProperties: false
} as const;

// Custom error types for better error handling
export class OpenAIError extends Error {
  constructor(message: string, public code?: string, public status?: number) {
    super(message);
    this.name = 'OpenAIError';
  }
}

export class AuthenticationError extends OpenAIError {
  constructor(message: string) {
    super(message, 'AUTHENTICATION_ERROR', 401);
  }
}

export class RateLimitError extends OpenAIError {
  constructor(message: string) {
    super(message, 'RATE_LIMIT_ERROR', 429);
  }
}

export class ValidationError extends OpenAIError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

// Initialize OpenAI client with proper fallback
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Enhanced retry utility with specific error handling
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = AI_CONFIG.MAX_RETRIES,
  baseDelay: number = AI_CONFIG.BASE_DELAY
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Add timeout to prevent hanging requests
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), AI_CONFIG.TIMEOUT_MS);
      });
      
      return await Promise.race([fn(), timeoutPromise]);
    } catch (error) {
      lastError = error as Error;
      
      // Handle specific error types
      if (error instanceof Error) {
        if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
          throw new AuthenticationError(error.message);
        } else if (error.message.includes('429')) {
          throw new RateLimitError(error.message);
        } else if (error.message.includes('400')) {
          throw new ValidationError(error.message);
        }
      }
      
      // Don't retry on certain errors
      if (error instanceof AuthenticationError || error instanceof ValidationError) {
        throw error;
      }
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      console.log(`Retrying after ${Math.round(delay)}ms (attempt ${attempt + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError || new Error("Max retries exceeded");
}

// Type definitions remain the same but add the missing DirectorMatchResult
export type DirectorMatchResult = CreativeMatchResult;

// Define role-specific data structures (keeping existing interfaces)
export interface DirectorProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  creativeStyle?: {
    visualStyles: string[];
    influencingDirectors: string[];
    influenceAspects: string[];
    storytellingApproach: string;
    visualInfluences: string;
  };
  projectPreferences?: {
    projectTypeRankings: Record<string, number>;
    projectTypesAvoid: string[];
    budgetRangeMin: number;
    budgetRangeMax: number;
    preferredIndustries: string[];
    internationalPreference: string;
  };
  workingStyle?: {
    directingStyle: string;
    talentApproach: string;
    clientCollaboration: string;
  };
  careerFocus?: {
    developmentAreas: string[];
    projectScalePreference: string;
    careerGoals: string;
  };
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    availableRegions: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    travelDayRateMultiplier: number;
    passports: string[];
    workRestrictions: string;
  };
  portfolioProjects?: {
    title: string;
    description: string;
    url: string;
    tags: string[];
  }[];
  openEndedResponses?: {
    uniqueApproach: string;
    proudestWork: string;
    challengingProject: string;
    dreamProject: string;
  };
  locationPreferences?: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
}

export interface PhotographerProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  specialty?: string[];
  shootingStyle?: string;
  equipmentList?: Record<string, any>;
  studioAccess?: boolean;
  studioLocation?: string;
  publicationCredits?: string[];
  postProductionCapable?: boolean;
  territories?: string[];
  dayRate?: number;
  passports?: string[];
  workRestrictions?: string;
  portfolioUrls?: string[];
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  locationPreferences?: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
}

export interface EditorProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  softwareProficiency?: Record<string, string>;
  editingStyle?: string;
  specialties?: string[];
  colorGradingCapable?: boolean;
  motionGraphicsCapable?: boolean;
  soundDesignCapable?: boolean;
  hardwareSetup?: string;
  remoteCapable?: boolean;
  territories?: string[];
  dayRate?: number;
  passports?: string[];
  workRestrictions?: string;
  portfolioUrls?: string[];
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  locationPreferences?: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
}

export interface CreatorProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  contentNiches?: string[];
  platforms?: string[];
  contentTypes?: string[];
  experienceLevel?: string;
  totalFollowers?: number;
  avgEngagementRate?: number;
  campaignTypes?: string[];
  brandCollaborations?: string;
  contentProductionLevel?: string;
  languages?: string[];
  contentPackageRates?: Record<string, any>;
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
  locationPreferences?: {
    locationStrategy: string;
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance: number;
    remoteWorkAvailable: boolean;
    locationNotes: string;
  };
}

export interface ProjectBriefMatchingData {
  id: number;
  title: string;
  description: string;
  budget: {
    min: number;
    max: number;
  };
  timeline: {
    start: string;
    end: string;
  };
  location: string;
  industry: string;
  requiredExperience: string;
  visualStyle: string[];
  requiredSkills: string[];
  preferredApproach: string;
  clientPreferences: string;
  additionalDetails: string;
  roleRequirements?: {
    directors?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
    photographers?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
    editors?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
    creators?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
  };
  locationDetails?: {
    country: string;
    city: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
    allowRemote: boolean;
    localTalentPreferred: boolean;
  };
}

export interface CreativeMatchResult {
  creativeId: number;
  role: 'director' | 'photographer' | 'editor' | 'creator';
  matchScore: number; // 0-100
  matchReasons: string[];
  matchAreas: {
    creative: number; // 0-100
    technical: number; // 0-100
    practical: number; // 0-100
    personal: number; // 0-100
  };
  matchStrengths: string[];
  matchWeaknesses: string[];
  recommendationNotes: string;
  creativeProfile?: {
    identity: string;
    creativeStyle: string;
    workingApproach: string;
    psychologicalTraits: string;
    marketPositioning: string;
    projectFitSpecifics: string;
    potentialChallenges: string;
  };
}

// Validation function for match results
function validateMatchResult(result: any): result is CreativeMatchResult {
  if (!result || typeof result !== 'object') return false;
  
  const hasRequiredFields = 
    typeof result.matchScore === 'number' &&
    Array.isArray(result.matchReasons) &&
    result.matchAreas &&
    typeof result.matchAreas.creative === 'number' &&
    typeof result.matchAreas.technical === 'number' &&
    typeof result.matchAreas.practical === 'number' &&
    typeof result.matchAreas.personal === 'number' &&
    Array.isArray(result.matchStrengths) &&
    Array.isArray(result.matchWeaknesses) &&
    ['director', 'photographer', 'editor', 'creator'].includes(result.role);
  
  if (!hasRequiredFields) return false;
  
  // Validate score ranges
  const scores = [
    result.matchScore,
    result.matchAreas.creative,
    result.matchAreas.technical,
    result.matchAreas.practical,
    result.matchAreas.personal
  ];
  
  return scores.every(score => score >= 0 && score <= 100);
}

// Token estimation utility
function estimateTokenCount(
  projectBrief: ProjectBriefMatchingData,
  profileCount: number
): number {
  const briefTokens = AI_CONFIG.ESTIMATED_TOKENS_PER_BRIEF;
  const profileTokens = AI_CONFIG.ESTIMATED_TOKENS_PER_PROFILE * profileCount;
  const systemPromptTokens = 1000; // Rough estimate
  const responseTokens = 500 * Math.min(profileCount, 10); // Response tokens
  
  return briefTokens + profileTokens + systemPromptTokens + responseTokens;
}

// Calculate optimal profile count based on token limits
function calculateOptimalProfileCount(
  projectBrief: ProjectBriefMatchingData,
  totalProfiles: number,
  topN: number,
  model: string = AI_CONFIG.DEFAULT_MODEL
): number {
  const tokenLimit = AI_CONFIG.TOKEN_LIMITS[model as keyof typeof AI_CONFIG.TOKEN_LIMITS] || 8192;
  const safetyMargin = 0.8; // Use only 80% of token limit for safety
  const availableTokens = tokenLimit * safetyMargin;
  
  // Start with the requested amount or available profiles
  let profileCount = Math.min(totalProfiles, AI_CONFIG.MAX_PROFILES_PER_REQUEST);
  
  // Reduce profile count if it exceeds token limits
  while (profileCount > topN) {
    const estimatedTokens = estimateTokenCount(projectBrief, profileCount);
    if (estimatedTokens <= availableTokens) break;
    profileCount--;
  }
  
  return Math.max(profileCount, topN); // Always include at least topN profiles
}

// Generic matching function to reduce code duplication
async function generateCreativeMatches<T extends { id: number; name: string }>(
  role: 'director' | 'photographer' | 'editor' | 'creator',
  projectBrief: ProjectBriefMatchingData,
  profiles: T[],
  topN: number = 5,
  promptCreator: (topN: number) => string
): Promise<CreativeMatchResult[]> {
  const startTime = Date.now();
  
  try {
    if (!openai) {
      throw new AuthenticationError("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting ${role} AI matching for project "${projectBrief.title}" with ${profiles.length} ${role}s (requesting top ${topN})`);

    const model = AI_CONFIG.DEFAULT_MODEL;
    const optimalProfileCount = calculateOptimalProfileCount(projectBrief, profiles.length, topN, model);
    const limitedProfiles = profiles.slice(0, optimalProfileCount);
    
    console.log(`Using ${limitedProfiles.length} ${role} profiles (optimal for token limit)`);

    const systemPrompt = promptCreator(topN);
    const briefDescription = createProjectBriefDescription(projectBrief);
    
    // Create structured input for GPT-4.1
    const structuredInput = {
      projectBrief: {
        title: projectBrief.title,
        description: projectBrief.description,
        budget: projectBrief.budget,
        timeline: projectBrief.timeline,
        location: projectBrief.location,
        industry: projectBrief.industry,
        requiredExperience: projectBrief.requiredExperience,
        visualStyle: projectBrief.visualStyle,
        requiredSkills: projectBrief.requiredSkills,
        roleRequirements: projectBrief.roleRequirements?.[`${role}s` as keyof typeof projectBrief.roleRequirements]
      },
      talentProfiles: limitedProfiles,
      matchingCriteria: {
        targetRole: role,
        requestedMatches: topN,
        scoringWeights: {
          creative: 40,
          technical: 30,
          practical: 20,
          personal: 10
        }
      }
    };

    const userMessage = `Analyze the following structured project brief and ${role} profiles to find the best talent matches.

PROJECT & TALENT DATA (JSON):
${JSON.stringify(structuredInput, null, 2)}

Provide a comprehensive matching analysis with detailed scoring for each of the top ${topN} ${role}s. Focus on compatibility across creative vision, technical capabilities, practical considerations (location, budget, timeline), and personal working style alignment.`;

    let response;
    try {
      // Use structured outputs for GPT-4.1 with JSON schema
      const requestConfig: any = {
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        temperature: AI_CONFIG.DEFAULT_TEMPERATURE,
      };

      // Enable structured outputs if using GPT-4.1 or compatible model
      if (AI_CONFIG.USE_STRUCTURED_OUTPUTS && (model.includes("gpt-4.1") || model.includes("gpt-4o"))) {
        requestConfig.response_format = {
          type: "json_schema",
          json_schema: {
            name: `${role}_matching_analysis`,
            strict: true,
            schema: TALENT_MATCH_SCHEMA
          }
        };
        console.log(`Using structured JSON schema for ${role} matching with ${model}`);
      } else {
        // Fallback to basic JSON object mode
        requestConfig.response_format = { type: "json_object" };
        console.log(`Using basic JSON mode for ${role} matching with ${model}`);
      }

      response = await retryWithBackoff(() => 
        openai!.chat.completions.create(requestConfig)
      );
    } catch (error) {
      // Try fallback model if main model fails
      if (error instanceof RateLimitError && model !== AI_CONFIG.FALLBACK_MODEL) {
        console.log(`Falling back to ${AI_CONFIG.FALLBACK_MODEL} due to rate limit`);
        response = await openai!.chat.completions.create({
          model: AI_CONFIG.FALLBACK_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage }
          ],
          response_format: { type: "json_object" },
          temperature: AI_CONFIG.DEFAULT_TEMPERATURE,
        });
      } else {
        throw error;
      }
    }

    const content = response.choices[0].message.content;
    if (!content) {
      throw new ValidationError("No content returned from OpenAI");
    }

    try {
      const result = JSON.parse(content);
      const matches = result.matches || [];
      const metadata = result.analysisMetadata || {};
      
      if (!Array.isArray(matches)) {
        console.warn(`No valid ${role} matches found in AI response`);
        return [];
      }
      
      // Log structured analysis metadata
      if (metadata.totalProfilesAnalyzed) {
        console.log(`${role} analysis metadata:`, {
          profilesAnalyzed: metadata.totalProfilesAnalyzed,
          averageScore: metadata.averageMatchScore,
          confidence: metadata.analysisConfidence,
          keyFactors: metadata.keyFactors?.slice(0, 3) // Log first 3 factors
        });
      }
      
      // Enhanced validation with structured schema compliance
      const validatedMatches = matches
        .map(match => ({
          ...match,
          role,
          creativeId: match.creativeId || match.directorId || match.photographerId || match.editorId
        }))
        .filter((match, index) => {
          const isValid = validateMatchResult(match);
          if (!isValid) {
            console.warn(`${role} match ${index + 1} failed validation:`, {
              id: match.creativeId,
              hasScore: typeof match.matchScore === 'number',
              hasAreas: match.matchAreas && typeof match.matchAreas === 'object',
              hasReasons: Array.isArray(match.matchReasons)
            });
          }
          return isValid;
        })
        .slice(0, topN);
      
      const duration = Date.now() - startTime;
      console.log(`${role} AI matching completed in ${duration}ms - found ${validatedMatches.length} valid matches from ${matches.length} total`);
      
      return validatedMatches;
    } catch (parseError) {
      console.error(`Failed to parse ${role} match response:`, parseError);
      console.log('Raw response:', content);
      throw new ValidationError(`Invalid JSON response from OpenAI for ${role} matching`);
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`${role} AI matching failed after ${duration}ms:`, error);
    
    // Re-throw specific errors
    if (error instanceof OpenAIError) {
      throw error;
    }
    
    // Wrap other errors
    throw new OpenAIError(
      `Failed to generate ${role} matches: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

// Helper function to create project brief description
function createProjectBriefDescription(projectBrief: ProjectBriefMatchingData): string {
  return `
    PROJECT BRIEF:
    Title: ${projectBrief.title}
    Description: ${projectBrief.description}
    Budget: $${projectBrief.budget.min.toLocaleString()} - $${projectBrief.budget.max.toLocaleString()}
    Timeline: ${projectBrief.timeline.start} to ${projectBrief.timeline.end}
    Location: ${projectBrief.location}
    Industry: ${projectBrief.industry}
    Required Experience: ${projectBrief.requiredExperience}
    Visual Style: ${projectBrief.visualStyle.join(', ')}
    Required Skills: ${projectBrief.requiredSkills.join(', ')}
    Preferred Approach: ${projectBrief.preferredApproach}
    Client Preferences: ${projectBrief.clientPreferences}
    Additional Details: ${projectBrief.additionalDetails}
  `;
}

// Create director-specific system prompt
function createDirectorSystemPrompt(topN: number): string {
  return `You are an expert creative director talent matching specialist. Your task is to analyze commercial directors and match them to projects based on comprehensive compatibility assessment.

Evaluate directors across these dimensions:
1. CREATIVE ALIGNMENT (40%): Visual style match, storytelling approach, creative influence compatibility
2. TECHNICAL CAPABILITIES (30%): Required skills, industry experience, production scale comfort
3. PRACTICAL CONSIDERATIONS (20%): Budget alignment, location/travel logistics, timeline feasibility
4. PERSONAL FIT (10%): Working style compatibility, client collaboration approach, communication style

For each director, provide:
- matchScore: Overall compatibility (0-100)
- matchAreas: Breakdown scores for creative, technical, practical, personal
- matchReasons: Key factors driving the match
- matchStrengths: Specific advantages this director brings
- matchWeaknesses: Potential concerns or gaps
- creativeProfile: Detailed creative identity analysis

Return JSON format:
{
  "matches": [
    {
      "creativeId": number,
      "role": "director",
      "matchScore": number,
      "matchReasons": ["reason1", "reason2"],
      "matchAreas": {
        "creative": number,
        "technical": number, 
        "practical": number,
        "personal": number
      },
      "matchStrengths": ["strength1", "strength2"],
      "matchWeaknesses": ["weakness1", "weakness2"],
      "creativeProfile": {
        "identity": "string",
        "creativeStyle": "string",
        "workingApproach": "string",
        "psychologicalTraits": "string",
        "marketPositioning": "string",
        "projectFitSpecifics": "string",
        "potentialChallenges": "string"
      }
    }
  ]
}

Return exactly the top ${topN} best matches, ranked by overall compatibility.`;
}

// Create photographer-specific system prompt
function createPhotographerSystemPrompt(topN: number): string {
  return `You are an expert photography talent matching specialist. Your task is to analyze commercial photographers and match them to projects based on comprehensive compatibility assessment.

Evaluate photographers across these dimensions:
1. CREATIVE ALIGNMENT (40%): Shooting style match, visual aesthetic compatibility, portfolio relevance
2. TECHNICAL CAPABILITIES (30%): Equipment proficiency, specialty alignment, post-production skills
3. PRACTICAL CONSIDERATIONS (20%): Budget alignment, location/travel logistics, studio access
4. PERSONAL FIT (10%): Working style compatibility, collaboration approach, professionalism

For each photographer, provide:
- matchScore: Overall compatibility (0-100)
- matchAreas: Breakdown scores for creative, technical, practical, personal
- matchReasons: Key factors driving the match
- matchStrengths: Specific advantages this photographer brings
- matchWeaknesses: Potential concerns or gaps
- creativeProfile: Detailed creative identity analysis

Return JSON format:
{
  "matches": [
    {
      "creativeId": number,
      "role": "photographer", 
      "matchScore": number,
      "matchReasons": ["reason1", "reason2"],
      "matchAreas": {
        "creative": number,
        "technical": number,
        "practical": number,
        "personal": number
      },
      "matchStrengths": ["strength1", "strength2"],
      "matchWeaknesses": ["weakness1", "weakness2"],
      "creativeProfile": {
        "identity": "string",
        "creativeStyle": "string",
        "workingApproach": "string",
        "psychologicalTraits": "string", 
        "marketPositioning": "string",
        "projectFitSpecifics": "string",
        "potentialChallenges": "string"
      }
    }
  ]
}

Return exactly the top ${topN} best matches, ranked by overall compatibility.`;
}

// Create editor-specific system prompt
function createEditorSystemPrompt(topN: number): string {
  return `You are an expert video editing talent matching specialist. Your task is to analyze video editors and match them to projects based on comprehensive compatibility assessment.

Evaluate editors across these dimensions:
1. CREATIVE ALIGNMENT (40%): Editing style match, aesthetic sensibility, storytelling ability
2. TECHNICAL CAPABILITIES (30%): Software proficiency, specialty skills, hardware capabilities
3. PRACTICAL CONSIDERATIONS (20%): Budget alignment, remote work capability, timeline management
4. PERSONAL FIT (10%): Working style compatibility, communication skills, reliability

For each editor, provide:
- matchScore: Overall compatibility (0-100)
- matchAreas: Breakdown scores for creative, technical, practical, personal
- matchReasons: Key factors driving the match
- matchStrengths: Specific advantages this editor brings
- matchWeaknesses: Potential concerns or gaps
- creativeProfile: Detailed creative identity analysis

Return JSON format:
{
  "matches": [
    {
      "creativeId": number,
      "role": "editor",
      "matchScore": number,
      "matchReasons": ["reason1", "reason2"],
      "matchAreas": {
        "creative": number,
        "technical": number,
        "practical": number,
        "personal": number
      },
      "matchStrengths": ["strength1", "strength2"],
      "matchWeaknesses": ["weakness1", "weakness2"],
      "creativeProfile": {
        "identity": "string",
        "creativeStyle": "string",
        "workingApproach": "string",
        "psychologicalTraits": "string",
        "marketPositioning": "string",
        "projectFitSpecifics": "string",
        "potentialChallenges": "string"
      }
    }
  ]
}

Return exactly the top ${topN} best matches, ranked by overall compatibility.`;
}

// Create creator-specific system prompt
function createCreatorSystemPrompt(topN: number): string {
  return `You are an expert content creator talent matching specialist. Your task is to analyze content creators and match them to brand campaigns based on comprehensive compatibility assessment.

Evaluate creators across these dimensions:
1. CREATIVE ALIGNMENT (40%): Content style match, brand fit, audience alignment, storytelling approach
2. TECHNICAL CAPABILITIES (30%): Content creation skills, platform expertise, production quality, analytics understanding
3. PRACTICAL CONSIDERATIONS (20%): Follower count/engagement rates, budget compatibility, timeline feasibility, campaign experience
4. PERSONAL FIT (10%): Brand safety, values alignment, communication style, professional approach

For each creator, provide:
- matchScore: Overall compatibility (0-100)
- matchAreas: Breakdown scores for creative, technical, practical, personal
- matchReasons: Key factors driving the match
- matchStrengths: Specific advantages this creator brings
- matchWeaknesses: Potential concerns or gaps
- creativeProfile: Detailed creative identity analysis

Return JSON format:
{
  "matches": [
    {
      "creativeId": number,
      "role": "creator",
      "matchScore": number,
      "matchReasons": ["reason1", "reason2"],
      "matchAreas": {
        "creative": number,
        "technical": number,
        "practical": number,
        "personal": number
      },
      "matchStrengths": ["strength1", "strength2"],
      "matchWeaknesses": ["weakness1", "weakness2"],
      "creativeProfile": {
        "identity": "string",
        "creativeStyle": "string",
        "workingApproach": "string",
        "psychologicalTraits": "string",
        "marketPositioning": "string",
        "projectFitSpecifics": "string",
        "potentialChallenges": "string"
      }
    }
  ]
}

Return exactly the top ${topN} best matches, ranked by overall compatibility.`;
}

// Public API functions
export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directors: DirectorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  return generateCreativeMatches(
    'director',
    projectBrief,
    directors,
    topN,
    createDirectorSystemPrompt
  );
}

export async function generatePhotographerMatches(
  projectBrief: ProjectBriefMatchingData,
  photographers: PhotographerProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  return generateCreativeMatches(
    'photographer',
    projectBrief,
    photographers,
    topN,
    createPhotographerSystemPrompt
  );
}

export async function generateEditorMatches(
  projectBrief: ProjectBriefMatchingData,
  editors: EditorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  return generateCreativeMatches(
    'editor',
    projectBrief,
    editors,
    topN,
    createEditorSystemPrompt
  );
}

// Creator matching function
export async function generateCreatorMatches(
  projectBrief: ProjectBriefMatchingData,
  creators: CreatorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  return generateCreativeMatches(
    'creator',
    projectBrief,
    creators,
    topN,
    createCreatorSystemPrompt
  );
}

// Multi-role matching function
export async function generateMultiRoleMatches(
  projectBrief: ProjectBriefMatchingData,
  talent: {
    directors?: DirectorProfileMatchingData[];
    photographers?: PhotographerProfileMatchingData[];
    editors?: EditorProfileMatchingData[];
    creators?: CreatorProfileMatchingData[];
  },
  options: {
    directorsCount?: number;
    photographersCount?: number;
    editorsCount?: number;
    creatorsCount?: number;
  } = {}
): Promise<{
  directors: CreativeMatchResult[];
  photographers: CreativeMatchResult[];
  editors: CreativeMatchResult[];
  creators: CreativeMatchResult[];
}> {
  const {
    directorsCount = 5,
    photographersCount = 5,
    editorsCount = 5,
    creatorsCount = 5
  } = options;

  console.log('Starting multi-role AI matching...');
  
  // Execute all matching operations in parallel for efficiency
  const [directors, photographers, editors, creators] = await Promise.allSettled([
    talent.directors ? generateDirectorMatches(projectBrief, talent.directors, directorsCount) : Promise.resolve([]),
    talent.photographers ? generatePhotographerMatches(projectBrief, talent.photographers, photographersCount) : Promise.resolve([]),
    talent.editors ? generateEditorMatches(projectBrief, talent.editors, editorsCount) : Promise.resolve([]),
    talent.creators ? generateCreatorMatches(projectBrief, talent.creators, creatorsCount) : Promise.resolve([])
  ]);

  const results = {
    directors: directors.status === 'fulfilled' ? directors.value : [],
    photographers: photographers.status === 'fulfilled' ? photographers.value : [],
    editors: editors.status === 'fulfilled' ? editors.value : [],
    creators: creators.status === 'fulfilled' ? creators.value : []
  };

  // Log any failures
  if (directors.status === 'rejected') {
    console.error('Director matching failed:', directors.reason);
  }
  if (photographers.status === 'rejected') {
    console.error('Photographer matching failed:', photographers.reason);
  }
  if (editors.status === 'rejected') {
    console.error('Editor matching failed:', editors.reason);
  }
  if (creators.status === 'rejected') {
    console.error('Creator matching failed:', creators.reason);
  }

  console.log(`Multi-role matching completed - Directors: ${results.directors.length}, Photographers: ${results.photographers.length}, Editors: ${results.editors.length}, Creators: ${results.creators.length}`);
  
  return results;
}

// Generate detailed explanation for a specific match
export async function generateMatchExplanation(
  projectBrief: ProjectBriefMatchingData,
  creativeProfile: DirectorProfileMatchingData | PhotographerProfileMatchingData | EditorProfileMatchingData,
  matchResult: CreativeMatchResult
): Promise<string> {
  try {
    if (!openai) {
      throw new AuthenticationError("OpenAI API key not configured");
    }

    const role = matchResult.role;
    const briefDescription = createProjectBriefDescription(projectBrief);
    
    const systemPrompt = `You are a creative talent matching expert. Generate a detailed, personalized explanation of why a specific ${role} matches a project. Focus on:

1. Creative compatibility and style alignment
2. Technical capabilities and experience relevance  
3. Practical considerations (budget, logistics, timeline)
4. Working style and collaboration fit
5. Potential challenges and how to address them
6. Unique value this creative brings to the project

Write in a professional but engaging tone, as if briefing a client on why this ${role} is recommended. Be specific and reference actual profile details.`;

    const userMessage = `
      ${briefDescription}
      
      ${role.toUpperCase()} PROFILE:
      ${JSON.stringify(creativeProfile, null, 2)}
      
      MATCH ANALYSIS:
      Overall Score: ${matchResult.matchScore}%
      Creative: ${matchResult.matchAreas.creative}%
      Technical: ${matchResult.matchAreas.technical}%
      Practical: ${matchResult.matchAreas.practical}%
      Personal: ${matchResult.matchAreas.personal}%
      
      Strengths: ${matchResult.matchStrengths.join(', ')}
      Considerations: ${matchResult.matchWeaknesses.join(', ')}
      
      Please provide a detailed explanation of this match recommendation.
    `;

    const response = await retryWithBackoff(() =>
      openai!.chat.completions.create({
        model: AI_CONFIG.DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      })
    );

    return response.choices[0].message.content || "Unable to generate detailed explanation.";
  } catch (error) {
    console.error("Error generating match explanation:", error);
    
    // Fallback explanation
    return `**Match Analysis for ${creativeProfile.name}**\n\n` +
           `**Overall Compatibility:** ${matchResult.matchScore}%\n\n` +
           `**Key Strengths:**\n${matchResult.matchStrengths.map(s => `- ${s}`).join('\n')}\n\n` +
           `**Considerations:**\n${matchResult.matchWeaknesses.map(w => `- ${w}`).join('\n')}\n\n` +
           `**Summary:** ${matchResult.matchReasons.join('. ')}`;
  }
}

// Error types are already exported above - no need to re-export