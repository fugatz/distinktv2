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
    const analysis = await this.generateMusicPersonalityAnalysis(analysisData);
    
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
          personalityAnalysis: analysis.personalityAnalysis as any,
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
          workingStyle: analysis.workingStyle,
          confidenceScore: analysis.confidenceScore,
          analysisVersion: analysis.analysisVersion,
          analysisDate: new Date(),
        })
        .returning();
      
      // Also update the personalityAnalysis in the profile
      await db
        .update(musicProfiles)
        .set({
          personalityAnalysis: analysis.personalityAnalysis as any,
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
  private async generateMusicPersonalityAnalysis(musicData: any): Promise<Partial<InsertMusicAnalysis>> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are an expert in music psychology and creative personality analysis. You analyze music preferences to determine Big Five personality traits, creative working style, and musical dimensions that help match creative talent with commercial projects."
          },
          {
            role: "user",
            content: `Analyze these music preferences from a creative professional to generate a comprehensive personality and creative profile:

Genres: ${musicData.genres?.slice(0, 20).join(', ') || 'Various'}
Artists: ${musicData.artists?.slice(0, 20).join(', ') || 'Various'}  
Tracks: ${musicData.tracks?.slice(0, 20).map((t: any) => `${t.name} by ${t.artist}`).join(', ') || 'Various'}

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
    "mood": {
      "primary": string (e.g., "Optimistic", "Reflective"),
      "secondary": string,
      "description": string (1 sentence)
    },
    "workingStyle": {
      "type": string (e.g., "Collaborative Creative", "Independent Visionary"),
      "description": string (2 sentences),
      "recommendations": string[] (3 project types they'd excel at)
    },
    "summary": string (3-4 sentences on their creative personality for matching)
  },
  "workingStyle": {
    "type": string,
    "description": string,
    "recommendations": string[],
    "creativeSummary": string
  }
}

Focus on insights that help match this creative professional with appropriate commercial projects based on their creative personality revealed through music taste.`
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2000,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      // Store the comprehensive personality analysis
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
        workingStyle: result.workingStyle || null,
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
