import { Request, Response } from 'express';
import { db } from '../db';
import { directorProfiles, directorMusicPreferences, users } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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

    // Get user info (this is the users table ID, NOT Spotify ID)
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      console.log(`❌ User not found for ID: ${userId}`);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`✅ Found user: ${user.name || user.email} (ID: ${user.id})`);

    // Get director profile (linked by users.id = directorProfiles.userId)
    const [directorProfile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId))
      .limit(1);

    if (!directorProfile) {
      console.log(`❌ Director profile not found for user ID: ${userId}`);
      return res.status(404).json({ error: 'Director profile not found' });
    }

    console.log(`✅ Found director profile: ${directorProfile.id} for user ${userId}`);

    // Get music preferences (linked by directorProfiles.id = directorMusicPreferences.directorId)
    const [musicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorProfile.id))
      .limit(1);

    if (!musicPrefs) {
      console.log(`❌ No music preferences found for director ID: ${directorProfile.id}`);
      return res.status(400).json({ error: 'No music preferences found for this director' });
    }

    if (!musicPrefs.spotifyConnected) {
      console.log(`❌ Spotify not connected for director ID: ${directorProfile.id}`);
      return res.status(400).json({ error: 'Director has not connected Spotify' });
    }

    console.log(`✅ Found music preferences - Spotify User ID: ${musicPrefs.spotifyUserId}, Connected: ${musicPrefs.spotifyConnected}`);

    // Generate AI analysis using OpenAI
    const analysisPrompt = `Analyze this director's music personality based on their Spotify preferences and generate a comprehensive creative personality profile.

Director: ${user.name}
Spotify User ID: ${musicPrefs.spotifyUserId}
Genres: ${musicPrefs.genres?.join(', ') || 'Various'}
Artists: ${musicPrefs.artists?.join(', ') || 'Various'}

Generate a detailed personality analysis in JSON format with these exact fields:
{
  "creativity": {
    "score": (number 1-10),
    "traits": ["trait1", "trait2", "trait3"],
    "description": "detailed description"
  },
  "energy": {
    "score": (number 1-10),
    "description": "energy level description"
  },
  "mood": {
    "primary": "primary mood",
    "secondary": "secondary mood", 
    "description": "mood analysis"
  },
  "genres": {
    "top": ["genre1", "genre2", "genre3"],
    "analysis": "genre analysis"
  },
  "workingStyle": {
    "type": "working style type",
    "description": "working style description",
    "recommendations": ["rec1", "rec2", "rec3"]
  },
  "summary": "comprehensive personality summary"
}

Focus on creative traits, working preferences, energy levels, and project recommendations that would help match this director with appropriate commercial projects.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are an expert in music psychology and creative personality analysis. Generate detailed, professional insights based on music preferences."
        },
        {
          role: "user",
          content: analysisPrompt
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 1500,
    });

    const aiAnalysis = JSON.parse(completion.choices[0].message.content || '{}');

    // Construct the final analysis response
    const personalityAnalysis: PersonalityAnalysis = {
      userId: user.id,
      userName: user.name || user.email || `User ${user.id}`,
      creativity: aiAnalysis.creativity || {
        score: 7,
        traits: ["Innovative", "Experimental", "Original"],
        description: "Shows strong creative tendencies through music choices"
      },
      energy: aiAnalysis.energy || {
        score: 6,
        description: "Moderate energy level with varied intensity preferences"
      },
      mood: aiAnalysis.mood || {
        primary: "Contemplative",
        secondary: "Optimistic",
        description: "Balanced emotional range with introspective tendencies"
      },
      genres: aiAnalysis.genres || {
        top: musicPrefs.genres?.slice(0, 5) || ["Alternative", "Indie", "Electronic"],
        analysis: "Diverse musical taste reflecting creative versatility"
      },
      workingStyle: aiAnalysis.workingStyle || {
        type: "Collaborative Creative",
        description: "Works well in team environments while maintaining creative vision",
        recommendations: [
          "Suited for brand storytelling projects",
          "Excellent for conceptual campaigns",
          "Ideal for projects requiring creative innovation"
        ]
      },
      summary: aiAnalysis.summary || `${user.name} demonstrates a creative personality with diverse musical interests, suggesting adaptability and innovative thinking that would be valuable for commercial direction projects.`
    };

    console.log(`🎵 Generated music personality analysis for ${user.name}`);
    
    res.status(200).json(personalityAnalysis);
    
  } catch (error) {
    console.error('❌ Error generating music personality analysis:', error);
    res.status(500).json({ 
      error: 'Failed to generate personality analysis',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}