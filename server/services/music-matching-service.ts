import { db } from "../db";
import { eq, and } from "drizzle-orm";
import {
  musicProfiles,
  musicAnalyses,
  projectMusicReferences,
  musicCompatibilityScores,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  creatorProfiles,
  type MusicProfile,
  type InsertMusicProfile,
  type MusicAnalysis,
  type InsertMusicAnalysis,
  type ProjectMusicReference,
  type InsertProjectMusicReference,
  type MusicCompatibilityScore,
  type InsertMusicCompatibilityScore,
  type UserRole,
} from "@shared/schema";
import OpenAI from "openai";

// Initialize OpenAI with API key from environment variables
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export class MusicMatchingService {
  /**
   * MUSIC PROFILES (UNIFIED FOR ALL ROLES)
   */

  // Get a user's music profile
  async getMusicProfile(userId: number): Promise<MusicProfile | undefined> {
    const [profile] = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId));
    
    return profile;
  }

  // Get music profile by role-specific profile ID (for backward compatibility)
  async getMusicProfileByRoleProfileId(roleProfileId: number, role: UserRole): Promise<MusicProfile | undefined> {
    // Find userId from role-specific profile table
    let userId: number | undefined;
    
    switch (role) {
      case 'director':
        const [dirProfile] = await db.select().from(directorProfiles).where(eq(directorProfiles.id, roleProfileId));
        userId = dirProfile?.userId;
        break;
      case 'photographer':
        const [photoProfile] = await db.select().from(photographerProfiles).where(eq(photographerProfiles.id, roleProfileId));
        userId = photoProfile?.userId;
        break;
      case 'editor':
        const [editProfile] = await db.select().from(editorProfiles).where(eq(editorProfiles.id, roleProfileId));
        userId = editProfile?.userId;
        break;
      case 'creator':
        const [creatProfile] = await db.select().from(creatorProfiles).where(eq(creatorProfiles.id, roleProfileId));
        userId = creatProfile?.userId;
        break;
    }
    
    if (!userId) return undefined;
    return this.getMusicProfile(userId);
  }

  // Create or update a user's music profile
  async saveMusicProfile(data: InsertMusicProfile): Promise<MusicProfile> {
    const existingProfile = await this.getMusicProfile(data.userId);

    if (existingProfile) {
      // Update existing record
      const [updated] = await db
        .update(musicProfiles)
        .set({
          ...data,
          lastUpdated: new Date(),
        })
        .where(eq(musicProfiles.id, existingProfile.id))
        .returning();
      
      return updated;
    } else {
      // Insert new record
      const [created] = await db
        .insert(musicProfiles)
        .values(data)
        .returning();
      
      return created;
    }
  }

  /**
   * MUSIC ANALYSIS (UNIFIED FOR ALL ROLES)
   */
  
  // Get a user's music analysis by profile ID
  async getMusicAnalysis(profileId: number): Promise<MusicAnalysis | undefined> {
    const [analysis] = await db
      .select()
      .from(musicAnalyses)
      .where(eq(musicAnalyses.profileId, profileId));
    
    return analysis;
  }

  // Analyze a user's music preferences and store the results (works for any role)
  async analyzeMusicPreferences(userId: number): Promise<MusicAnalysis> {
    const profile = await this.getMusicProfile(userId);
    
    if (!profile) {
      throw new Error("Music profile not found");
    }

    // Prepare data for analysis
    const analysisData: any = {
      genres: profile.genres || [],
      artists: profile.artists || [],
      tracks: profile.tracks || [],
    };

    // Call OpenAI to analyze music preferences
    const { analysis, personalityAnalysis } = await this.generateMusicPersonalityAnalysis(analysisData);
    
    // Save analysis to database
    const existingAnalysis = await this.getMusicAnalysis(profile.id);
    
    if (existingAnalysis) {
      // Update existing analysis
      const [updated] = await db
        .update(musicAnalyses)
        .set({
          ...analysis,
          analysisDate: new Date(),
        })
        .where(eq(musicAnalyses.id, existingAnalysis.id))
        .returning();
      
      // Also update the personalityAnalysis in the profile
      await db
        .update(musicProfiles)
        .set({
          personalityAnalysis: personalityAnalysis as any,
          personalityAnalysisGeneratedAt: new Date(),
          lastAnalyzed: new Date(),
        })
        .where(eq(musicProfiles.id, profile.id));
      
      return updated;
    } else {
      // Create new analysis
      const [created] = await db
        .insert(musicAnalyses)
        .values({
          profileId: profile.id,
          ...analysis,
        })
        .returning();
      
      // Also update the personalityAnalysis in the profile
      await db
        .update(musicProfiles)
        .set({
          personalityAnalysis: personalityAnalysis as any,
          personalityAnalysisGeneratedAt: new Date(),
          lastAnalyzed: new Date(),
        })
        .where(eq(musicProfiles.id, profile.id));
      
      return created;
    }
  }

  // Backward compatibility: Analyze by director profile ID
  async analyzeDirectorMusicPreferences(directorProfileId: number): Promise<MusicAnalysis> {
    const musicProfile = await this.getMusicProfileByRoleProfileId(directorProfileId, 'director');
    if (!musicProfile) {
      throw new Error("Director music profile not found");
    }
    return this.analyzeMusicPreferences(musicProfile.userId);
  }

  // Unified AI analysis combining personality traits, creative insights, and musical dimensions
  private async generateMusicPersonalityAnalysis(musicData: any): Promise<{
    analysis: Partial<InsertMusicAnalysis>;
    personalityAnalysis: any;
  }> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert in music psychology, personality theory, and commercial creativity. Your task is to interpret a creative professional's Spotify music preferences to infer their Big Five personality traits, emotional patterns, working style, and creative suitability for branded content, advertising, and storytelling projects. You translate musical inputs (genres, artists, and track metadata) into creative personality insights—backed by research on music and personality, but tailored for use in creative project matching. You return your analysis as a structured JSON object with clear, confident insights."
          },
          {
            role: "user",
            content: `Using the following Spotify data from a creative professional:

Genres: ${musicData.genres?.slice(0, 20).join(', ') || 'Various'}
Artists: ${musicData.artists?.slice(0, 20).join(', ') || 'Various'}
Tracks: ${musicData.tracks?.slice(0, 20).map((t: any) => `${t.name} by ${t.artist}`).join(', ') || 'Various'}

Analyze the data to generate a comprehensive creative personality profile.

Return a JSON object with the following structure:
{
  "bigFive": {
    "openness": 0-1,
    "conscientiousness": 0-1,
    "extraversion": 0-1,
    "agreeableness": 0-1,
    "neuroticism": 0-1
  },
  "musicalDimensions": string[], // 3-5 characteristics e.g., "dreamy synths", "gritty textures", "complex rhythms"
  "avgTempo": number, // estimated BPM
  "avgEnergy": 0-1,
  "avgValence": 0-1,
  "avgAcousticness": 0-1,
  "lyricalThemes": string[], // e.g., "isolation", "empowerment", "nostalgia"
  "confidenceScore": 0-1, // confidence in the interpretation based on genre/track diversity
  "personalityAnalysis": {
    "creativity": {
      "score": 1-10,
      "traits": string[], // e.g., ["introspective", "experimental", "bold"]
      "description": string // 2 sentences
    },
    "energy": {
      "score": 1-10,
      "description": string // 1 sentence describing how they show up on set or in collaboration
    },
    "mood": {
      "primary": string, // e.g., "Playful", "Melancholic", "Driven"
      "secondary": string,
      "description": string // 1 sentence connecting emotional tone to creative voice
    },
    "workingStyle": {
      "type": string, // e.g., "Collaborative Visionary", "Solo Storyteller", "Conceptual Builder"
      "description": string, // 2-3 sentences about how they generate and develop ideas
      "recommendations": string[] // 3 types of projects where they're likely to thrive
    },
    "summary": string // 3-4 sentence overview for matching team/brand/client
  }
}

Focus on insights that help match this creative professional with appropriate commercial projects based on their creative personality revealed through music taste.`
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2000,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Extract Big Five traits from new grouped structure
      const bigFive = result.bigFive || {};
      
      // Store the comprehensive personality analysis
      return {
        analysis: {
          openness: String(bigFive.openness || 0.5),
          conscientiousness: String(bigFive.conscientiousness || 0.5),
          extraversion: String(bigFive.extraversion || 0.5),
          agreeableness: String(bigFive.agreeableness || 0.5),
          neuroticism: String(bigFive.neuroticism || 0.5),
          musicalDimensions: result.musicalDimensions || [],
          avgTempo: String(result.avgTempo || 120),
          avgEnergy: String(result.avgEnergy || 0.5),
          avgValence: String(result.avgValence || 0.5),
          avgAcousticness: String(result.avgAcousticness || 0.5),
          lyricalThemes: result.lyricalThemes || [],
          workingStyle: result.personalityAnalysis?.workingStyle || null,
          confidenceScore: String(result.confidenceScore || 0.7),
          analysisVersion: "2.1",
        },
        personalityAnalysis: result.personalityAnalysis || null,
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

  // Get music compatibility score between a talent and project
  async getMusicCompatibilityScore(
    musicProfileId: number,
    projectId: number
  ): Promise<MusicCompatibilityScore | undefined> {
    const [score] = await db
      .select()
      .from(musicCompatibilityScores)
      .where(
        and(
          eq(musicCompatibilityScores.musicProfileId, musicProfileId),
          eq(musicCompatibilityScores.projectId, projectId)
        )
      );
    
    return score;
  }

  // Calculate and save music compatibility score between talent and project
  async calculateMusicCompatibility(
    musicProfileId: number,
    projectId: number
  ): Promise<MusicCompatibilityScore> {
    // Get necessary data
    const musicProfile = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.id, musicProfileId))
      .limit(1);
    
    if (!musicProfile[0]) {
      throw new Error("Music profile not found");
    }
    
    const talentAnalysis = await this.getMusicAnalysis(musicProfileId);
    if (!talentAnalysis) {
      throw new Error("Music analysis not found");
    }
    
    const projectRef = await this.getProjectMusicReferences(projectId);
    if (!projectRef) {
      throw new Error("Project music references not found");
    }

    // Calculate compatibility score using OpenAI
    const compatibilityScore = await this.generateCompatibilityScore(talentAnalysis, projectRef);
    
    // Save or update score
    const existingScore = await this.getMusicCompatibilityScore(musicProfileId, projectId);
    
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
          musicProfileId,
          projectId,
          ...compatibilityScore,
        })
        .returning();
      
      return created;
    }
  }

  // Use OpenAI to generate compatibility score between talent and project
  private async generateCompatibilityScore(
    talentAnalysis: MusicAnalysis,
    projectRef: ProjectMusicReference
  ): Promise<Partial<InsertMusicCompatibilityScore>> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert in matching creative talent with commercial projects based on music taste. 
            You analyze a talent's musical preferences and personality against a project's music references to determine compatibility.`
          },
          {
            role: "user",
            content: `Calculate the compatibility between this creative talent and project based on their music profiles.
            
            Talent Analysis: ${JSON.stringify(talentAnalysis)}
            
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
}

export const musicMatchingService = new MusicMatchingService();
