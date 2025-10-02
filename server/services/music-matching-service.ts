import { db } from "../db";
import { eq, and } from "drizzle-orm";
import {
  directorMusicPreferences,
  directorMusicAnalysis,
  projectMusicReferences,
  musicCompatibilityScores,
  type DirectorMusicPreference,
  type InsertDirectorMusicPreference,
  type DirectorMusicAnalysis,
  type InsertDirectorMusicAnalysis,
  type ProjectMusicReference,
  type InsertProjectMusicReference,
  type MusicCompatibilityScore,
  type InsertMusicCompatibilityScore,
} from "@shared/schema";
import OpenAI from "openai";

// Initialize OpenAI with API key from environment variables
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// Using GPT-4.1 Nano model as requested by the user

export class MusicMatchingService {
  /**
   * DIRECTOR MUSIC PREFERENCES
   */

  // Get a director's music preferences
  async getDirectorMusicPreferences(directorId: number): Promise<DirectorMusicPreference | undefined> {
    const [preferences] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorId));
    
    return preferences;
  }

  // Create or update a director's music preferences
  async saveDirectorMusicPreferences(
    data: InsertDirectorMusicPreference
  ): Promise<DirectorMusicPreference> {
    const existingPrefs = await this.getDirectorMusicPreferences(data.directorId);

    if (existingPrefs) {
      // Update existing record
      const [updated] = await db
        .update(directorMusicPreferences)
        .set({
          spotifyConnected: data.spotifyConnected,
          spotifyUserId: data.spotifyUserId,
          spotifyRefreshToken: data.spotifyRefreshToken,
          genres: data.genres,
          artists: data.artists,
          tracks: data.tracks,
          shareMusicProfile: data.shareMusicProfile,
          allowDataCollection: data.allowDataCollection,
          lastUpdated: new Date(),
        })
        .where(eq(directorMusicPreferences.id, existingPrefs.id))
        .returning();
      
      return updated;
    } else {
      // Insert new record
      const [created] = await db
        .insert(directorMusicPreferences)
        .values(data)
        .returning();
      
      return created;
    }
  }

  /**
   * DIRECTOR MUSIC ANALYSIS
   */
  
  // Get a director's music analysis
  async getDirectorMusicAnalysis(directorId: number): Promise<DirectorMusicAnalysis | undefined> {
    const [analysis] = await db
      .select()
      .from(directorMusicAnalysis)
      .where(eq(directorMusicAnalysis.directorId, directorId));
    
    return analysis;
  }

  // Analyze a director's music preferences and store the results
  async analyzeDirectorMusicPreferences(directorId: number): Promise<DirectorMusicAnalysis> {
    const preferences = await this.getDirectorMusicPreferences(directorId);
    
    if (!preferences) {
      throw new Error("Director music preferences not found");
    }

    // Prepare data for analysis
    const analysisData: any = {
      genres: preferences.genres || [],
      artists: preferences.artists || [],
      tracks: preferences.tracks || [],
    };

    // Call OpenAI to analyze music preferences
    const analysis = await this.generateMusicPersonalityAnalysis(analysisData);
    
    // Save analysis to database
    const existingAnalysis = await this.getDirectorMusicAnalysis(directorId);
    
    if (existingAnalysis) {
      // Update existing analysis
      const [updated] = await db
        .update(directorMusicAnalysis)
        .set({
          ...analysis,
          analysisDate: new Date(),
        })
        .where(eq(directorMusicAnalysis.id, existingAnalysis.id))
        .returning();
      
      return updated;
    } else {
      // Create new analysis
      const [created] = await db
        .insert(directorMusicAnalysis)
        .values({
          directorId,
          openness: analysis.openness,
          conscientiousness: analysis.conscientiousness,
          extraversion: analysis.extraversion,
          agreeableness: analysis.agreeableness,
          neuroticism: analysis.neuroticism,
          musicalDimensions: analysis.musicalDimensions,
          avgTempo: analysis.avgTempo,
          avgEnergy: analysis.avgEnergy,
          avgValence: analysis.avgValence,
          avgAcousticness: analysis.avgAcousticness,
          lyricalThemes: analysis.lyricalThemes,
          confidenceScore: analysis.confidenceScore,
          analysisVersion: analysis.analysisVersion,
          analysisDate: new Date(),
        })
        .returning();
      
      return created;
    }
  }

  // Unified AI analysis combining personality traits, creative insights, and musical dimensions
  private async generateMusicPersonalityAnalysis(musicData: any): Promise<Partial<InsertDirectorMusicAnalysis>> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert in music psychology and creative personality analysis. You analyze music preferences to determine Big Five personality traits, creative working style, and musical dimensions that help match creative directors with commercial projects."
          },
          {
            role: "user",
            content: `Analyze these music preferences from a creative director to generate a comprehensive personality and creative profile:

Genres: ${musicData.genres?.slice(0, 20).join(', ') || 'Various'}
Artists: ${musicData.artists?.slice(0, 20).join(', ') || 'Various'}  
Tracks: ${musicData.tracks?.slice(0, 20).join(', ') || 'Various'}

Return a JSON object with:
{
  "openness": number 0-1 (creative openness, experimentation),
  "conscientiousness": number 0-1 (structure, planning, attention to detail),
  "extraversion": number 0-1 (social energy, collaboration preference),
  "agreeableness": number 0-1 (teamwork, empathy, client relations),
  "neuroticism": number 0-1 (emotional sensitivity, artistic depth),
  "musicalDimensions": string[] (3-5 key musical characteristics),
  "avgTempo": number (estimated average BPM),
  "avgEnergy": number 0-1,
  "avgValence": number 0-1 (positivity/negativity),
  "avgAcousticness": number 0-1,
  "lyricalThemes": string[] (3-5 common themes),
  "confidenceScore": number 0-1,
  "personalityAnalysis": {
    "creativity": {
      "score": number 1-10,
      "traits": string[] (3-4 creative traits),
      "description": string (2 sentences)
    },
    "energy": {
      "score": number 1-10,
      "description": string (1 sentence on work energy)
    },
    "workingStyle": {
      "type": string (e.g., "Collaborative Creative", "Independent Visionary"),
      "description": string (2 sentences),
      "projectRecommendations": string[] (3 project types they'd excel at)
    },
    "creativeSummary": string (3-4 sentences on their creative personality for matching)
  }
}

Focus on insights that help match this director with appropriate commercial projects based on their creative personality revealed through music taste.`
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2000,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Store the comprehensive personality analysis in the personalityAnalysis field
      return {
        openness: result.openness || 0.5,
        conscientiousness: result.conscientiousness || 0.5,
        extraversion: result.extraversion || 0.5,
        agreeableness: result.agreeableness || 0.5,
        neuroticism: result.neuroticism || 0.5,
        musicalDimensions: result.musicalDimensions || [],
        avgTempo: result.avgTempo || 120,
        avgEnergy: result.avgEnergy || 0.5,
        avgValence: result.avgValence || 0.5,
        avgAcousticness: result.avgAcousticness || 0.5,
        lyricalThemes: result.lyricalThemes || [],
        confidenceScore: result.confidenceScore || 0.7,
        personalityAnalysis: result.personalityAnalysis || null,
        analysisVersion: "2.0",
      };
    } catch (error) {
      console.error("Error generating music personality analysis:", error);
      throw new Error("Failed to analyze music preferences");
    }
  }

  /**
   * PROJECT MUSIC REFERENCES
   */

  // Get a project's music references
  async getProjectMusicReferences(projectId: number): Promise<ProjectMusicReference | undefined> {
    const [references] = await db
      .select()
      .from(projectMusicReferences)
      .where(eq(projectMusicReferences.projectId, projectId));
    
    return references;
  }

  // Save a project's music references
  async saveProjectMusicReferences(data: InsertProjectMusicReference): Promise<ProjectMusicReference> {
    const existingRefs = await this.getProjectMusicReferences(data.projectId);
    
    if (existingRefs) {
      // Update existing record
      const [updated] = await db
        .update(projectMusicReferences)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(projectMusicReferences.id, existingRefs.id))
        .returning();
      
      return updated;
    } else {
      // Insert new record
      const [created] = await db
        .insert(projectMusicReferences)
        .values(data)
        .returning();
      
      return created;
    }
  }

  /**
   * MUSIC COMPATIBILITY SCORING
   */

  // Get music compatibility score between a director and project
  async getMusicCompatibilityScore(
    directorId: number,
    projectId: number
  ): Promise<MusicCompatibilityScore | undefined> {
    const [score] = await db
      .select()
      .from(musicCompatibilityScores)
      .where(
        and(
          eq(musicCompatibilityScores.directorId, directorId),
          eq(musicCompatibilityScores.projectId, projectId)
        )
      );
    
    return score;
  }

  // Calculate and save music compatibility score between a director and project
  async calculateMusicCompatibility(
    directorId: number,
    projectId: number
  ): Promise<MusicCompatibilityScore> {
    // Get necessary data
    const directorAnalysis = await this.getDirectorMusicAnalysis(directorId);
    if (!directorAnalysis) {
      throw new Error("Director music analysis not found");
    }
    
    const projectRef = await this.getProjectMusicReferences(projectId);
    if (!projectRef) {
      throw new Error("Project music references not found");
    }

    // Calculate compatibility score using OpenAI
    const compatibilityScore = await this.generateCompatibilityScore(directorAnalysis, projectRef);
    
    // Save or update score
    const existingScore = await this.getMusicCompatibilityScore(directorId, projectId);
    
    if (existingScore) {
      // Update existing score
      const [updated] = await db
        .update(musicCompatibilityScores)
        .set({
          ...compatibilityScore,
          calculatedAt: new Date(),
        })
        .where(eq(musicCompatibilityScores.id, existingScore.id))
        .returning();
      
      return updated;
    } else {
      // Create new score
      const [created] = await db
        .insert(musicCompatibilityScores)
        .values({
          directorId,
          projectId,
          ...compatibilityScore,
        })
        .returning();
      
      return created;
    }
  }

  // Use OpenAI to generate compatibility score between director and project
  private async generateCompatibilityScore(
    directorAnalysis: DirectorMusicAnalysis,
    projectRef: ProjectMusicReference
  ): Promise<Partial<InsertMusicCompatibilityScore>> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert in matching creative directors with commercial projects based on music taste. 
            You analyze a director's musical preferences and personality against a project's music references to determine compatibility.`
          },
          {
            role: "user",
            content: `Calculate the compatibility between this director and project based on their music profiles.
            
            Director Analysis: ${JSON.stringify(directorAnalysis)}
            
            Project Music References: ${JSON.stringify(projectRef)}
            
            Return a JSON object with the following structure:
            {
              "overallScore": number between 0-1,
              "personalityMatchScore": number between 0-1,
              "styleMatchScore": number between 0-1,
              "moodMatchScore": number between 0-1,
              "compatibilityExplanation": string explaining the compatibility in 2-3 sentences
            }`
          }
        ],
        response_format: { type: "json_object" },
      });

      const scoreResult = JSON.parse(response.choices[0].message.content);
      
      return {
        overallScore: scoreResult.overallScore,
        personalityMatchScore: scoreResult.personalityMatchScore,
        styleMatchScore: scoreResult.styleMatchScore,
        moodMatchScore: scoreResult.moodMatchScore,
        compatibilityExplanation: scoreResult.compatibilityExplanation,
      };
    } catch (error) {
      console.error("Error generating music compatibility score:", error);
      throw new Error("Failed to calculate music compatibility");
    }
  }

  /**
   * SPOTIFY INTEGRATION
   */

  // The Spotify integration methods would go here
  // This would include methods to:
  // 1. Handle OAuth authentication with Spotify
  // 2. Fetch and process a director's Spotify data
  // 3. Store the processed data in directorMusicPreferences
  // These methods would need to be implemented when the Spotify integration is ready
}

export const musicMatchingService = new MusicMatchingService();