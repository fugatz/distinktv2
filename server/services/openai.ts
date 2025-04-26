import OpenAI from "openai";

// Initialize OpenAI client
if (!process.env.OPENAI_API_KEY) {
  console.warn("OPENAI_API_KEY is not set, AI-powered features will not work");
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// The newest OpenAI model is "gpt-4o" which was released May 13, 2024, do not change this unless explicitly requested by the user
const DEFAULT_MODEL = "gpt-4o";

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
}

/**
 * Generate match scores for directors based on a project brief
 */
export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  topN: number = 5
): Promise<DirectorMatchResult[]> {
  try {
    // Set up the system prompt with detailed instructions on how to match directors to project briefs
    const systemPrompt = `
      You are an AI-powered director matching system for a commercial director platform.
      
      You will receive a project brief and a list of director profiles, including their questionnaire data.
      Your task is to determine which directors are the best match for the project.
      
      For each director, you should:
      1. Calculate a match score (0-100) based on how well their profile aligns with the project brief
      2. Provide specific reasons for the match in matchReasons
      3. Break down the match into four areas:
         - creative: alignment with visual style, storytelling approach
         - technical: appropriate skill level, required technical abilities
         - practical: budget alignment, location, availability
         - personal: working style compatibility with client preferences
      4. Identify key strengths and weaknesses for this director-project pairing
      
      Consider factors such as:
      - Visual style compatibility
      - Budget alignment with director's typical range
      - Experience level match 
      - Geographic proximity/preference match
      - Industry experience
      - Working style compatibility with client needs
      
      If a director profile is missing data in certain areas, you should consider this a neutral factor, not negative.
      
      You MUST return your response as a valid JSON array of DirectorMatchResult objects:
      {
        "directorId": number,
        "matchScore": number (0-100),
        "matchReasons": string[],
        "matchAreas": {
          "creative": number (0-100),
          "technical": number (0-100),
          "practical": number (0-100),
          "personal": number (0-100)
        },
        "matchStrengths": string[],
        "matchWeaknesses": string[]
      }
    `;

    // Prepare a detailed description of the project brief
    const briefDescription = `
      PROJECT BRIEF:
      Title: ${projectBrief.title}
      Description: ${projectBrief.description}
      Budget: $${projectBrief.budget.min.toLocaleString()}-$${projectBrief.budget.max.toLocaleString()}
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

    // Limit to only topN directors to avoid token limits if there are many directors
    const limitedDirectors = directorProfiles.slice(0, Math.min(directorProfiles.length, 10));
    
    // Create a user message with the project brief and director profiles
    const userMessage = `
      ${briefDescription}
      
      DIRECTOR PROFILES:
      ${JSON.stringify(limitedDirectors, null, 2)}
      
      Please analyze each director and return a JSON array of the top ${topN} matches with their match scores and details.
    `;

    // Call OpenAI API
    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5, // Lower temperature for more consistent results
    });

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
    console.error("Error in OpenAI matching:", error);
    throw new Error("AI matching service unavailable");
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
    const prompt = `
      You are an AI-powered director matching assistant for a commercial director platform.
      
      PROJECT BRIEF:
      ${JSON.stringify(projectBrief, null, 2)}
      
      DIRECTOR PROFILE:
      ${JSON.stringify(directorProfile, null, 2)}
      
      MATCH RESULT:
      ${JSON.stringify(matchResult, null, 2)}
      
      Please provide a detailed explanation of why this director is a good match for the project.
      Focus on the key strengths and how they align with the project requirements.
      Also acknowledge any potential challenges and how they might be addressed.
      
      The explanation should be written in professional but accessible language, between 150-250 words.
    `;

    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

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