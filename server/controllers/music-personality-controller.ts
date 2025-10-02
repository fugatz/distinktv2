import { Request, Response } from 'express';
import { db } from '../db';
import { directorProfiles, directorMusicPreferences, directorMusicAnalysis, users } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { musicMatchingService } from '../services/music-matching-service';

interface PersonalityAnalysis {
  userId: number;
  userName: string;
  creativity: {
    score: number;
    traits: string[];
    description: string;
  };
  energy: {
    score: number;
    description: string;
  };
  mood: {
    primary: string;
    secondary: string;
    description: string;
  };
  genres: {
    top: string[];
    analysis: string;
  };
  workingStyle: {
    type: string;
    description: string;
    recommendations: string[];
  };
  summary: string;
}

export async function getAllDirectorsWithSpotify(req: Request, res: Response) {
  try {
    const directorsWithSpotify = await db
      .select({
        userId: users.id,
        userName: users.name,
        spotifyConnected: directorProfiles.spotifyConnected,
        spotifyUserId: directorProfiles.spotifyUsername
      })
      .from(users)
      .innerJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(eq(users.role, 'director'));

    res.json(directorsWithSpotify);
  } catch (error) {
    console.error('Error fetching directors with Spotify:', error);
    res.status(500).json({ error: 'Failed to fetch directors' });
  }
}

export async function getExistingPersonalityAnalysis(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    
    if (!userId || isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    console.log(`🔍 Checking for existing analysis for user ID: ${userId}`);

    // Get user info
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get director profile
    const [directorProfile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId))
      .limit(1);

    if (!directorProfile) {
      return res.status(404).json({ error: 'Director profile not found' });
    }

    // Check for existing personality analysis in database
    const [musicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorProfile.id))
      .limit(1);

    if (musicPrefs?.personalityAnalysis && musicPrefs.personalityAnalysisGeneratedAt) {
      console.log(`✅ Found existing analysis from ${musicPrefs.personalityAnalysisGeneratedAt}`);
      
      // Return the stored analysis with user info
      const existingAnalysis = {
        userId: user.id,
        userName: user.name || user.email || `User ${user.id}`,
        ...(musicPrefs.personalityAnalysis as any)
      };
      
      return res.json(existingAnalysis);
    }

    // No existing analysis found
    console.log(`❌ No existing analysis found for user ${userId}`);
    return res.status(404).json({ error: 'No existing analysis found' });

  } catch (error) {
    console.error('❌ Error checking existing analysis:', error);
    return res.status(500).json({ error: 'Failed to check existing analysis' });
  }
}

export async function generateMusicPersonalityAnalysis(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    
    if (!userId || isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    console.log(`🎵 Starting music personality analysis for user ID: ${userId}`);

    // Get user info
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get director profile
    const [directorProfile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId))
      .limit(1);

    if (!directorProfile) {
      return res.status(404).json({ error: 'Director profile not found' });
    }

    // Get music preferences
    const [musicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorProfile.id))
      .limit(1);

    if (!musicPrefs || !musicPrefs.spotifyConnected) {
      return res.status(400).json({ error: 'Spotify not connected or no music data available' });
    }

    // Use the unified music matching service to generate analysis
    const analysis = await musicMatchingService.analyzeDirectorMusicPreferences(directorProfile.id);

    // Get the updated music preferences with personality data
    const [updatedMusicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorProfile.id))
      .limit(1);

    if (!updatedMusicPrefs?.personalityAnalysis) {
      return res.status(500).json({ error: 'Failed to generate personality analysis' });
    }

    // Return formatted response matching the expected interface
    const personalityData = updatedMusicPrefs.personalityAnalysis as any;
    
    const personalityAnalysis: PersonalityAnalysis = {
      userId: user.id,
      userName: user.name || user.email || `User ${user.id}`,
      creativity: personalityData.creativity || {
        score: 7,
        traits: ["Creative", "Innovative", "Original"],
        description: "Shows creative tendencies through music choices"
      },
      energy: personalityData.energy || {
        score: 6,
        description: "Balanced energy level"
      },
      mood: {
        primary: "Balanced",
        secondary: "Optimistic",
        description: personalityData.creativeSummary || "Diverse emotional range"
      },
      genres: {
        top: updatedMusicPrefs.genres?.slice(0, 5) || [],
        analysis: updatedMusicPrefs.genres?.join(', ') || "Diverse musical interests"
      },
      workingStyle: personalityData.workingStyle || {
        type: "Creative Professional",
        description: "Adaptable working style",
        recommendations: ["Brand storytelling", "Creative campaigns", "Visual narratives"]
      },
      summary: personalityData.creativeSummary || `${user.name} demonstrates a creative personality with diverse musical interests.`
    };

    console.log(`✅ Generated music personality analysis for ${user.name}`);
    
    res.status(200).json(personalityAnalysis);
    
  } catch (error) {
    console.error('❌ Error generating music personality analysis:', error);
    res.status(500).json({ 
      error: 'Failed to generate personality analysis',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}