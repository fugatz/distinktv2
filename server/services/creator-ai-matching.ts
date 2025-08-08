import OpenAI from "openai";
import { storage } from "../storage";
import { openai } from "../utils/openaiClient";
import { validateGPT5OutputProduction } from "../utils/gpt5-validation";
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
  id: number;
  creatorId: number;
  userId: number;
  displayName: string;
  bio: string;
  shortBio: string;
  location: string;
  website: string;
  availableForWork: boolean;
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
  captionLanguages: string[];
  preferredBrands: string[];
  avoidBrands: string[];
  baseContentRate: number;
  preferredDealStructure: string;
  availability: any;
  questionnaireResponses: string;
  brandSafety: any;
  ftcCompliance: any;
  authenticity: any;
  tags: { name: string; category: string }[];
  socialAccounts: {
    platform: string;
    username: string;
    profileUrl: string;
    verified: boolean;
    followers: number;
    avgEngagementRate: number;
    avgViews: number;
    audience: any;
    audienceGeo: any;
    recentMetrics: any;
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
    contentUrl: string;
    brandCategory: string;
    postedAt: string;
    metrics: any;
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
  analytics: {
    aggregates: any;
    platformMetrics: any;
    trends: any;
  };
}

/**
 * Project brief data for creator matching
 */
export interface ProjectBriefForCreatorMatching {
  id: number;
  title: string;
  brief: string;
  description: string;
  budget: number;
  budgetCents: number;
  budgetType: string;
  timeline: string;
  shootWindow: string;
  location: string;
  targetDemographics: any;
  requiredPlatforms: string[];
  brandCategory: string;
  deliverables: any;
  targetAudience: string;
  brandTone: string;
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
  platformBreakdown?: {
    tiktok?: {
      followers: number;
      avgEngagementRate: number;
      medianViews90d: number;
      recentGrowth90d: number;
    };
    instagram?: {
      followers: number;
      avgEngagementRate: number;
      medianViews90d: number;
      recentGrowth90d: number;
    };
    youtube?: {
      followers: number;
      avgEngagementRate: number;
      medianViews90d: number;
      recentGrowth90d: number;
    };
  };
  audienceSummary?: {
    ageBands: Record<string, number>;
    genderSplit: Record<string, number>;
    topCountries: Record<string, number>;
    interests: string[];
  };
  availabilityFit?: {
    isAvailable: boolean;
    conflicts: string[];
  };
  budgetFit?: {
    estimatedCostCents: number;
    withinBudget: boolean;
    notes: string;
  };
  deliverableFit?: {
    meetsPlatformRequirements: boolean;
    notes: string;
  };
  brandSafety?: {
    riskLevel: "low" | "medium" | "high";
    flags: string[];
  };
  matchReasons: string[];
  potentialConcerns: string[];
  recommendedCollaborationType: "sponsored_post" | "brand_partnership" | "content_series" | "ambassador" | "ugc_whitelisting" | "paid_boosting";
  estimatedPerformance?: {
    expectedReach: { p50: number; p75: number };
    expectedViews: { p50: number; p75: number };
    expectedEngagementRate: { p50: number; p75: number };
  };
  // Legacy support
  estimatedEngagement?: {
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

    const projectTags = projectBrief.tags || [];
    const systemPrompt = createCreatorMatchingPrompt(projectBrief, projectTags, topN);
    
    // Limit creators to prevent token overflow
    const maxCreators = Math.max(topN, Math.min(creatorProfiles.length, 20));
    const limitedCreators = creatorProfiles.slice(0, maxCreators);
    
    // Generate individual creator analysis for each creator using template substitution
    const creatorAnalyses = limitedCreators.map(creator => {
      return systemPrompt.replace(/{{creator\.(\w+(?:\.\w+)*)}}/g, (match, path) => {
        const value = getNestedValue(creator, path);
        return JSON.stringify(value) || 'null';
      });
    }).join('\n\n---\n\n');
    
    const userMessage = `CREATORS TO ANALYZE:\n\n${creatorAnalyses}\n\nAnalyze each creator and return the top ${topN} matches with detailed scoring.`;

    // Call OpenAI API with retry logic
    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 1,
        max_completion_tokens: 2500,
      })
    );

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      // Use GPT-5 validation for reliable JSON parsing
      const validatedResult = validateGPT5OutputProduction(content, "creator-ai-matching");
      
      if (!validatedResult) {
        console.log("GPT-5 validation failed, falling back to basic parsing");
        // Fallback to basic JSON parsing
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
      }
      
      // Handle validated GPT-5 output structure
      const result = JSON.parse(content);
      const matches = result.matches || result;
      
      if (!Array.isArray(matches)) {
        console.log("No valid creator matches found in validated AI response");
        return [];
      }
      
      const creatorMatches = matches.slice(0, topN).map(match => ({
        ...match,
        creatorId: match.creatorId || match.id,
        matchScore: Math.max(0, Math.min(100, match.matchScore || 0)),
        confidenceScore: Math.max(0, Math.min(100, match.confidenceScore || 0))
      }));
      
      const duration = Date.now() - startTime;
      console.log(`✅ Creator AI matching with GPT-5 validation completed in ${duration}ms, found ${creatorMatches.length} matches`);
      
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
 * Create specialized creator matching prompt using comprehensive database fields
 */
function createCreatorMatchingPrompt(
  project: ProjectBriefForCreatorMatching,
  projectTags: { name: string; category: string }[],
  topN: number
): string {
  return `Evaluate and rank creators for the following project using ALL relevant structured fields and any open-ended questionnaire responses from the database.
Return results as **valid JSON only** (no markdown, no comments, no extra text).

PROJECT DETAILS:
- Title: ${project.title}
- Brief: ${project.brief || 'No brief provided'}
- Budget: ${project.budgetCents || project.budget || 'Not specified'}
- Location: ${project.location || 'Not specified'}
- Target Demographics: ${JSON.stringify(project.targetDemographics || {})}
- Required Platforms: ${project.requiredPlatforms?.join(', ') || 'Not specified'}
- Brand/Category: ${project.brandCategory || 'Not specified'}
- Deliverables & Usage: ${JSON.stringify(project.deliverables || {})}
- Timeline: ${project.shootWindow || project.timeline || 'Not specified'}
- Tags: ${projectTags.map(t => t.name).join(', ')}

CREATOR PROFILE FIELDS (from schema):
- Creator ID: {{creator.id}}
- Display Name: {{creator.displayName}}
- Bio: {{creator.bio || 'No bio'}}
- Short Bio: {{creator.shortBio || ''}}
- Location: {{creator.location || 'Not specified'}}
- Website: {{creator.website || ''}}
- Available For Work: {{creator.availableForWork}}
- Experience Level: {{creator.experienceLevel}}  // "micro" | "emerging" | "established" | "top_tier"
- Creator Type: {{creator.creatorType}}         // "content_creator" | "influencer" | "hybrid"

SOCIAL ACCOUNTS (join from creator_social_accounts):
{{creator.socialAccounts.map(a => \`
- Platform: \${a.platform}  // tiktok | youtube | instagram | twitter | linkedin | facebook
  Username: \${a.username}
  Profile URL: \${a.profileUrl}
  Verified: \${a.verified || false}
  Followers: \${a.followers || 0}
  Avg Engagement Rate (lifetime): \${a.avgEngagementRate || 0}
  Avg Views (lifetime): \${a.avgViews || 0}
  Audience Demographics: \${JSON.stringify(a.audience || {})}
  Audience Geo: \${JSON.stringify(a.audienceGeo || {})}
  Recent Metrics (30/90d): \${JSON.stringify(a.recentMetrics || {})}
\`).join('\n') || '- None' }}

PORTFOLIO (from creator_portfolio_items; pass last 12 items if possible):
{{creator.portfolioItems.map(p => \`
- Title: \${p.title}
  Platform: \${p.platform}
  Type: \${p.contentType} // post | story | reel | video | carousel | live
  URL: \${p.contentUrl}
  Brand/Category: \${p.brandCategory || ''}
  PostedAt: \${p.postedAt || ''}
  Metrics: \${JSON.stringify(p.metrics || {})} // views, likes, comments, shares, saves, ER
\`).join('\n') || '- None' }}

ANALYTICS HISTORY (from creator_analytics_history; last 90 days monthly & last 30 days):
- Aggregates: {{JSON.stringify(creator.analytics?.aggregates || {})}}
- Platform Metrics: {{JSON.stringify(creator.analytics?.platformMetrics || {})}}
- Growth Trends: {{JSON.stringify(creator.analytics?.trends || {})}}

PACKAGES/RATES (from creator_content_packages):
- Base Content Rate (cents): {{creator.baseContentRate || null}}
- Preferred Deal Structure: {{creator.preferredDealStructure || ''}} // standard | premium | custom | bulk
- Packages: {{JSON.stringify(creator.packages || [])}}

PREFERENCES & CONSTRAINTS:
- Preferred Brands: {{(creator.preferredBrands || []).join(', ')}}
- Avoid/Competitor Exclusions: {{(creator.avoidBrands || []).join(', ')}}
- Languages: {{(creator.languages || ['English']).join(', ')}}
- Caption Languages: {{(creator.captionLanguages || ['English']).join(', ')}}
- Availability: {{JSON.stringify(creator.availability || {})}} // consider creator_unavailable_dates
- Questionnaire Responses: {{creator.questionnaireResponses || ''}}

COMPLIANCE & SAFETY (if present in your data model):
- Brand Safety Flags: {{JSON.stringify(creator.brandSafety || {})}}
- FTC/Disclosure Practices: {{JSON.stringify(creator.ftcCompliance || {})}}
- Fraud/Authenticity Indicators: {{JSON.stringify(creator.authenticity || {})}}

EVALUATION FOCUS & WEIGHTS:
Use these as **targets**; normalize if data is missing. When missing, infer carefully and lower confidence.
1) Audience Alignment (20%) – target demographics, geo, language, interests.
2) Content Style (18%) – tone/aesthetic vs brand; portfolio recency and relevance.
3) Platform Expertise (15%) – strength on required platforms; recent 30/90d performance.
4) Brand Fit (15%) – category experience, competitor conflicts, questionnaire vibe.
5) Portfolio Quality (12%) – visual craft, narrative clarity, consistency.
6) Performance Metrics (10%) – ER, median/percentile views, comment quality.
7) Budget Alignment (5%) – rates/packages vs project budget and deliverables/usage.
8) Experience Level (5%) – scope/complexity readiness, reliability signals.
Also consider: availability window, content rights/usage implications, and any brand-safety/fraud risks.

RULES:
- Prefer recent (≤90d) performance signals over lifetime.
- Discount outliers; prefer medians/p50–p75.
- Penalize unverifiable metrics or suspicious spikes.
- Respect avoidBrands/competitor exclusions.
- If requiredPlatforms are specified, heavily down-rank creators without proven results on those platforms.
- If budget or deliverables imply paid usage/whitelisting, estimate usage-rights uplift and reflect in Budget Alignment.

OUTPUT JSON SCHEMA:
{
  "matches": [
    {
      "creatorId": number,
      "matchScore": number,                 // 0–100
      "confidenceScore": number,            // 0–100, reflect data completeness & recency
      "categoryScores": {
        "audienceAlignment": number,        // 0–100
        "contentStyle": number,
        "platformExpertise": number,
        "brandFit": number,
        "portfolioQuality": number,
        "performanceMetrics": number,
        "budgetAlignment": number,
        "experienceLevel": number
      },
      "platformBreakdown": {                // only include platforms the creator actually has
        "tiktok"?: {
          "followers": number,
          "avgEngagementRate": number,      // %
          "medianViews90d": number,
          "recentGrowth90d": number         // followers delta or %
        },
        "instagram"?: { "followers": number, "avgEngagementRate": number, "medianViews90d": number, "recentGrowth90d": number },
        "youtube"?: { "followers": number, "avgEngagementRate": number, "medianViews90d": number, "recentGrowth90d": number }
      },
      "audienceSummary": {
        "ageBands": {},
        "genderSplit": {},
        "topCountries": {},
        "interests": []
      },
      "availabilityFit": {
        "isAvailable": boolean,
        "conflicts": []               // reasons if false (e.g., unavailable dates overlap)
      },
      "budgetFit": {
        "estimatedCostCents": number,       // baseContentRate/packages + estimated usage uplift
        "withinBudget": boolean,
        "notes": string
      },
      "deliverableFit": {
        "meetsPlatformRequirements": boolean,
        "notes": string
      },
      "brandSafety": {
        "riskLevel": "low" | "medium" | "high",
        "flags": []
      },
      "matchReasons": [
        "specific reasons why this creator is a good match"
      ],
      "potentialConcerns": [
        "specific risks or gaps"
      ],
      "recommendedCollaborationType": "sponsored_post" | "brand_partnership" | "content_series" | "ambassador" | "ugc_whitelisting" | "paid_boosting",
      "estimatedPerformance": {
        "expectedReach": { "p50": number, "p75": number },
        "expectedViews": { "p50": number, "p75": number },
        "expectedEngagementRate": { "p50": number, "p75": number }
      }
    }
  ]
}

Return the top ${topN} creators sorted by matchScore (desc). Output **valid JSON only**. No markdown or commentary.`;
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
 * Get nested value from object using dot notation path
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => {
    return current && current[key] !== undefined ? current[key] : null;
  }, obj);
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
          brandSafety: match.brandSafety?.riskLevel === 'low' ? 90 : match.brandSafety?.riskLevel === 'medium' ? 70 : 50,
          performancePrediction: match.categoryScores?.performanceMetrics || 0,
          budgetCompatibility: match.categoryScores?.budgetAlignment || 0,
          availabilityMatch: match.availabilityFit?.isAvailable ? 100 : 0,
          strengths: match.matchReasons || [],
          concerns: match.potentialConcerns || [],
          recommendations: match.matchReasons || []
        },
        matchReason: match.matchReasons?.join('; ') || null,
        matchStatus: 'pending',
        predictedEngagement: match.estimatedPerformance?.expectedEngagementRate?.p50 ? String(match.estimatedPerformance.expectedEngagementRate.p50) : null,
        predictedReach: match.estimatedPerformance?.expectedReach?.p50 || null,
        riskFactors: match.potentialConcerns || []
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