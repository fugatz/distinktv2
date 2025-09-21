import OpenAI from "openai";

// Configuration
const AI_CONFIG = {
  DEFAULT_MODEL: process.env.OPENAI_MODEL || "gpt-5", // GPT-5 is now available and configured
  FALLBACK_MODEL: "gpt-5-mini", // Use GPT-5 mini for fallback instead of GPT-4o-mini
  MAX_RETRIES: 3,
  BASE_DELAY: 1000,
  TIMEOUT_MS: 45000, // Increased from 30s to 45s based on real OpenAI response times
  MAX_DIRECTORS_PER_REQUEST: 5, // Reduced from 15 to 5 for optimal performance
  TEMPERATURE: 1, // GPT-5 only supports default temperature of 1
} as const;

// Custom error types
export class OpenAIError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "OpenAIError";
  }
}

// Retry utility function with exponential backoff and timeout
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = AI_CONFIG.MAX_RETRIES,
  baseDelay: number = AI_CONFIG.BASE_DELAY,
): Promise<T> {
  // Note: Loop runs from 0 to maxRetries (inclusive), so total attempts = maxRetries + 1
  // This is intentional: 1 initial attempt + maxRetries retry attempts
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(
          () => reject(new Error("Request timeout")),
          AI_CONFIG.TIMEOUT_MS,
        );
      });

      return await Promise.race([fn(), timeoutPromise]);
    } catch (error) {
      const lastError = error as Error;

      // Don't retry on authentication errors or invalid requests
      if (
        error instanceof Error &&
        (error.message.includes("401") ||
          error.message.includes("invalid_api_key") ||
          error.message.includes("400"))
      ) {
        throw error;
      }

      if (attempt === maxRetries) {
        throw lastError;
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      console.log(
        `Retrying OpenAI request (attempt ${attempt + 1}/${maxRetries}) after ${Math.round(delay)}ms`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error("Max retries exceeded");
}

// Initialize OpenAI client with proper fallback
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

if (!openai) {
  console.warn(
    "⚠️  OPENAI_API_KEY is not set, AI-powered features will not work",
  );
}

// Define types for matching data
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
  openEndedResponses?: {
    uniqueApproach: string;
    proudestWork: string;
    challengingProject: string;
    dreamProject: string;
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
  // New location preference fields
  locationPreferences?: {
    locationStrategy: "anywhere" | "inclusive" | "exclusive" | "home_base_only";
    preferredCountries: string[];
    excludedCountries: string[];
    homeBaseCity: string;
    homeBaseCountry: string;
    homeLat?: number;
    homeLng?: number;
    maxTravelDistance?: number;
    remoteWorkAvailable: boolean;
    locationNotes?: string;
  };
  portfolioProjects?: {
    title: string;
    description: string;
    url: string;
    tags: string[];
  }[];

  // 🧠 Enriched metadata fields
  personalityTraits?: string[]; // e.g., ['Openness', 'Agreeableness']
  creativeArchetype?: string; // e.g., 'The Visionary', 'The Empath'
  collaborationNotes?: string; // Derived from open-ended or structured fields
  preferredFeedbackStyle?: string; // e.g., 'Immediate', 'Scheduled'
  preferredCommunicationCadence?: string; // e.g., 'Daily check-ins', 'As needed'
  dreamClientDescriptors?: string[]; // e.g., ['bold', 'emotion-driven', 'tech-forward']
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
  locationDetails?: {
    country: string;
    city?: string;
    lat?: number;
    lng?: number;
    allowsRemote?: boolean;
  };
  industry: string;
  requiredExperience: string;
  visualStyle: string[];
  requiredSkills: string[];
  preferredApproach: string;
  clientPreferences: string;
  additionalDetails: string;
}

export interface DirectorMatchResult {
  directorId: number;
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
  recommendationNotes?: string;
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

// Validation helper
function validateMatchResult(match: any): match is DirectorMatchResult {
  return (
    match &&
    typeof match.directorId === "number" &&
    typeof match.matchScore === "number" &&
    match.matchScore >= 0 &&
    match.matchScore <= 100 &&
    Array.isArray(match.matchReasons) &&
    match.matchAreas &&
    typeof match.matchAreas.creative === "number" &&
    typeof match.matchAreas.technical === "number" &&
    typeof match.matchAreas.practical === "number" &&
    typeof match.matchAreas.personal === "number"
  );
}

// Format helpers
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Generate match scores for directors based on a project brief
 */
export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  topN: number = 5,
): Promise<DirectorMatchResult[]> {
  const startTime = Date.now();

  try {
    // Check if OpenAI client is available
    if (!openai) {
      throw new OpenAIError(
        "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.",
        "NO_API_KEY",
      );
    }

    console.log(
      `🚀 Starting AI matching for project "${projectBrief.title}" with ${directorProfiles.length} directors (requesting top ${topN})`,
    );

    // Use configuration-based limiting to prevent timeouts
    const maxDirectors = Math.min(AI_CONFIG.MAX_DIRECTORS_PER_REQUEST, directorProfiles.length);
    const limitedDirectors = directorProfiles.slice(0, maxDirectors);

    console.log(`🎛️  AI_CONFIG limits: MAX_DIRECTORS=${AI_CONFIG.MAX_DIRECTORS_PER_REQUEST}, TIMEOUT=${AI_CONFIG.TIMEOUT_MS}ms`);
    console.log(`📊 Actual directors being sent: ${limitedDirectors.length} (original: ${directorProfiles.length})`);

    if (limitedDirectors.length < directorProfiles.length) {
      console.log(
        `⚡ Limited to ${limitedDirectors.length} directors for optimal performance (reduced from ${directorProfiles.length})`,
      );
    }

    // Create system prompt with clearer instructions
    const systemPrompt = createMatchingSystemPrompt(topN);

    // Create user message with formatted project brief
    const userMessage = createUserMessage(projectBrief, limitedDirectors, topN);

    // Add diagnostic logging for payload size analysis
    console.log("📦 Prompt token size estimate:", JSON.stringify(userMessage).length);
    console.log("👥 Director count:", limitedDirectors.length);
    console.log("📊 Average director profile size:", limitedDirectors.length > 0 ? Math.round(JSON.stringify(limitedDirectors).length / limitedDirectors.length) : 0);
    console.log("🎯 Total payload size estimate:", JSON.stringify({ system: systemPrompt, user: userMessage }).length);

    // Call OpenAI API with retry logic
    let response;
    const apiCallStart = Date.now();
    console.log(`🚀 Starting OpenAI API call at ${new Date().toISOString()}`);
    
    try {
      response = await retryWithBackoff(() =>
        openai!.chat.completions.create({
          model: AI_CONFIG.DEFAULT_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          response_format: { type: "json_object" },
          temperature: AI_CONFIG.TEMPERATURE,
        }),
      );
      
      const apiCallDuration = Date.now() - apiCallStart;
      console.log(`✅ OpenAI API call completed in ${apiCallDuration}ms`);
      
      if (apiCallDuration > 30000) { // More than 30 seconds
        console.warn(`⚠️ OpenAI response exceeded 30s threshold: ${apiCallDuration}ms`);
      } else if (apiCallDuration > 10000) { // More than 10 seconds
        console.warn(`⚠️  Slow API response: ${apiCallDuration}ms (expected < 10s)`);
      }
    } catch (error) {
      // Try fallback model if main model fails
      if (error instanceof Error && error.message.includes("429")) {
        console.log(
          `⚠️  Rate limited, trying fallback model: ${AI_CONFIG.FALLBACK_MODEL}`,
        );

        try {
          response = await openai!.chat.completions.create({
            model: AI_CONFIG.FALLBACK_MODEL,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userMessage },
            ],
            response_format: { type: "json_object" },
            temperature: AI_CONFIG.TEMPERATURE,
          });
        } catch (fallbackError) {
          console.error(`❌ Fallback model also failed:`, fallbackError);
          throw new OpenAIError(
            `Both primary and fallback models failed. Original: ${error.message}. Fallback: ${fallbackError instanceof Error ? fallbackError.message : "Unknown error"}`,
            "FALLBACK_FAILED",
          );
        }
      } else {
        throw error;
      }
    }

    // Parse and validate response
    const content = response.choices[0].message.content;
    if (!content) {
      throw new OpenAIError(
        "No content returned from OpenAI",
        "EMPTY_RESPONSE",
      );
    }

    try {
      const result = JSON.parse(content);

      // Extract matches array from response
      let matches: any[] = [];
      if (result.matches && Array.isArray(result.matches)) {
        matches = result.matches;
      } else if (Array.isArray(result)) {
        matches = result;
      } else {
        console.warn("⚠️  Unexpected response format from OpenAI");
        return [];
      }

      // Validate and filter matches
      const validMatches = matches
        .filter((match) => {
          if (!validateMatchResult(match)) {
            console.warn(
              `⚠️  Invalid match data for director ${match.directorId || "unknown"}`,
            );
            return false;
          }
          return true;
        })
        .slice(0, topN);

      console.log(`✅ Found ${validMatches.length} valid matches`);
      return validMatches;
    } catch (parseError) {
      console.error("❌ Error parsing OpenAI response:", parseError);
      throw new OpenAIError("Failed to parse matching results", "PARSE_ERROR");
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ AI Matching failed after ${duration}ms:`, error);

    // Enhance error messages
    if (error instanceof Error) {
      if (
        error.message.includes("401") ||
        error.message.includes("invalid_api_key")
      ) {
        throw new OpenAIError(
          "OpenAI API authentication failed. Please check your API key.",
          "AUTH_ERROR",
        );
      } else if (error.message.includes("429")) {
        throw new OpenAIError(
          "OpenAI API rate limit exceeded. Please try again later.",
          "RATE_LIMIT",
        );
      } else if (error.message.includes("timeout")) {
        throw new OpenAIError(
          "AI matching request timed out. Please try again.",
          "TIMEOUT",
        );
      }
    }

    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`⏱️  AI matching completed in ${duration}ms`);
  }
}

/**
 * Generate an explanation of why a specific director matches a project
 */
export async function generateMatchExplanation(
  projectBrief: ProjectBriefMatchingData,
  directorProfile: DirectorProfileMatchingData,
  matchResult: DirectorMatchResult,
): Promise<string> {
  try {
    if (!openai) {
      throw new OpenAIError("OpenAI API key not configured", "NO_API_KEY");
    }

    const prompt = createExplanationPrompt(
      projectBrief,
      directorProfile,
      matchResult,
    );

    const response = await retryWithBackoff(() =>
      openai!.chat.completions.create({
        model: AI_CONFIG.DEFAULT_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are an expert creative matchmaker providing detailed explanations for director-project matches.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_completion_tokens: 10000,
      }),
    );

    const content = response.choices[0].message.content;
    if (!content) {
      return "Unable to generate match explanation.";
    }

    // Try to parse as JSON for structured response
    try {
      const parsed = JSON.parse(content);
      if (parsed.explanation) {
        return parsed.explanation;
      }
    } catch {
      // If not JSON, return as plain text
      return content;
    }

    return content;
  } catch (error) {
    console.error("Error generating match explanation:", error);

    // Return a fallback explanation
    return generateFallbackExplanation(
      projectBrief,
      directorProfile,
      matchResult,
    );
  }
}

// Helper function to create system prompt
function createMatchingSystemPrompt(topN: number): string {
  return `You are an AI matching assistant for Distinkt.co, a commercial director platform.
Analyze the project brief and director profiles provided.

Evaluate directors based on:
1. Creative alignment (35%): Visual style, storytelling approach, aesthetic match
2. Technical capability (25%): Experience level, required skills, industry knowledge  
3. Location compatibility (20%): Availability to work in project location, travel willingness, remote work options
4. Practical considerations (15%): Budget fit, timeline feasibility
5. Personal compatibility (5%): Working style, collaboration approach

Location compatibility assessment:
- "anywhere" strategy: Can work anywhere (high compatibility)
- "inclusive" strategy: Check if project location is in their preferred countries
- "exclusive" strategy: Check if project location is NOT in their excluded countries
- "home_base_only" strategy: Calculate distance from home base to project location
- Consider remote work availability for remote-friendly projects

Consider personality traits, creative archetype, preferred feedback/communication style, and dream project descriptors when available. Treat missing information as neutral.

**Output JSON Schema**:
{
  "matches": [
    {
      "directorId": number,               // required, use director's ID from profile
      "matchScore": number,               // required, integer between 0-100
      "matchReasons": [string],           // required, 2-4 specific reasons
      "matchAreas": {
        "creative": number,               // required, 0-100
        "technical": number,              // required, 0-100
        "practical": number,              // required, 0-100
        "personal": number                // required, 0-100
      },
      "matchStrengths": [string],         // required, 2-3 key strengths
      "matchWeaknesses": [string],        // required, 1-2 potential concerns
      "creativeProfile": {
        "identity": string,               // brief creative identity
        "creativeStyle": string,          // visual/aesthetic approach
        "workingApproach": string,        // collaboration method
        "psychologicalTraits": string,    // personality aspects
        "marketPositioning": string,      // industry positioning
        "projectFitSpecifics": string,    // project-specific fit
        "potentialChallenges": string     // possible issues
      }
    }
  ]
}

Return exactly ${topN} matches, sorted by matchScore (highest first).
Respond with valid JSON only — no markdown, no prose, no comments.`;
}

// Helper function to create user message
function createUserMessage(
  projectBrief: ProjectBriefMatchingData,
  directors: DirectorProfileMatchingData[],
  topN: number,
): string {
  const formatBudget = (min: number, max: number) =>
    `${formatCurrency(min)} - ${formatCurrency(max)}`;

  const formattedDirectors = directors.map((d) => ({
    id: d.id,
    name: d.name,
    bio: d.bio,
    location: d.location,
    experienceLevel: d.experienceLevel,
    creativeStyle: d.creativeStyle,
    projectPreferences: d.projectPreferences,
    workingStyle: d.workingStyle,
    careerFocus: d.careerFocus,
    openEndedResponses: d.openEndedResponses,
    geographicProfile: d.geographicProfile,
    locationPreferences: d.locationPreferences,
    personalityTraits: d.personalityTraits,
    creativeArchetype: d.creativeArchetype,
    collaborationNotes: d.collaborationNotes,
    preferredFeedbackStyle: d.preferredFeedbackStyle,
    preferredCommunicationCadence: d.preferredCommunicationCadence,
    dreamClientDescriptors: d.dreamClientDescriptors,
  }));

  return `PROJECT BRIEF:
Title: ${projectBrief.title}
Description: ${projectBrief.description}
Budget: ${formatBudget(projectBrief.budget.min, projectBrief.budget.max)}
Timeline: ${formatDate(projectBrief.timeline.start)} to ${formatDate(projectBrief.timeline.end)}
Location: ${projectBrief.location || "Not specified"}
Location Details: ${projectBrief.locationDetails ? `
  - Country: ${projectBrief.locationDetails.country}
  - City: ${projectBrief.locationDetails.city || "Not specified"}
  - Remote Work Allowed: ${projectBrief.locationDetails.allowsRemote ? "Yes" : "No"}` : "Not specified"}
Industry: ${projectBrief.industry || "Not specified"}
Required Experience: ${projectBrief.requiredExperience}
Visual Style: ${projectBrief.visualStyle?.join(", ") || "Not specified"}
Required Skills: ${projectBrief.requiredSkills?.join(", ") || "Not specified"}
Preferred Approach: ${projectBrief.preferredApproach}
Client Preferences: ${projectBrief.clientPreferences}
Additional Details: ${projectBrief.additionalDetails}

DIRECTOR PROFILES:
${JSON.stringify(formattedDirectors, null, 2)}

Please evaluate these directors based on the full range of creative, technical, personal, and psychological fit — and return the top ${topN} matches for this project.`;
}

// Helper function to create explanation prompt
function createExplanationPrompt(
  projectBrief: ProjectBriefMatchingData,
  directorProfile: DirectorProfileMatchingData,
  matchResult: DirectorMatchResult,
): string {
  return `Please provide a detailed explanation of why ${directorProfile.name} is a ${matchResult.matchScore >= 80 ? "excellent" : matchResult.matchScore >= 60 ? "good" : "potential"} match for this project.

PROJECT: ${projectBrief.title}
DIRECTOR: ${directorProfile.name}
MATCH SCORE: ${matchResult.matchScore}%

BREAKDOWN:
- Creative Alignment: ${matchResult.matchAreas.creative}%
- Technical Capability: ${matchResult.matchAreas.technical}%
- Practical Considerations: ${matchResult.matchAreas.practical}%
- Personal Compatibility: ${matchResult.matchAreas.personal}%

KEY STRENGTHS:
${matchResult.matchStrengths.map((s) => `- ${s}`).join("\n")}

CONSIDERATIONS:
${matchResult.matchWeaknesses.map((w) => `- ${w}`).join("\n")}

Provide a 2-3 paragraph explanation focusing on:
1. Creative vision alignment and why their style fits the project
2. Technical capabilities and relevant experience
3. Practical considerations and potential challenges

Write in a professional but conversational tone, as if briefing a client.`;
}

// Fallback explanation when AI fails
function generateFallbackExplanation(
  projectBrief: ProjectBriefMatchingData,
  directorProfile: DirectorProfileMatchingData,
  matchResult: DirectorMatchResult,
): string {
  const scoreDescription =
    matchResult.matchScore >= 80
      ? "excellent"
      : matchResult.matchScore >= 60
        ? "good"
        : "potential";

  return `**${directorProfile.name} - ${scoreDescription.toUpperCase()} MATCH (${matchResult.matchScore}%)**

**Creative Alignment (${matchResult.matchAreas.creative}%):** ${directorProfile.name} brings a unique creative perspective that ${matchResult.matchAreas.creative >= 70 ? "strongly aligns" : matchResult.matchAreas.creative >= 50 ? "generally aligns" : "could complement"} with the project's visual style and storytelling requirements.

**Technical Capability (${matchResult.matchAreas.technical}%):** With their experience level and industry background, they ${matchResult.matchAreas.technical >= 70 ? "exceed" : matchResult.matchAreas.technical >= 50 ? "meet" : "partially meet"} the technical requirements for this ${projectBrief.industry} project.

**Key Strengths:** ${matchResult.matchStrengths.join(", ")}

**Considerations:** ${matchResult.matchWeaknesses.length > 0 ? matchResult.matchWeaknesses.join(", ") : "No significant concerns identified"}

**Summary:** ${matchResult.matchReasons.join(". ")}`;
}
