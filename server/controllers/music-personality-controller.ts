import { Request, Response } from 'express';
import { db } from '../db';
import { musicProfiles, users } from '../../shared/schema';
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
        spotifyConnected: musicProfiles.spotifyConnected,
        spotifyUserId: musicProfiles.spotifyUserId
      })
      .from(users)
      .innerJoin(musicProfiles, eq(users.id, musicProfiles.userId))
      .where(eq(musicProfiles.role, 'director'));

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

    // Check for existing personality analysis in music profile
    const [musicProfile] = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId))
      .limit(1);

    if (musicProfile?.personalityAnalysis && musicProfile.personalityAnalysisGeneratedAt) {
      console.log(`✅ Found existing analysis from ${musicProfile.personalityAnalysisGeneratedAt}`);
      
      // Return the stored analysis with user info
      const existingAnalysis = {
        userId: user.id,
        userName: user.name || user.email || `User ${user.id}`,
        ...(musicProfile.personalityAnalysis as any)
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

    // Get music profile
    const [musicProfile] = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId))
      .limit(1);

    if (!musicProfile || !musicProfile.spotifyConnected) {
      return res.status(400).json({ error: 'Spotify not connected or no music data available' });
    }

    // Use the unified music matching service to generate analysis
    const analysis = await musicMatchingService.analyzeMusicPreferences(userId);

    // Get the updated music profile with personality data
    const [updatedMusicProfile] = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId))
      .limit(1);

    if (!updatedMusicProfile?.personalityAnalysis) {
      return res.status(500).json({ error: 'Failed to generate personality analysis' });
    }

    // Return formatted response matching the expected interface
    const personalityData = updatedMusicProfile.personalityAnalysis as any;
    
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
      mood: personalityData.mood || {
        primary: "Balanced",
        secondary: "Optimistic",
        description: "Diverse emotional range"
      },
      genres: {
        top: updatedMusicProfile.genres?.slice(0, 5) || [],
        analysis: updatedMusicProfile.genres?.join(', ') || "Diverse musical interests"
      },
      workingStyle: personalityData.workingStyle || {
        type: "Creative Professional",
        description: "Adaptable working style",
        recommendations: ["Brand storytelling", "Creative campaigns", "Visual narratives"]
      },
      summary: personalityData.summary || `${user.name} demonstrates a creative personality with diverse musical interests.`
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