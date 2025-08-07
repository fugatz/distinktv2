import { Request, Response } from "express";
import { db } from "../db";
import { eq, and, desc, inArray } from "drizzle-orm";
import { 
  creatorProjectMatches, 
  creatorProfiles, 
  projects, 
  users,
  projectMetrics,
  aiMatchingResults
} from "@shared/schema";
import { storage } from "../storage";
import OpenAI from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface CreatorMatchingData {
  creatorId: number;
  name: string;
  email: string;
  bio: string;
  specialties: string[];
  location: string;
  followerCount: number;
  engagementRate: number;
  avgViewsPerPost: number;
  contentStyle: string;
  workingStyle: string;
  languages: string[];
  preferredBrands: string[];
  ratePer1000Views: number;
  ratePerPost: number;
  turnaroundTime: number;
  portfolioHighlights: string[];
  recentWork: string[];
  brandCollaborations: string[];
  audienceDemographics: any;
  platformStats: any;
}

interface ProjectMatchingData {
  projectId: number;
  title: string;
  description: string;
  industry: string;
  targetAudience: string;
  campaignType: string;
  budget: number;
  timeline: string;
  deliverables: string[];
  brandValues: string[];
  contentRequirements: string[];
  preferredPlatforms: string[];
  kpiGoals: string[];
  additionalNotes: string;
  // Fields from actual database schema
  budgetMin?: number;
  budgetMax?: number;
  projectType?: string[];
  deadline?: Date;
  location?: string;
  brief?: string;
  background?: string;
  businessChallenge?: string;
  campaignObjectives?: string;
  keyInsights?: string;
  campaignProposition?: string;
  toneAndManner?: string;
  timing?: string;
  measurementCriteria?: string;
  additionalConsiderations?: string;
}

interface AIMatchResult {
  creatorId: number;
  matchScore: number;
  matchReason: string;
  aiAnalysis: {
    creativeFit: number;
    audienceAlignment: number;
    brandCompatibility: number;
    deliveryCapability: number;
    budgetCompatibility: number;
    availabilityMatch: number;
    strengths: string[];
    concerns: string[];
    recommendations: string[];
  };
  predictedEngagement: number;
  predictedReach: number;
  riskFactors: string[];
  confidenceLevel: "high" | "medium" | "low";
}

/**
 * Get creator data suitable for AI matching
 */
async function getCreatorMatchingData(creatorId: number): Promise<CreatorMatchingData | null> {
  try {
    // Simplified approach - get basic creator and user info
    const creator = await db
      .select({
        id: creatorProfiles.id,
        userId: creatorProfiles.userId,
        bio: creatorProfiles.bio,
        location: creatorProfiles.location,
        followerCount: creatorProfiles.followerCount,
        engagementRate: creatorProfiles.engagementRate
      })
      .from(creatorProfiles)
      .where(eq(creatorProfiles.id, creatorId))
      .limit(1);

    if (!creator[0]) return null;

    const user = await db
      .select({
        name: users.name,
        email: users.email
      })
      .from(users)
      .where(eq(users.id, creator[0].userId))
      .limit(1);

    if (!user[0]) return null;

    return {
      creatorId: creator[0].id,
      name: user[0].name,
      email: user[0].email,
      bio: creator[0].bio || "",
      specialties: [], // Default empty array
      location: creator[0].location || "",
      followerCount: creator[0].followerCount || 0,
      engagementRate: parseFloat(creator[0].engagementRate?.toString() || "0"),
      avgViewsPerPost: 1000, // Default value
      contentStyle: "General", // Default value
      workingStyle: "Flexible", // Default value
      languages: ["English"], // Default value
      preferredBrands: [], // Default empty array
      ratePer1000Views: 100, // Default rate
      ratePerPost: 500, // Default rate
      turnaroundTime: 7, // Default 7 days
      portfolioHighlights: [], // Default empty array
      recentWork: [], // Default empty array
      brandCollaborations: [], // Default empty array
      audienceDemographics: {}, // Default empty object
      platformStats: {} // Default empty object
    };
  } catch (error) {
    console.error("Error fetching creator matching data:", error);
    return null;
  }
}

/**
 * Get project data suitable for AI matching
 */
async function getProjectMatchingData(projectId: number): Promise<ProjectMatchingData | null> {
  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) return null;

    // Convert actual database fields to matching format
    const budget = project.budgetMin || project.budgetMax || 0;
    const budgetRange = project.budgetMin && project.budgetMax ? 
      `$${project.budgetMin} - $${project.budgetMax}` : 
      `$${budget}`;

    return {
      projectId: project.id,
      title: project.title,
      description: project.description || "",
      industry: "Commercial", // Default for now
      targetAudience: project.targetAudience || "",
      campaignType: project.projectType?.[0] || "General",
      budget: budget,
      timeline: project.timing || project.deadline?.toISOString() || "",
      deliverables: project.deliverables || [],
      brandValues: [],
      contentRequirements: [],
      preferredPlatforms: [],
      kpiGoals: [],
      additionalNotes: project.additionalConsiderations || "",
      // Include actual database fields
      budgetMin: project.budgetMin,
      budgetMax: project.budgetMax,
      projectType: project.projectType,
      deadline: project.deadline,
      location: project.location,
      brief: project.brief,
      background: project.background,
      businessChallenge: project.businessChallenge,
      campaignObjectives: project.campaignObjectives,
      keyInsights: project.keyInsights,
      campaignProposition: project.campaignProposition,
      toneAndManner: project.toneAndManner,
      timing: project.timing,
      measurementCriteria: project.measurementCriteria,
      additionalConsiderations: project.additionalConsiderations
    };
  } catch (error) {
    console.error("Error fetching project matching data:", error);
    return null;
  }
}

/**
 * Use AI to generate creator matches for a project
 */
async function generateCreatorMatches(
  projectData: ProjectMatchingData,
  creators: CreatorMatchingData[],
  options: { limit?: number } = {}
): Promise<AIMatchResult[]> {
  const { limit = 10 } = options;

  const systemPrompt = `You are an expert AI assistant specializing in matching creators with brand projects. 
  Your task is to analyze a project brief and a list of creators to find the best matches.
  
  Consider these factors:
  1. Creative fit (content style, specialties, portfolio)
  2. Audience alignment (demographics, interests, engagement)
  3. Brand compatibility (values, previous collaborations)
  4. Delivery capability (turnaround time, workload)
  5. Budget compatibility (rates vs budget)
  6. Availability and logistics
  
  IMPORTANT: Return ONLY valid JSON in the exact format requested, with no additional text, explanations, or apologies.`;

  const userPrompt = `
  PROJECT BRIEF:
  Title: ${projectData.title}
  Description: ${projectData.description}
  Industry: ${projectData.industry}
  Target Audience: ${projectData.targetAudience}
  Campaign Type: ${projectData.campaignType}
  Budget: $${projectData.budget}
  Timeline: ${projectData.timeline}
  Location: ${projectData.location || "Not specified"}
  Brief: ${projectData.brief || "Not provided"}
  Background: ${projectData.background || "Not provided"}
  Business Challenge: ${projectData.businessChallenge || "Not specified"}
  Campaign Objectives: ${projectData.campaignObjectives || "Not specified"}
  Key Insights: ${projectData.keyInsights || "Not specified"}
  Campaign Proposition: ${projectData.campaignProposition || "Not specified"}
  Tone and Manner: ${projectData.toneAndManner || "Not specified"}
  Measurement Criteria: ${projectData.measurementCriteria || "Not specified"}
  Additional Considerations: ${projectData.additionalConsiderations || "Not specified"}

  AVAILABLE CREATORS:
  ${creators.map(creator => `
  Creator ID: ${creator.creatorId}
  Name: ${creator.name}
  Bio: ${creator.bio}
  Specialties: ${creator.specialties.join(", ")}
  Location: ${creator.location}
  Followers: ${creator.followerCount}
  Engagement Rate: ${creator.engagementRate}%
  Content Style: ${creator.contentStyle}
  Working Style: ${creator.workingStyle}
  Languages: ${creator.languages.join(", ")}
  Rate per 1000 views: $${creator.ratePer1000Views}
  Rate per post: $${creator.ratePerPost}
  Turnaround Time: ${creator.turnaroundTime} days
  Recent Work: ${creator.recentWork.join(", ")}
  Brand Collaborations: ${creator.brandCollaborations.join(", ")}
  `).join("\n")}

  Please analyze each creator and provide a JSON response with the following structure:
  {
    "matches": [
      {
        "creatorId": number,
        "matchScore": number (0-100),
        "matchReason": "Brief explanation of why this creator is a good match",
        "aiAnalysis": {
          "creativeFit": number (0-100),
          "audienceAlignment": number (0-100),
          "brandCompatibility": number (0-100),
          "deliveryCapability": number (0-100),
          "budgetCompatibility": number (0-100),
          "availabilityMatch": number (0-100),
          "strengths": ["strength1", "strength2", ...],
          "concerns": ["concern1", "concern2", ...],
          "recommendations": ["rec1", "rec2", ...]
        },
        "predictedEngagement": number (estimated engagement rate),
        "predictedReach": number (estimated reach),
        "riskFactors": ["risk1", "risk2", ...],
        "confidenceLevel": "high" | "medium" | "low"
      }
    ]
  }

  IMPORTANT: Use ONLY the Creator IDs from the list above (${creators.map(c => c.creatorId).join(', ')}). Do not create fictional IDs like 123, 456, 789.
  
  Return JSON format:
  {
    "matches": [
      {
        "creatorId": [USE REAL ID FROM LIST],
        "matchScore": [0-100],
        "matchReason": "[brief explanation]",
        "aiAnalysis": "[detailed analysis]",
        "predictedEngagement": [estimated number],
        "predictedReach": [estimated number],
        "riskFactors": ["factor1", "factor2"],
        "confidenceLevel": "high|medium|low"
      }
    ]
  }

  Return only the top ${limit} matches, sorted by matchScore (highest first).
  `;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 4000
    });

    const content = response.choices[0].message.content || "";
    console.log("🤖 AI Response:", content.substring(0, 200) + "...");
    
    // Try to parse JSON response
    try {
      const result = JSON.parse(content);
      return result.matches || [];
    } catch (parseError) {
      console.error("Error parsing AI JSON response:", parseError);
      console.log("Raw AI response:", content);
      return [];
    }
  } catch (error) {
    console.error("Error generating creator matches with AI:", error);
    return [];
  }
}

/**
 * Generate AI matches for a project
 */
export async function generateProjectMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 10, regenerate = false } = req.body;

    // Validate project exists
    const projectData = await getProjectMatchingData(parseInt(projectId));
    if (!projectData) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if we already have matches and don't want to regenerate
    if (!regenerate) {
      const existingMatches = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, parseInt(projectId)))
        .orderBy(desc(creatorProjectMatches.matchScore))
        .limit(limit);

      if (existingMatches.length > 0) {
        console.log(`✅ Returning ${existingMatches.length} existing matches for project ${projectId}`);
        return res.json({
          message: "Existing matches found",
          matches: existingMatches,
          count: existingMatches.length,
          type: "existing"
        });
      }
    }

    // Get available creators
    const allCreators = await db
      .select({
        id: creatorProfiles.id
      })
      .from(creatorProfiles)
      .limit(50); // Limit to 50 creators for performance

    console.log(`📊 Found ${allCreators.length} creator profiles in database`);

    // Get detailed creator data
    const creatorDataPromises = allCreators.map(creator => 
      getCreatorMatchingData(creator.id)
    );
    const creatorDataResults = await Promise.all(creatorDataPromises);
    const creatorData = creatorDataResults.filter(Boolean) as CreatorMatchingData[];

    console.log(`🎯 Generating AI matches for project "${projectData.title}" with ${creatorData.length} creators (${creatorDataResults.length - creatorData.length} failed to load)`);

    // Generate matches using AI
    const aiMatches = await generateCreatorMatches(projectData, creatorData, { limit });

    if (aiMatches.length === 0) {
      return res.json({
        message: "No suitable matches found",
        matches: [],
        count: 0,
        type: "ai_generated"
      });
    }

    // Save matches to database
    const savedMatches = [];
    for (const match of aiMatches) {
      try {
        // Check if match already exists
        const existing = await db
          .select()
          .from(creatorProjectMatches)
          .where(
            and(
              eq(creatorProjectMatches.creatorId, match.creatorId),
              eq(creatorProjectMatches.projectId, parseInt(projectId))
            )
          )
          .limit(1);

        if (existing.length > 0) {
          // Update existing match
          const [updated] = await db
            .update(creatorProjectMatches)
            .set({
              matchScore: match.matchScore.toString(),
              matchReason: match.matchReason,
              aiAnalysis: match.aiAnalysis,
              predictedEngagement: match.predictedEngagement.toString(),
              predictedReach: match.predictedReach,
              riskFactors: match.riskFactors,
              updatedAt: new Date()
            })
            .where(eq(creatorProjectMatches.id, existing[0].id))
            .returning();

          savedMatches.push(updated);
        } else {
          // Create new match (no unique constraint, so no conflict handling needed)
          const [created] = await db
            .insert(creatorProjectMatches)
            .values({
              creatorId: match.creatorId,
              projectId: parseInt(projectId),
              matchScore: match.matchScore.toString(),
              matchReason: match.matchReason,
              aiAnalysis: typeof match.aiAnalysis === 'object' ? JSON.stringify(match.aiAnalysis) : (match.aiAnalysis || ''),
              matchStatus: "pending",
              predictedEngagement: match.predictedEngagement?.toString() || "0",
              predictedReach: match.predictedReach || 0,
              riskFactors: Array.isArray(match.riskFactors) ? match.riskFactors : []
            })
            .returning();

          savedMatches.push(created);
        }
      } catch (error) {
        console.error(`Error saving match for creator ${match.creatorId}:`, error);
      }
    }

    // Update project metrics (skip for now due to constraint issues)
    // await db
    //   .insert(projectMetrics)
    //   .values({
    //     projectId: parseInt(projectId),
    //     aiMatchingDate: new Date(),
    //     totalDirectorsMatched: savedMatches.length
    //   })
    //   .onConflictDoUpdate({
    //     target: projectMetrics.projectId,
    //     set: {
    //       aiMatchingDate: new Date(),
    //       totalDirectorsMatched: savedMatches.length,
    //       updatedAt: new Date()
    //     }
    //   });

    console.log(`✅ Generated and saved ${savedMatches.length} AI matches for project ${projectId}`);

    res.json({
      message: "AI matches generated successfully",
      matches: savedMatches,
      count: savedMatches.length,
      type: "ai_generated"
    });

  } catch (error) {
    console.error("Error generating project matches:", error);
    res.status(500).json({ 
      error: "Failed to generate matches",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Get matches for a project
 */
export async function getProjectMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 10, status } = req.query;

    // Simple query for matches
    let matchQuery = db
      .select()
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId as string)));

    if (status) {
      matchQuery = matchQuery.where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId as string)),
          eq(creatorProjectMatches.matchStatus, status as string)
        )
      );
    }

    const matches = await matchQuery
      .orderBy(desc(creatorProjectMatches.matchScore))
      .limit(parseInt(limit as string));

    // Enrich with creator details separately
    const enrichedMatches = [];
    for (const match of matches) {
      try {
        const creatorData = await getCreatorMatchingData(match.creatorId);
        enrichedMatches.push({
          ...match,
          creator: creatorData
        });
      } catch (error) {
        console.error(`Error enriching match ${match.id}:`, error);
        enrichedMatches.push({
          ...match,
          creator: null
        });
      }
    }

    res.json({
      matches: enrichedMatches,
      count: enrichedMatches.length
    });

  } catch (error) {
    console.error("Error fetching project matches:", error);
    res.status(500).json({ 
      error: "Failed to fetch matches",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Update match status
 */
export async function updateMatchStatus(req: Request, res: Response) {
  try {
    const { matchId } = req.params;
    const { status, response, notes } = req.body;

    const [updated] = await db
      .update(creatorProjectMatches)
      .set({
        matchStatus: status,
        creatorResponse: response,
        updatedAt: new Date()
      })
      .where(eq(creatorProjectMatches.id, parseInt(matchId)))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Match not found" });
    }

    res.json({
      message: "Match status updated successfully",
      match: updated
    });

  } catch (error) {
    console.error("Error updating match status:", error);
    res.status(500).json({ 
      error: "Failed to update match status",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Get match analytics
 */
export async function getMatchAnalytics(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    const analytics = await db
      .select({
        totalMatches: creatorProjectMatches.id,
        matchStatus: creatorProjectMatches.matchStatus,
        avgMatchScore: creatorProjectMatches.matchScore,
        totalPredictedReach: creatorProjectMatches.predictedReach
      })
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId)));

    const summary = {
      totalMatches: analytics.length,
      averageMatchScore: analytics.reduce((sum, match) => sum + parseFloat(match.avgMatchScore), 0) / analytics.length || 0,
      totalPredictedReach: analytics.reduce((sum, match) => sum + (match.totalPredictedReach || 0), 0),
      statusBreakdown: analytics.reduce((acc, match) => {
        acc[match.matchStatus] = (acc[match.matchStatus] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };

    res.json(summary);

  } catch (error) {
    console.error("Error fetching match analytics:", error);
    res.status(500).json({ 
      error: "Failed to fetch analytics",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
}