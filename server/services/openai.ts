import OpenAI from "openai";

// Retry utility function with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const lastError = error as Error;
      
      // Don't retry on authentication errors or invalid requests
      if (error instanceof Error && (
        error.message.includes('401') || 
        error.message.includes('invalid_api_key') ||
        error.message.includes('400')
      )) {
        throw error;
      }
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw new Error("Max retries exceeded");
}

// Initialize OpenAI client with proper fallback
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

if (!openai) {
  console.warn("OPENAI_API_KEY is not set, AI-powered features will not work");
}

// Using GPT-4.1 Nano model as requested
const DEFAULT_MODEL = "gpt-4.1-nano";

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
  portfolioProjects?: {
    title: string;
    description: string;
    url: string;
    tags: string[];
  }[];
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

/**
 * Generate match scores for directors based on a project brief
 */
export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  topN: number = 5
): Promise<DirectorMatchResult[]> {
  const startTime = Date.now();
  
  try {
    // Check if OpenAI client is available
    if (!openai) {
      console.error("AI Matching Error: OpenAI API key not configured");
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting AI matching for project "${projectBrief.title}" with ${directorProfiles.length} directors (requesting top ${topN})`);

    // Set up the system prompt with detailed instructions on how to match directors to project briefs
    const systemPrompt = `
You are an AI matching assistant for the commercial director platform Distinkt.co.

Your task is to evaluate a project brief and a list of director profiles, and return the top-matching directors based on alignment across creative, technical, practical, and personal dimensions.

---

**Instructions:**

For each director, return the following structured data:

1. **matchScore**: A number from 0–100 indicating overall alignment with the project.
2. **matchReasons**: A list of specific reasons this director is a good fit.
3. **matchAreas**: A breakdown of alignment across:
   - creative: visual style, storytelling approach
   - technical: skill level, experience, required capabilities
   - practical: location, availability, budget compatibility
   - personal: working style compatibility with client preferences
4. **matchStrengths**: Key strengths of this director for this specific project.
5. **matchWeaknesses**: Potential shortcomings or less ideal areas.
6. **creativeProfile**: A short narrative profile containing:
   - identity: their unique background or point of view
   - creativeStyle: tone, style, storytelling preferences
   - workingApproach: how they direct and collaborate
   - psychologicalTraits: personality traits relevant to creative work
   - marketPositioning: what makes them stand out in the industry
   - projectFitSpecifics: why this director is a strong fit for this particular job
   - potentialChallenges: any realistic concerns or limitations

---

**Consider the following factors in your analysis:**

- Visual style compatibility with the project brief
- Budget fit and expected production scale
- Experience level and relevant portfolio examples
- Travel willingness, location, regions served, and passport/visa considerations
- Remote work capability (pre/post)
- Personality fit and collaboration style
- Industry knowledge or cultural perspective alignment
- Past project themes or creative tendencies

---

**Handling Missing Data:**

If a director profile lacks information, treat it as neutral—not negative.

---

**Return Format (JSON array of up to ${topN} results):**
[
  {
    "directorId": 123,
    "matchScore": 92,
    "matchReasons": ["Strong alignment with visual style", "Extensive automotive experience"],
    "matchAreas": {
      "creative": 95,
      "technical": 90,
      "practical": 85,
      "personal": 88
    },
    "matchStrengths": ["Experienced in fast-paced productions", "Strong visual aesthetic"],
    "matchWeaknesses": ["Limited experience with overseas clients"],
    "creativeProfile": {
      "identity": "...",
      "creativeStyle": "...",
      "workingApproach": "...",
      "psychologicalTraits": "...",
      "marketPositioning": "...",
      "projectFitSpecifics": "...",
      "potentialChallenges": "..."
    }
  }
]
    `;

    // Prepare a detailed description of the project brief
    const briefDescription = `
      PROJECT BRIEF:
      Title: ${projectBrief.title}
      Description: ${projectBrief.description}
      Budget: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(projectBrief.budget.min)}-${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(projectBrief.budget.max)}
      Timeline: ${new Date(projectBrief.timeline.start).toLocaleDateString()} to ${new Date(projectBrief.timeline.end).toLocaleDateString()}
      Location: ${projectBrief.location}
      Industry: ${projectBrief.industry}
      Required Experience: ${projectBrief.requiredExperience}
      Visual Style: ${projectBrief.visualStyle.join(", ")}
      Required Skills: ${projectBrief.requiredSkills.join(", ")}
      Preferred Approach: ${projectBrief.preferredApproach}
      Client Preferences: ${projectBrief.clientPreferences}
      Additional Details: ${projectBrief.additionalDetails}
    `;

    // Dynamic director limiting based on topN or estimated token usage
    const maxDirectors = Math.max(topN, Math.min(directorProfiles.length, 15));
    const limitedDirectors = directorProfiles.slice(0, maxDirectors);
    
    // Create a user message with the project brief and director profiles
    const userMessage = `
      ${briefDescription}
      
      DIRECTOR PROFILES:
      ${JSON.stringify(limitedDirectors, null, 2)}
      
      Please analyze each director and return a JSON array of the top ${topN} matches with their match scores and details.
    `;

    // Call OpenAI API with retry logic
    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 0.5, // Lower temperature for more consistent results
      })
    );

    // Parse the response
    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      console.log("OpenAI response content:", content);
      
      const result = JSON.parse(content);
      console.log("Parsed result:", JSON.stringify(result, null, 2));
      
      // Ensure the expected format
      if (!result.matches || !Array.isArray(result.matches)) {
        // If OpenAI didn't use the matches property, check if it returned an array directly
        if (Array.isArray(result) && result.length > 0 && 'directorId' in result[0]) {
          console.log("Found array of director matches directly in result");
          return result.slice(0, topN);
        }
        
        // Check for other common formats OpenAI might return
        if (result.directors && Array.isArray(result.directors)) {
          console.log("Found matches in 'directors' property");
          return result.directors.slice(0, topN);
        }
        
        if (result.results && Array.isArray(result.results)) {
          console.log("Found matches in 'results' property");
          return result.results.slice(0, topN);
        }
        
        // Check if the result itself is a single match (has directorId property)
        if (result.directorId && typeof result.matchScore === 'number') {
          console.log("Found a single match result - wrapping in array");
          return [result];
        }
        
        console.log("No valid matches found in AI response");
        return []; // Return empty array if data format is unexpected
      }
      
      // Return up to topN matches
      console.log(`Found ${result.matches.length} matches in 'matches' property`);
      return result.matches.slice(0, topN);
    } catch (parseError) {
      console.error("Error parsing OpenAI response:", parseError);
      console.log("Raw content:", content);
      throw new Error("Failed to parse matching results");
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`AI Matching failed after ${duration}ms for project "${projectBrief.title}":`, error);
    
    // Provide helpful error context
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
        throw new Error("OpenAI API authentication failed. Please check your API key configuration.");
      } else if (error.message.includes('429')) {
        throw new Error("OpenAI API rate limit exceeded. Please try again in a few moments.");
      } else if (error.message.includes('timeout')) {
        throw new Error("AI matching request timed out. The system is experiencing high load.");
      }
    }
    
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`AI matching completed in ${duration}ms`);
  }
}

/**
 * Generate an explanation of why a specific director matches a project
 */
export async function generateMatchExplanation(
  projectBrief: ProjectBriefMatchingData,
  directorProfile: DirectorProfileMatchingData,
  matchResult: DirectorMatchResult
): Promise<string> {
  try {
    // Check if OpenAI client is available
    if (!openai) {
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    const prompt = `
      You are an AI-powered director matching assistant for the Distinkt.co commercial director platform.
      
      PROJECT BRIEF:
      ${JSON.stringify(projectBrief, null, 2)}
      
      DIRECTOR PROFILE:
      ${JSON.stringify(directorProfile, null, 2)}
      
      MATCH RESULT:
      ${JSON.stringify(matchResult, null, 2)}
      
      I need you to provide:
      
      1. A detailed explanation of why this director is a good match for the project, focusing on strengths, compatibility, and unique qualities that make them suitable.
      
      2. A comprehensive creative profile analysis that provides insights into:
         - The director's creative identity and background perspective
         - Their visual and storytelling approach
         - Their working style and collaborative tendencies
         - Psychological traits and creative tendencies
         - What makes them distinctive in the market
         - Specific ways they'll excel on this particular project
         - Any potential limitations or challenges to be aware of
      
      The explanation should be thorough, psychologically insightful, and written in professional but accessible language.
      
      Format your response as valid JSON with the following structure:
      {
        "explanation": "Your 150-250 word general match explanation here",
        "creativeProfile": {
          "identity": "Analysis of their background and perspective",
          "creativeStyle": "Analysis of their visual approach and storytelling methods",
          "workingApproach": "How they collaborate and execute projects",
          "psychologicalTraits": "Key personality factors like openness and risk-taking",
          "marketPositioning": "What makes them distinctive in the industry",
          "projectFitSpecifics": "Why they're particularly suited for this project",
          "potentialChallenges": "Honest assessment of possible limitations"
        }
      }
    `;

    const response = await retryWithBackoff(() =>
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      })
    );

    return response.choices[0].message.content || "No explanation available";
  } catch (error) {
    console.error("Error generating match explanation:", error);
    return "Unable to generate match explanation at this time.";
  }
}

export default {
  generateDirectorMatches,
  generateMatchExplanation
};