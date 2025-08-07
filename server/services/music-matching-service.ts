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

  // Use OpenAI to generate personality traits and musical dimensions from music preferences
  private async generateMusicPersonalityAnalysis(musicData: any): Promise<Partial<InsertDirectorMusicAnalysis>> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5-nano", // Updated to GPT-5 nano variant for cost-optimized performance
        messages: [
          {
            role: "system",
            content: "You are a music psychology expert who can analyze a person's music preferences to determine their Big Five personality traits and musical dimensions. Respond with a detailed JSON analysis."
          },
          {
            role: "user",
            content: `Analyze these music preferences to determine personality traits and musical dimensions. 
            
            Music preferences: ${JSON.stringify(musicData)}
            
            Return a JSON object with the following structure:
            {
              "openness": number between 0-1,
              "conscientiousness": number between 0-1,
              "extraversion": number between 0-1,
              "agreeableness": number between 0-1,
              "neuroticism": number between 0-1,
              "musicalDimensions": string array of key musical dimensions,
              "avgTempo": approximate average tempo (bpm),
              "avgEnergy": number between 0-1,
              "avgValence": number between 0-1,
              "avgAcousticness": number between 0-1,
              "lyricalThemes": string array of common lyrical themes,
              "confidenceScore": number between 0-1 indicating confidence in this analysis
            }`
          }
        ],
        response_format: { type: "json_object" },
      });

      const analysisResult = JSON.parse(response.choices[0].message.content);
      
      return {
        openness: analysisResult.openness,
        conscientiousness: analysisResult.conscientiousness,
        extraversion: analysisResult.extraversion,
        agreeableness: analysisResult.agreeableness,
        neuroticism: analysisResult.neuroticism,
        musicalDimensions: analysisResult.musicalDimensions,
        avgTempo: analysisResult.avgTempo,
        avgEnergy: analysisResult.avgEnergy,
        avgValence: analysisResult.avgValence,
        avgAcousticness: analysisResult.avgAcousticness,
        lyricalThemes: analysisResult.lyricalThemes,
        confidenceScore: analysisResult.confidenceScore,
        analysisVersion: "1.0",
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
        model: "gpt-5-nano", // Updated to GPT-5 nano variant for cost-optimized performance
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