import OpenAI from "openai";
import { type User, type DirectorProfile, type Project, type Tag } from "@shared/schema";
import { storage } from "../storage";
import { validateGPT5OutputProduction, MatchResult } from "../utils/gpt5-validation";

// Use the OpenAI client with API key from environment variables
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// Using GPT-4o model for optimal performance



/**
 * Interface representing the result of an AI director match
 */
export interface DirectorMatch {
  directorId: number;
  matchScore: number; // 0-100 score
  matchReasons: string[];
  matchTags: string[];
}

/**
 * Interface representing detailed match information with specific scores by category
 */
export interface DetailedMatchResults {
  overallScore: number;
  categoryScores: {
    style: number;
    industry: number;
    experience: number;
    budget: number;
    availability: number;
    portfolio: number;
  };
  explanation: string;
}

/**
 * AI service for director matching and recommendations
 */
export class AIMatchingService {
  /**
   * Find the best matching directors for a project based on multiple dimensions
   * 
   * @param projectId - The ID of the project to match
   * @param limit - Maximum number of matches to return
   * @returns Promise with array of director matches
   */
  async findMatchingDirectors(projectId: number, limit: number = 5): Promise<DirectorMatch[]> {
    // First check if we already have stored match results for this project
    const existingMatches = await storage.getProjectShortlist(projectId);
    
    if (existingMatches && existingMatches.length > 0) {
      console.log(`Using existing match results for project ${projectId}`);
      return existingMatches.slice(0, limit).map(match => ({
        directorId: match.directorId,
        matchScore: match.matchScore || 50,
        matchReasons: [match.matchReasoning || "Previously calculated match"],
        matchTags: match.matchTags || []
      }));
    }

    // If no existing matches, run optimized AI matching with SQL pre-filtering
    const project = await storage.getProject(projectId);
    if (!project) {
      throw new Error(`Project with ID ${projectId} not found`);
    }

    console.log(`Running optimized AI matching for project ${projectId}...`);
    
    // Get project tags
    const projectTags = await storage.getProjectTags(projectId);
    
    // SQL Pre-filtering: Get only eligible directors based on availability, budget, location
    const eligibleDirectors = await this.getEligibleDirectorsForMatching(project);
    
    console.log(`SQL pre-filtering found ${eligibleDirectors.length} eligible directors (vs ~100 total)`);

    const directorMatches: DirectorMatch[] = [];

    // Process only pre-filtered directors with AI (configurable limit)
    const maxDirectorsToProcess = process.env.AI_MATCHING_LIMIT ? parseInt(process.env.AI_MATCHING_LIMIT) : 20;
    for (const director of eligibleDirectors.slice(0, maxDirectorsToProcess)) {
      try {
        // Simplified matching without portfolio analysis for speed
        const matchResult = await this.calculateMatchScore(project, director, projectTags, director.tags, []);
        
        const match = {
          directorId: director.id,
          matchScore: matchResult.overallScore,
          matchReasons: [matchResult.explanation],
          matchTags: director.tags.map(tag => tag.name)
        };
        
        directorMatches.push(match);
        
        // Store the match result immediately for future use
        await storage.addToShortlist(projectId, director.id, {
          matchScore: matchResult.overallScore,
          matchReasoning: matchResult.explanation,
          matchTags: director.tags.map(tag => tag.name)
        });
        
      } catch (error) {
        console.warn(`Error processing director ${director.id}:`, error);
      }
    }

    // Sort directors by match score in descending order
    directorMatches.sort((a, b) => b.matchScore - a.matchScore);
    
    console.log(`AI matching completed for project ${projectId}, found ${directorMatches.length} matches`);
    
    return directorMatches.slice(0, limit);
  }

  /**
   * SQL Pre-filtering: Get eligible directors before AI analysis
   * Filters by availability, budget, location, and profile flags
   */
  private async getEligibleDirectorsForMatching(project: Project): Promise<(DirectorProfile & { name: string, tags: Tag[] })[]> {
    // Get all directors first, then apply filters
    const { directors } = await storage.getDirectors({ 
      page: 1, 
      limit: 100,
      availableForWork: true // Basic SQL filter
    });

    // Apply additional filters based on project requirements
    return directors.filter(director => {
      // Budget filter: director day rate should be within project budget (max 10%)
      const projectBudget = project.budget ? parseInt(project.budget.replace(/[^0-9]/g, '')) : null;
      const directorDayRate = director.dayRate ? parseInt(director.dayRate.replace(/[^0-9]/g, '')) : null;
      
      if (projectBudget && directorDayRate) {
        const maxDayRate = projectBudget * 0.1; // 10% of project budget
        if (directorDayRate > maxDayRate) {
          return false; // Skip if too expensive
        }
      }

      // Location filter: basic matching
      if (project.location && director.location) {
        const projectLoc = project.location.toLowerCase();
        const directorLoc = director.location.toLowerCase();
        // Allow if same city/country or director is willing to travel
        if (!directorLoc.includes(projectLoc) && !projectLoc.includes(directorLoc)) {
          // Could add more sophisticated location matching here
        }
      }

      // Profile completeness filter: ensure director has minimum required data
      if (!director.bio || director.bio.length < 50) {
        return false; // Skip directors with incomplete profiles
      }

      return true; // Director passes all filters
    });
  }

  /**
   * Calculate a detailed match score between a project and director
   * 
   * @param project - The project details
   * @param director - The director profile
   * @param projectTags - The project's tags
   * @param directorTags - The director's tags
   * @param portfolio - The director's portfolio items
   * @returns Promise with detailed match results
   */
  async calculateMatchScore(
    project: Project,
    director: DirectorProfile & { name: string, tags: Tag[] },
    projectTags: Tag[],
    directorTags: Tag[],
    portfolio: any[]
  ): Promise<DetailedMatchResults> {
    // Create a simplified prompt for faster processing
    const prompt = this.createSimplifiedMatchPrompt(project, director, projectTags, directorTags);

    try {
      // Call the OpenAI API to analyze the match with optimized settings
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a fast talent matching system. Analyze the director-project match and return a JSON with score (0-100) and brief explanation."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 1, // GPT-5 only supports default temperature
        max_completion_tokens: 200, // Limit response size for speed
      });

      // Use GPT-5 validation for response parsing
      const rawOutput = response.choices[0].message.content || "{}";
      
      // For this legacy system, try basic JSON parsing with fallback
      let result: any;
      try {
        result = JSON.parse(rawOutput);
      } catch (parseError) {
        console.error("🚨 AI.ts JSON parsing failed, using fallback", parseError);
        result = { score: 30, explanation: "JSON parsing failed" };
      }
      
      return {
        overallScore: result.score || 50,
        categoryScores: {
          style: result.score || 50,
          industry: result.score || 50,
          experience: result.score || 50,
          budget: result.score || 50,
          availability: result.score || 50,
          portfolio: result.score || 50
        },
        explanation: result.explanation || "AI analysis completed"
      };
    } catch (error) {
      console.error("Error calculating match score:", error);
      // Return a default/fallback score if AI fails
      return {
        overallScore: 50, // Neutral score
        categoryScores: {
          style: 50,
          industry: 50,
          experience: 50,
          budget: 50,
          availability: 50,
          portfolio: 50
        },
        explanation: "Unable to calculate detailed match score due to service error."
      };
    }
  }

  /**
   * Create a simplified prompt for faster AI matching
   */
  private createSimplifiedMatchPrompt(
    project: Project,
    director: DirectorProfile & { name: string, tags: Tag[] },
    projectTags: Tag[],
    directorTags: Tag[]
  ): string {
    return `Evaluate the following director–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.  

PROJECT:
- Title: ${project.title}
- Budget: ${project.budget || 'Not specified'}
- Industry: ${projectTags.map(t => t.name).join(', ') || 'General'}

DIRECTOR:
- Name: ${director.name}
- Experience: ${director.experienceLevel || 'Not specified'}
- Location: ${director.location || 'Not specified'}
- Skills: ${directorTags.map(t => t.name).join(', ') || 'General'}

**Output JSON Schema**:
{
  "score": number,           // required, integer between 0 and 100
  "explanation": string      // brief reason (max 30 words)
}

Respond with valid JSON only — no markdown, no prose, no comments.`;
  }

  /**
   * Create a detailed prompt for the AI to analyze the match between a project and director
   */
  private createMatchAnalysisPrompt(
    project: Project,
    director: DirectorProfile & { name: string, tags: Tag[] },
    projectTags: Tag[],
    directorTags: Tag[],
    portfolio: any[]
  ): string {
    return `
Please analyze the compatibility between this project and director for a commercial film production matchmaking service.

PROJECT DETAILS:
- Title: ${project.title}
- Description: ${project.description}
- Budget Range: ${project.budgetMin !== null ? project.budgetMin : 'Unknown'} - ${project.budgetMax !== null ? project.budgetMax : 'Flexible'}
- Project Type: ${project.projectType || 'Not specified'}
- Deadline: ${project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Flexible'}
- Project Tags: ${projectTags.map(tag => tag.name).join(', ')}

DIRECTOR DETAILS:
- Name: ${director.name}
- Experience Level: ${director.experienceLevel !== null ? director.experienceLevel : 'Not specified'}
- Director Tags: ${directorTags.map(tag => tag.name).join(', ')}
- Bio: ${director.bio !== null ? director.bio : 'Not provided'}
- Available for Work: ${director.availableForWork === true ? 'Yes' : 'No or Unspecified'}
- Portfolio Size: ${portfolio.length} items

PORTFOLIO HIGHLIGHTS:
${portfolio.slice(0, 3).map(item => `- ${item.title}: ${item.description || 'No description'}`).join('\n')}

Based on the above, please provide:
1. An overall match score from 0-100
2. Individual category scores (0-100) for: style, industry, experience, budget, availability, and portfolio
3. A brief explanation of why this match is strong or weak (limit to 2-3 sentences)

Respond in JSON format with the following structure:
{
  "overallScore": number,
  "categoryScores": {
    "style": number,
    "industry": number,
    "experience": number,
    "budget": number,
    "availability": number,
    "portfolio": number
  },
  "explanation": "string"
}
`;
  }

  /**
   * Generate personalized recommendations for improvements to a director's profile
   * 
   * @param directorId - The ID of the director
   * @returns Promise with array of recommendation strings
   */
  async generateProfileRecommendations(directorId: number): Promise<string[]> {
    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      throw new Error(`Director with ID ${directorId} not found`);
    }

    // Get the director's full profile information
    const directorTags = await storage.getDirectorTags(directorId);
    const portfolio = await storage.getDirectorPortfolio(directorId);
    const user = await storage.getUser(director.userId);

    if (!user) {
      throw new Error(`User for director ID ${directorId} not found`);
    }

    // Create a prompt for the AI to analyze the profile
    const prompt = `
Please analyze this director's profile and provide specific recommendations for improvement:

DIRECTOR PROFILE:
- Name: ${user.name}
- Experience Level: ${director.experienceLevel !== null ? director.experienceLevel : 'Not specified'}
- Bio: ${director.bio !== null ? director.bio : 'None provided'}
- Location: ${director.location !== null ? director.location : 'Not specified'}
- Website: ${director.website !== null ? director.website : 'None provided'}
- Portfolio Items: ${portfolio.length}
- Tags/Keywords: ${directorTags.map(tag => tag.name).join(', ')}

Based on this profile, please provide 5 specific, actionable recommendations to improve the director's profile and increase their chances of matching with high-quality projects. Each recommendation should be concrete and specific.
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert talent consultant who specializes in helping commercial directors improve their profiles to attract more clients. Provide specific, actionable advice that will make their profile more appealing and comprehensive."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
      });

      // Extract and format the recommendations
      const content = response.choices[0].message.content || "";
      const recommendations = content
        .split(/\d+\./)
        .filter(item => item.trim().length > 0)
        .map(item => item.trim());

      return recommendations;
    } catch (error) {
      console.error("Error generating profile recommendations:", error);
      return [
        "Enhance your bio with more details about your unique directorial style.",
        "Add more portfolio items to showcase the range of your work.",
        "Include industry-specific keywords and tags to improve matchmaking.",
        "Specify your experience level and years in the industry.",
        "Add a professional website or showreel link for clients to explore more of your work."
      ];
    }
  }

  /**
   * Generate project enhancement suggestions to improve matching outcomes
   * 
   * @param projectId - The ID of the project
   * @returns Promise with array of suggestion strings
   */
  async generateProjectSuggestions(projectId: number): Promise<string[]> {
    const project = await storage.getProject(projectId);
    if (!project) {
      throw new Error(`Project with ID ${projectId} not found`);
    }

    // Get project tags
    const projectTags = await storage.getProjectTags(projectId);

    // Create a prompt for the AI to analyze the project
    const prompt = `
Please analyze this project brief and provide suggestions for improvement:

PROJECT DETAILS:
- Title: ${project.title}
- Description: ${project.description}
- Budget Range: ${project.budgetMin !== null ? project.budgetMin : 'Not specified'} - ${project.budgetMax !== null ? project.budgetMax : 'Not specified'}
- Project Type: ${project.projectType !== null ? project.projectType : 'Not specified'}
- Deadline: ${project.deadline ? new Date(project.deadline).toLocaleDateString() : 'Not specified'}
- Tags/Keywords: ${projectTags.map(tag => tag.name).join(', ')}

Based on this project brief, please provide 5 specific suggestions to improve the project description and requirements to attract the most suitable directors. Each suggestion should help make the project more clear and appealing.
`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert project consultant who specializes in helping clients create more effective project briefs to attract the right talent. Provide specific, actionable advice to improve project descriptions."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
      });

      // Extract and format the suggestions
      const content = response.choices[0].message.content || "";
      const suggestions = content
        .split(/\d+\./)
        .filter(item => item.trim().length > 0)
        .map(item => item.trim());

      return suggestions;
    } catch (error) {
      console.error("Error generating project suggestions:", error);
      return [
        "Add more specific details about the visual style you're looking for.",
        "Clarify your budget range to attract directors within your price point.",
        "Include examples of similar work that inspires you.",
        "Specify any technical requirements or constraints for the project.",
        "Add more industry-specific tags to improve matching with specialized directors."
      ];
    }
  }
}

// Export a singleton instance of the service
export const aiMatchingService = new AIMatchingService();