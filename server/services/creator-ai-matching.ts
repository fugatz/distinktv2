import OpenAI from "openai";
import { storage } from "../storage";
import { openai } from "../utils/openaiClient";
import type {
  Project,
  CreatorProfile,
  Tag,
  InsertCreatorProjectMatch,
  CreatorProjectMatch
} from "@shared/schema";

/**
 * Creator-specific matching data structure for AI analysis
 */
export interface CreatorProfileMatchingData {
  creatorId: number;
  userId: number;
  displayName: string;
  bio: string;
  shortBio: string;
  location: string;
  experienceLevel: "micro" | "emerging" | "established" | "top_tier";
  creatorType: "content_creator" | "influencer" | "hybrid";
  primaryPlatform: string;
  niche: string;
  audienceSize: number;
  engagementRate: number;
  brandCollaborations: number;
  contentStyles: string[];
  specializations: string[];
  languages: string[];
  tags: { name: string; category: string }[];
  socialAccounts: {
    platform: string;
    username: string;
    followerCount: number;
    verified: boolean;
  }[];
  packages: {
    name: string;
    type: string;
    description: string;
    price: number;
    deliverables: string[];
  }[];
  portfolioItems: {
    title: string;
    description: string;
    platform: string;
    contentType: string;
    format: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    engagement: number;
    engagementRate: number;
    brandName?: string;
    featured: boolean;
    publishedAt: string;
    contentCategories?: string[];
  }[];
}

/**
 * Project brief data for creator matching
 */
export interface ProjectBriefForCreatorMatching {
  id: number;
  title: string;
  description: string;
  budget: number;
  budgetType: string;
  timeline: string;
  targetAudience: string;
  brandTone: string;
  deliverables: string[];
  platforms: string[];
  contentTypes: string[];
  tags: { name: string; category: string }[];
}

/**
 * Creator match result from AI analysis
 */
export interface CreatorMatchResult {
  creatorId: number;
  matchScore: number;
  confidenceScore: number;
  categoryScores: {
    audienceAlignment: number;
    contentStyle: number;
    platformExpertise: number;
    brandFit: number;
    budgetAlignment: number;
    experienceLevel: number;
    portfolioQuality: number;
    performanceMetrics: number;
  };
  matchReasons: string[];
  potentialConcerns: string[];
  recommendedCollaborationType: "sponsored_post" | "brand_partnership" | "content_series" | "ambassador";
  estimatedEngagement: {
    reach: number;
    engagementRate: number;
    expectedViews: number;
  };
}

/**
 * Generate AI-powered creator matches for a project
 */
export async function generateCreatorMatches(
  projectBrief: ProjectBriefForCreatorMatching,
  creatorProfiles: CreatorProfileMatchingData[],
  topN: number = 10
): Promise<CreatorMatchResult[]> {
  const startTime = Date.now();
  
  try {
    if (!openai) {
      console.error("Creator AI Matching Error: OpenAI API key not configured");
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting creator AI matching for project "${projectBrief.title}" with ${creatorProfiles.length} creators (requesting top ${topN})`);

    const systemPrompt = createCreatorMatchingPrompt(topN);
    const briefDescription = createProjectBriefForCreators(projectBrief);
    
    // Limit creators to prevent token overflow
    const maxCreators = Math.max(topN, Math.min(creatorProfiles.length, 20));
    const limitedCreators = creatorProfiles.slice(0, maxCreators);
    
    const userMessage = `
      ${briefDescription}
      
      CREATOR PROFILES:
      ${JSON.stringify(limitedCreators, null, 2)}
      
      Please analyze each creator and return a JSON array of the top ${topN} matches with detailed scoring and insights.
    `;

    // Call OpenAI API with retry logic
    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_completion_tokens: 4000,
      })
    );

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      const result = JSON.parse(content);
      const matches = result.matches || result;
      
      if (!Array.isArray(matches)) {
        console.log("No valid creator matches found in AI response");
        return [];
      }
      
      const creatorMatches = matches.slice(0, topN).map(match => ({
        ...match,
        creatorId: match.creatorId || match.id,
        matchScore: Math.max(0, Math.min(100, match.matchScore || 0)),
        confidenceScore: Math.max(0, Math.min(100, match.confidenceScore || 0))
      }));
      
      const duration = Date.now() - startTime;
      console.log(`Creator AI matching completed in ${duration}ms, found ${creatorMatches.length} matches`);
      
      return creatorMatches;
      
    } catch (parseError) {
      console.error("Error parsing creator matching results:", parseError);
      throw new Error("Failed to parse creator matching results");
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Creator AI Matching failed after ${duration}ms for project "${projectBrief.title}":`, error);
    
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
        throw new Error("OpenAI API authentication failed. Please check your API key configuration.");
      } else if (error.message.includes('429')) {
        throw new Error("OpenAI API rate limit exceeded. Please try again in a few moments.");
      } else if (error.message.includes('timeout')) {
        throw new Error("AI matching request timed out. The system is experiencing high load.");
      }
    }
    
    throw error;
  }
}

/**
 * Create specialized creator matching prompt
 */
function createCreatorMatchingPrompt(topN: number): string {
  return `
You are an AI specialist for creator-brand matching on the Distinkt.co platform.

Your task is to analyze project briefs and creator profiles to identify optimal brand-creator partnerships based on:

**EVALUATION CRITERIA:**

1. **Audience Alignment (20%)**: How well does the creator's audience match the project's target demographic?
2. **Content Style (18%)**: Does the creator's content style align with the brand's tone and aesthetic?
3. **Platform Expertise (15%)**: Creator's effectiveness on the required social platforms
4. **Brand Fit (15%)**: Overall compatibility between creator's personal brand and project brand
5. **Portfolio Quality (12%)**: Quality and consistency of creator's recent work based on portfolio items
6. **Performance Metrics (10%)**: Engagement rates, views, and performance analytics from portfolio
7. **Budget Alignment (5%)**: Creator's typical rates vs project budget
8. **Experience Level (5%)**: Appropriate experience level for project complexity

**PORTFOLIO ANALYSIS REQUIREMENTS:**
- Analyze portfolio items for content quality, engagement performance, and brand alignment
- Review views, likes, comments, shares, and engagement rates across portfolio pieces
- Evaluate content formats, platforms, and creative categories
- Assess brand collaboration history and partnership success from portfolio examples
- Consider content consistency, visual quality, and creative innovation
- Factor in recent performance trends and audience response patterns

**SCORING GUIDELINES:**
- 90-100: Perfect match, ideal collaboration
- 80-89: Excellent match, highly recommended
- 70-79: Good match, worth considering
- 60-69: Moderate match, potential with adjustments
- 50-59: Weak match, significant concerns
- Below 50: Poor match, not recommended

**RESPONSE FORMAT:**
Return a JSON object with this structure:
{
  "matches": [
    {
      "creatorId": number,
      "matchScore": number (0-100),
      "confidenceScore": number (0-100),
      "categoryScores": {
        "audienceAlignment": number (0-100),
        "contentStyle": number (0-100),
        "platformExpertise": number (0-100),
        "brandFit": number (0-100),
        "portfolioQuality": number (0-100),
        "performanceMetrics": number (0-100),
        "budgetAlignment": number (0-100),
        "experienceLevel": number (0-100)
      },
      "matchReasons": [
        "specific reasons why this creator is a good match"
      ],
      "potentialConcerns": [
        "potential issues or risks to consider"
      ],
      "recommendedCollaborationType": "sponsored_post" | "brand_partnership" | "content_series" | "ambassador",
      "estimatedEngagement": {
        "reach": number,
        "engagementRate": number,
        "expectedViews": number
      }
    }
  ]
}

Return the top ${topN} creators ranked by match score. Be thorough in your analysis but concise in explanations.
`;
}

/**
 * Create project brief description for creator matching
 */
function createProjectBriefForCreators(project: ProjectBriefForCreatorMatching): string {
  return `
PROJECT BRIEF FOR CREATOR MATCHING:

Title: ${project.title}
Description: ${project.description}

Budget: $${project.budget} (${project.budgetType})
Timeline: ${project.timeline}
Target Audience: ${project.targetAudience}
Brand Tone: ${project.brandTone}

Required Deliverables: ${project.deliverables.join(', ')}
Platforms: ${project.platforms.join(', ')}
Content Types: ${project.contentTypes.join(', ')}

Project Tags: ${project.tags.map(tag => `${tag.name} (${tag.category})`).join(', ')}
`;
}

/**
 * Retry logic for OpenAI API calls
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (i === maxRetries - 1) break;
      
      const delay = baseDelay * Math.pow(2, i);
      console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms delay`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

/**
 * Store creator match results in database
 */
export async function storeCreatorMatchResults(
  projectId: number,
  creatorMatches: CreatorMatchResult[]
): Promise<void> {
  try {
    for (const match of creatorMatches) {
      const matchData: InsertCreatorProjectMatch = {
        projectId,
        creatorId: match.creatorId,
        matchScore: String(match.matchScore),
        aiAnalysis: {
          audienceAlignment: match.categoryScores?.audienceAlignment || 0,
          contentStyleMatch: match.categoryScores?.contentStyle || 0,
          platformExpertise: match.categoryScores?.platformExpertise || 0,
          brandFit: match.categoryScores?.brandFit || 0,
          budgetAlignment: match.categoryScores?.budgetAlignment || 0,
          experienceLevel: match.categoryScores?.experienceLevel || 0,
          overallCompatibility: match.matchScore || 0,
          recommendations: match.matchReasons || []
        },
        matchReason: match.matchReasons?.join('; ') || null,
        matchStatus: 'pending'
      };
      
      await storage.createCreatorProjectMatch(matchData);
    }
    
    console.log(`Stored ${creatorMatches.length} creator match results for project ${projectId}`);
  } catch (error) {
    console.error("Error storing creator match results:", error);
    throw error;
  }
}

/**
 * Get creator match analytics for a project
 */
export async function getCreatorMatchAnalytics(projectId: number) {
  try {
    const matches = await storage.getCreatorProjectMatches(projectId);
    
    if (matches.length === 0) {
      return {
        totalMatches: 0,
        averageMatchScore: 0,
        topMatchScore: 0,
        matchDistribution: {},
        platformDistribution: {},
        experienceLevelDistribution: {}
      };
    }
    
    const totalMatches = matches.length;
    const numericScores = matches.map(match => parseFloat(match.matchScore) || 0);
    const averageMatchScore = numericScores.reduce((sum, score) => sum + score, 0) / totalMatches;
    const topMatchScore = Math.max(...numericScores);
    
    // Match score distribution
    const matchDistribution = {
      excellent: numericScores.filter(score => score >= 80).length,
      good: numericScores.filter(score => score >= 60 && score < 80).length,
      moderate: numericScores.filter(score => score >= 40 && score < 60).length,
      poor: numericScores.filter(score => score < 40).length
    };
    
    return {
      totalMatches,
      averageMatchScore: Math.round(averageMatchScore * 100) / 100,
      topMatchScore,
      matchDistribution,
      collaborationTypeDistribution: matches.reduce((acc, match) => {
        const colabType = match.aiAnalysis?.recommendations?.[0] || 'standard';
        acc[colabType] = (acc[colabType] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };
    
  } catch (error) {
    console.error("Error getting creator match analytics:", error);
    throw error;
  }
}