import { Request, Response } from 'express';
import { db } from '../db.js';
import { eq, desc, and } from 'drizzle-orm';
import { creatorProfiles, users, projects, creatorProjectMatches } from '../../shared/schema.js';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Configuration for JSON mode support
const AI_CONFIG = {
  MODEL: "gpt-5", // Supports JSON mode - newest OpenAI model released August 7, 2025
  TEMPERATURE: 0.3,
  MAX_TOKENS: 2000,
} as const;

/**
 * Simple Creator AI Matching Controller
 * Implements basic AI matching functionality for creators
 */

interface SimpleCreatorData {
  id: number;
  name: string;
  email: string;
  bio: string;
  location: string;
  followerCount: number;
  engagementRate: number;
}

interface SimpleMatchResult {
  creatorId: number;
  matchScore: number;
  matchReason: string;
  predictedEngagement: number;
  riskFactors: string[];
}

/**
 * Get simple creator data for AI matching using raw SQL
 */
async function getSimpleCreatorData(): Promise<SimpleCreatorData[]> {
  try {
    // Test database connection first
    console.log('🔍 Testing creator data query...');
    
    const result = await db.execute(`
      SELECT 
        cp.id,
        u.name,
        u.email,
        cp.bio,
        cp.location,
        cp.total_followers,
        cp.avg_engagement_rate
      FROM creator_profiles cp
      JOIN users u ON cp.user_id = u.id
      LIMIT 10
    `);

    console.log(`📊 Query returned ${result.rows.length} creators`);
    
    if (result.rows.length > 0) {
      console.log('📋 First creator:', result.rows[0]);
    }

    return result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio || '',
      location: row.location || '',
      followerCount: row.total_followers || 0,
      engagementRate: parseFloat(row.avg_engagement_rate?.toString() || '0')
    }));
  } catch (error) {
    console.error('Error fetching simple creator data:', error);
    return [];
  }
}

/**
 * Get simple project data using raw SQL
 */
async function getSimpleProjectData(projectId: number) {
  try {
    const result = await db.execute(`
      SELECT 
        id,
        title,
        description,
        budget_min,
        budget_max,
        project_type,
        location
      FROM projects
      WHERE id = ${projectId}
      LIMIT 1
    `);

    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      budgetMin: row.budget_min,
      budgetMax: row.budget_max,
      projectType: row.project_type,
      location: row.location
    };
  } catch (error) {
    console.error('Error fetching simple project data:', error);
    return null;
  }
}

/**
 * Generate AI matches using simple prompt
 */
async function generateSimpleMatches(projectData: any, creators: SimpleCreatorData[], limit: number = 3): Promise<SimpleMatchResult[]> {
  if (creators.length === 0) {
    console.log('No creators available for matching');
    return [];
  }

  const systemPrompt = `You are a professional talent matching assistant. Analyze the project and creators to find the best matches. Return only valid JSON with no extra text.`;

  const userPrompt = `
PROJECT: ${projectData.title}
DESCRIPTION: ${projectData.description}
BUDGET: $${projectData.budgetMin || 0} - $${projectData.budgetMax || 0}
TYPE: ${projectData.projectType || 'General'}
LOCATION: ${projectData.location || 'Various'}

CREATORS:
${creators.map(c => `ID: ${c.id}, Name: ${c.name}, Bio: ${c.bio}, Location: ${c.location}, Followers: ${c.followerCount}, Engagement: ${c.engagementRate}%`).join('\n')}

Return JSON format:
{
  "matches": [
    {
      "creatorId": ${creators[0]?.id || 1},
      "matchScore": 85,
      "matchReason": "Strong content alignment",
      "predictedEngagement": 1500,
      "riskFactors": ["timeline", "budget"]
    }
  ]
}

Use only these creator IDs: ${creators.map(c => c.id).join(', ')}
Return top ${limit} matches.`;

  try {
    const response = await openai.chat.completions.create({
      model: AI_CONFIG.MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: AI_CONFIG.TEMPERATURE,
      max_tokens: AI_CONFIG.MAX_TOKENS,
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content || '';
    console.log('AI Response preview:', content.substring(0, 150) + '...');

    const result = JSON.parse(content);
    return result.matches || [];
  } catch (error) {
    console.error('AI matching error:', error);
    return [];
  }
}

/**
 * Main endpoint: Generate creator matches
 */
export async function generateCreatorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 3, regenerate = false } = req.body;

    console.log(`🎯 Starting simple creator matching for project ${projectId}`);

    // Get project data
    const projectData = await getSimpleProjectData(parseInt(projectId));
    if (!projectData) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check for existing matches
    if (!regenerate) {
      const existingMatches = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, parseInt(projectId)))
        .limit(limit);

      if (existingMatches.length > 0) {
        console.log(`Found ${existingMatches.length} existing matches`);
        return res.json({
          message: 'Existing matches found',
          matches: existingMatches,
          count: existingMatches.length,
          type: 'existing'
        });
      }
    }

    // Get creators
    const creators = await getSimpleCreatorData();
    console.log(`Found ${creators.length} creators for matching`);

    if (creators.length === 0) {
      return res.json({
        message: 'No creators available for matching',
        matches: [],
        count: 0,
        type: 'no_creators'
      });
    }

    // Generate AI matches
    const aiMatches = await generateSimpleMatches(projectData, creators, limit);
    console.log(`AI generated ${aiMatches.length} matches`);

    if (aiMatches.length === 0) {
      return res.json({
        message: 'No suitable matches found',
        matches: [],
        count: 0,
        type: 'no_matches'
      });
    }

    // Save matches to database
    const savedMatches = [];
    for (const match of aiMatches) {
      try {
        const [created] = await db
          .insert(creatorProjectMatches)
          .values({
            creatorId: match.creatorId,
            projectId: parseInt(projectId),
            matchScore: Math.min(999.99, match.matchScore).toString(),
            matchReason: match.matchReason,
            aiAnalysis: JSON.stringify(match),
            matchStatus: 'pending',
            predictedEngagement: Math.min(999.99, match.predictedEngagement || 0).toString(),
            predictedReach: Math.min(999999, match.predictedEngagement || 0),
            riskFactors: match.riskFactors
          })
          .returning();

        savedMatches.push(created);
        console.log(`✅ Saved match: Creator ${match.creatorId}, Score: ${match.matchScore}`);
      } catch (error) {
        console.error(`Error saving match for creator ${match.creatorId}:`, error);
      }
    }

    res.json({
      message: 'AI matches generated successfully',
      matches: savedMatches,
      count: savedMatches.length,
      type: 'ai_generated'
    });

  } catch (error) {
    console.error('Error in generateCreatorMatches:', error);
    res.status(500).json({ 
      error: 'Failed to generate matches',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get matches for a project
 */
export async function getCreatorMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 10 } = req.query;

    const matches = await db
      .select()
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId)))
      .orderBy(desc(creatorProjectMatches.matchScore))
      .limit(parseInt(limit as string));

    res.json({
      matches,
      count: matches.length
    });

  } catch (error) {
    console.error('Error fetching creator matches:', error);
    res.status(500).json({ 
      error: 'Failed to fetch matches',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Update match status
 */
export async function updateMatchStatus(req: Request, res: Response) {
  try {
    const { matchId } = req.params;
    const { status } = req.body;

    const [updated] = await db
      .update(creatorProjectMatches)
      .set({ matchStatus: status })
      .where(eq(creatorProjectMatches.id, parseInt(matchId)))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Match not found' });
    }

    res.json({ message: 'Match status updated', match: updated });

  } catch (error) {
    console.error('Error updating match status:', error);
    res.status(500).json({ 
      error: 'Failed to update match status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}