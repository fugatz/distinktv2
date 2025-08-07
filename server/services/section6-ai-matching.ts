import OpenAI from "openai";
import { storage } from "../storage";
import type {
  Project,
  CreatorProfile,
  CreatorSocialAccount,
  CreatorPortfolioItem,
  CreatorContentPackage,
  InsertCreatorProjectMatch,
  CreatorProjectMatch
} from "@shared/schema";

// Initialize OpenAI client
let openai: OpenAI | null = null;
try {
  if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log("✅ OpenAI client initialized for Section 6 AI Matching");
  } else {
    console.warn("⚠️ OpenAI API key not found. AI matching will use fallback scoring.");
  }
} catch (error) {
  console.error("❌ Failed to initialize OpenAI client:", error);
}

const DEFAULT_MODEL = "gpt-5"; // Updated to GPT-5
const MATCH_TIMEOUT = 45000; // 45 seconds
const MAX_RETRIES = 3;

// Enhanced creator profile data structure for AI analysis
interface CreatorProfileMatchingData {
  id: number;
  displayName: string;
  bio: string | null;
  shortBio: string | null;
  location: string | null;
  experienceLevel: string | null;
  creatorType: string | null;
  primaryPlatform: string | null;
  contentNiche: string[] | null;
  audienceSize: number | null;
  averageEngagement: number | null;
  commercialExperience: boolean | null;
  baseContentRate: number | null;
  preferredDealStructure: string | null;
  minProjectBudget: number | null;
  availableRegions: string[] | null;
  travelWillingness: string | null;
  preferredBrands: string[] | null;
  avoidBrands: string[] | null;
  socialAccounts: CreatorSocialAccount[];
  portfolioItems: CreatorPortfolioItem[];
  contentPackages: CreatorContentPackage[];
  portfolioQualityScore?: number;
  performanceMetrics?: {
    engagementRate: number;
    averageViews: number;
    totalFollowers: number;
    recentGrowthRate: number;
  };
}

// AI matching result structure
interface CreatorAIMatchResult {
  creatorId: number;
  matchScore: number;
  reasoning: string;
  categoryScores: {
    audienceAlignment: number;
    contentStyle: number;
    platformExpertise: number;
    brandFit: number;
    portfolioQuality: number;
    performanceMetrics: number;
    budgetAlignment: number;
    experienceLevel: number;
  };
  strengths: string[];
  concerns: string[];
  recommendations: string[];
}

// Retry mechanism for OpenAI API calls
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = MAX_RETRIES,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) break;
      
      const delay = baseDelay * Math.pow(2, attempt);
      console.log(`Retry attempt ${attempt + 1}/${maxRetries + 1} after ${delay}ms delay`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

// Calculate portfolio quality score based on engagement and content quality
function calculatePortfolioQualityScore(portfolioItems: CreatorPortfolioItem[]): number {
  if (!portfolioItems.length) return 0;
  
  let totalScore = 0;
  let weightedCount = 0;
  
  portfolioItems.forEach(item => {
    const views = item.views || 0;
    const likes = item.likes || 0;
    const comments = item.comments || 0;
    const shares = item.shares || 0;
    
    // Calculate engagement rate
    const totalEngagement = likes + comments + shares;
    const engagementRate = views > 0 ? (totalEngagement / views) * 100 : 0;
    
    // Quality indicators
    const hasDescription = item.description ? 1 : 0;
    const hasHighViews = views > 10000 ? 1 : 0;
    const hasGoodEngagement = engagementRate > 2 ? 1 : 0;
    const isRecent = item.publishedDate && 
      new Date(item.publishedDate) > new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) ? 1 : 0;
    
    const itemScore = (hasDescription + hasHighViews + hasGoodEngagement + isRecent) * 25;
    const weight = Math.min(views / 1000, 10); // Weight by views, capped at 10
    
    totalScore += itemScore * weight;
    weightedCount += weight;
  });
  
  return weightedCount > 0 ? Math.min(totalScore / weightedCount, 100) : 0;
}

// Calculate performance metrics from social accounts and portfolio
function calculatePerformanceMetrics(
  socialAccounts: CreatorSocialAccount[],
  portfolioItems: CreatorPortfolioItem[]
): CreatorProfileMatchingData['performanceMetrics'] {
  const totalFollowers = socialAccounts.reduce((sum, account) => 
    sum + (account.followerCount || 0), 0
  );
  
  const totalViews = portfolioItems.reduce((sum, item) => 
    sum + (item.views || 0), 0
  );
  
  const totalEngagement = portfolioItems.reduce((sum, item) => 
    sum + (item.likes || 0) + (item.comments || 0) + (item.shares || 0), 0
  );
  
  const averageViews = portfolioItems.length > 0 ? 
    totalViews / portfolioItems.length : 0;
  
  const engagementRate = totalViews > 0 ? 
    (totalEngagement / totalViews) * 100 : 0;
  
  // Calculate growth rate from recent vs older content
  const recentItems = portfolioItems.filter(item => 
    item.publishedDate && 
    new Date(item.publishedDate) > new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  );
  
  const olderItems = portfolioItems.filter(item => 
    item.publishedDate && 
    new Date(item.publishedDate) <= new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  );
  
  const recentAvgViews = recentItems.length > 0 ? 
    recentItems.reduce((sum, item) => sum + (item.views || 0), 0) / recentItems.length : 0;
  
  const olderAvgViews = olderItems.length > 0 ? 
    olderItems.reduce((sum, item) => sum + (item.views || 0), 0) / olderItems.length : 0;
  
  const recentGrowthRate = olderAvgViews > 0 ? 
    ((recentAvgViews - olderAvgViews) / olderAvgViews) * 100 : 0;
  
  return {
    engagementRate: Math.round(engagementRate * 100) / 100,
    averageViews: Math.round(averageViews),
    totalFollowers,
    recentGrowthRate: Math.round(recentGrowthRate * 100) / 100
  };
}

// Get enhanced creator profile data for AI matching
async function getEnhancedCreatorProfile(creatorId: number): Promise<CreatorProfileMatchingData | null> {
  try {
    const creator = await storage.getCreatorProfile(creatorId);
    if (!creator) return null;
    
    const [socialAccounts, portfolioItems, contentPackages] = await Promise.all([
      storage.getCreatorSocialAccounts(creatorId),
      storage.getCreatorPortfolioItems(creatorId),
      storage.getCreatorContentPackages(creatorId)
    ]);
    
    const portfolioQualityScore = calculatePortfolioQualityScore(portfolioItems);
    const performanceMetrics = calculatePerformanceMetrics(socialAccounts, portfolioItems);
    
    return {
      ...creator,
      socialAccounts,
      portfolioItems,
      contentPackages,
      portfolioQualityScore,
      performanceMetrics
    };
  } catch (error) {
    console.error(`Error getting enhanced creator profile ${creatorId}:`, error);
    return null;
  }
}

// Generate AI-powered creator matching prompt
function generateCreatorMatchingPrompt(
  project: Project,
  creators: CreatorProfileMatchingData[]
): string {
  return `You are an AI assistant specialized in matching commercial brands with content creators for marketing partnerships. Analyze the provided project requirements against creator profiles and return the best matches.

PROJECT REQUIREMENTS:
Title: ${project.title}
Industry: ${project.industry || 'Not specified'}
Budget: ${project.budget ? `$${project.budget.toLocaleString()}` : 'Not specified'}
Timeline: ${project.timeframe || 'Not specified'}
Description: ${project.description || 'Not provided'}
Target Audience: ${project.targetAudience || 'Not specified'}
Brand Values: ${project.brandValues || 'Not specified'}
Content Requirements: ${project.contentRequirements || 'Not specified'}
Creative Direction: ${project.creativeDirection || 'Not specified'}

EVALUATION CRITERIA (weighted scoring):
1. Audience Alignment (20%) - How well the creator's audience matches the project's target demographic
2. Content Style (18%) - How well the creator's content style fits the project's creative direction
3. Platform Expertise (15%) - Creator's expertise on platforms relevant to the project
4. Brand Fit (15%) - Alignment between creator's brand/values and the project's brand
5. Portfolio Quality (12%) - Quality and engagement of creator's recent content
6. Performance Metrics (10%) - Creator's engagement rates, growth, and reach
7. Budget Alignment (5%) - Creator's rates vs project budget
8. Experience Level (5%) - Creator's commercial experience and professionalism

ANALYSIS REQUIREMENTS:
- Analyze each creator's portfolio items for content quality and engagement performance
- Review social media metrics including followers, engagement rates, and growth trends
- Evaluate brand collaboration history from portfolio examples
- Consider content formats, platforms, and creative categories
- Assess creator's commercial experience and professional readiness

CREATORS TO EVALUATE:
${creators.map((creator, index) => `
Creator ${index + 1} (ID: ${creator.id}):
Name: ${creator.displayName}
Bio: ${creator.bio || 'Not provided'}
Experience: ${creator.experienceLevel || 'Not specified'}
Creator Type: ${creator.creatorType || 'Not specified'}
Primary Platform: ${creator.primaryPlatform || 'Not specified'}
Content Niche: ${creator.contentNiche?.join(', ') || 'Not specified'}
Location: ${creator.location || 'Not specified'}
Audience Size: ${creator.audienceSize?.toLocaleString() || 'Not specified'}
Average Engagement: ${creator.averageEngagement || 'Not specified'}%
Commercial Experience: ${creator.commercialExperience ? 'Yes' : 'No'}
Base Content Rate: ${creator.baseContentRate ? `$${creator.baseContentRate}` : 'Not specified'}
Deal Structure: ${creator.preferredDealStructure || 'Not specified'}
Min Budget: ${creator.minProjectBudget ? `$${creator.minProjectBudget}` : 'Not specified'}
Travel: ${creator.travelWillingness || 'Not specified'}
Available Regions: ${creator.availableRegions?.join(', ') || 'Not specified'}
Preferred Brands: ${creator.preferredBrands?.join(', ') || 'Not specified'}
Avoid Brands: ${creator.avoidBrands?.join(', ') || 'None specified'}

Social Accounts:
${creator.socialAccounts.map(account => `- ${account.platform}: @${account.username} (${account.followerCount?.toLocaleString() || 'N/A'} followers, ${account.engagementRate || 'N/A'}% engagement)`).join('\n')}

Recent Portfolio (Top 5):
${creator.portfolioItems.slice(0, 5).map(item => `- "${item.title}": ${item.views?.toLocaleString() || 'N/A'} views, ${item.likes?.toLocaleString() || 'N/A'} likes, ${item.engagementRate || 'N/A'}% engagement`).join('\n')}

Content Packages:
${creator.contentPackages.map(pkg => `- ${pkg.name}: $${pkg.price} (${pkg.deliverables?.join(', ') || 'Standard deliverables'})`).join('\n')}

Performance Metrics:
- Portfolio Quality Score: ${creator.portfolioQualityScore || 0}/100
- Total Followers: ${creator.performanceMetrics?.totalFollowers?.toLocaleString() || 'N/A'}
- Average Views: ${creator.performanceMetrics?.averageViews?.toLocaleString() || 'N/A'}
- Engagement Rate: ${creator.performanceMetrics?.engagementRate || 'N/A'}%
- Growth Rate: ${creator.performanceMetrics?.recentGrowthRate || 'N/A'}%
`).join('\n---\n')}

Return a JSON object with the following structure:
{
  "matches": [
    {
      "creatorId": number,
      "matchScore": number (0-100),
      "reasoning": "Detailed explanation of why this creator is a good match",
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
      "strengths": ["strength1", "strength2", "strength3"],
      "concerns": ["concern1", "concern2"],
      "recommendations": ["recommendation1", "recommendation2"]
    }
  ]
}

Focus on practical commercial viability and authentic brand-creator alignment. Consider both quantitative metrics and qualitative factors.`;
}

// Fallback scoring algorithm when OpenAI is not available
function calculateFallbackMatchScore(
  project: Project,
  creator: CreatorProfileMatchingData
): CreatorAIMatchResult {
  let totalScore = 0;
  const categoryScores = {
    audienceAlignment: 0,
    contentStyle: 0,
    platformExpertise: 0,
    brandFit: 0,
    portfolioQuality: creator.portfolioQualityScore || 0,
    performanceMetrics: 0,
    budgetAlignment: 0,
    experienceLevel: 0
  };
  
  // Audience Alignment (20%)
  let audienceScore = 50; // Base score
  if (creator.audienceSize && creator.audienceSize > 10000) audienceScore += 20;
  if (creator.averageEngagement && creator.averageEngagement > 3) audienceScore += 20;
  if (creator.performanceMetrics?.totalFollowers && creator.performanceMetrics.totalFollowers > 50000) audienceScore += 10;
  categoryScores.audienceAlignment = Math.min(audienceScore, 100);
  totalScore += categoryScores.audienceAlignment * 0.20;
  
  // Content Style (18%)
  let contentScore = 50; // Base score
  if (creator.contentNiche && project.industry) {
    const nicheMatch = creator.contentNiche.some(niche => 
      project.industry!.toLowerCase().includes(niche.toLowerCase()) ||
      niche.toLowerCase().includes(project.industry!.toLowerCase())
    );
    if (nicheMatch) contentScore += 30;
  }
  if (creator.portfolioItems.length > 5) contentScore += 20;
  categoryScores.contentStyle = Math.min(contentScore, 100);
  totalScore += categoryScores.contentStyle * 0.18;
  
  // Platform Expertise (15%)
  let platformScore = 60; // Base score
  if (creator.primaryPlatform && ['instagram', 'tiktok', 'youtube'].includes(creator.primaryPlatform)) {
    platformScore += 20;
  }
  if (creator.socialAccounts.length > 2) platformScore += 20;
  categoryScores.platformExpertise = Math.min(platformScore, 100);
  totalScore += categoryScores.platformExpertise * 0.15;
  
  // Brand Fit (15%)
  let brandScore = 60; // Base score
  if (creator.commercialExperience) brandScore += 25;
  if (creator.preferredBrands && creator.preferredBrands.length > 0) brandScore += 15;
  categoryScores.brandFit = Math.min(brandScore, 100);
  totalScore += categoryScores.brandFit * 0.15;
  
  // Performance Metrics (10%)
  let performanceScore = 50; // Base score
  if (creator.performanceMetrics) {
    if (creator.performanceMetrics.engagementRate > 2) performanceScore += 20;
    if (creator.performanceMetrics.recentGrowthRate > 10) performanceScore += 20;
    if (creator.performanceMetrics.averageViews > 50000) performanceScore += 10;
  }
  categoryScores.performanceMetrics = Math.min(performanceScore, 100);
  totalScore += categoryScores.performanceMetrics * 0.10;
  
  // Budget Alignment (5%)
  let budgetScore = 70; // Base score
  if (project.budget && creator.baseContentRate) {
    const ratio = project.budget / creator.baseContentRate;
    if (ratio >= 5) budgetScore = 90;
    else if (ratio >= 2) budgetScore = 80;
    else if (ratio >= 1) budgetScore = 70;
    else budgetScore = 40;
  }
  categoryScores.budgetAlignment = budgetScore;
  totalScore += categoryScores.budgetAlignment * 0.05;
  
  // Experience Level (5%)
  let experienceScore = 50; // Base score
  if (creator.experienceLevel === 'top_tier') experienceScore = 95;
  else if (creator.experienceLevel === 'established') experienceScore = 85;
  else if (creator.experienceLevel === 'emerging') experienceScore = 70;
  else if (creator.experienceLevel === 'micro') experienceScore = 55;
  categoryScores.experienceLevel = experienceScore;
  totalScore += categoryScores.experienceLevel * 0.05;
  
  const finalScore = Math.round(totalScore);
  
  // Generate basic reasoning
  const strengths = [];
  const concerns = [];
  const recommendations = [];
  
  if (categoryScores.audienceAlignment > 75) strengths.push("Strong audience engagement and reach");
  if (categoryScores.contentStyle > 75) strengths.push("Content style aligns well with project needs");
  if (categoryScores.platformExpertise > 75) strengths.push("Expert-level platform knowledge");
  if (creator.commercialExperience) strengths.push("Proven commercial collaboration experience");
  
  if (categoryScores.budgetAlignment < 60) concerns.push("Budget alignment may need discussion");
  if (categoryScores.performanceMetrics < 60) concerns.push("Performance metrics could be stronger");
  if (!creator.commercialExperience) concerns.push("Limited commercial experience");
  
  recommendations.push("Review recent portfolio for brand fit");
  recommendations.push("Discuss content deliverables and timeline");
  if (categoryScores.budgetAlignment < 70) recommendations.push("Negotiate package pricing");
  
  return {
    creatorId: creator.id,
    matchScore: finalScore,
    reasoning: `Fallback scoring based on profile analysis. Score: ${finalScore}/100 with strengths in ${strengths.length > 0 ? strengths[0] : 'content creation'} and ${concerns.length > 0 ? 'concerns about ' + concerns[0] : 'strong overall fit'}.`,
    categoryScores,
    strengths,
    concerns,
    recommendations
  };
}

// Main AI matching function for creators
export async function matchCreatorsToProject(
  project: Project,
  creatorIds: number[],
  topN: number = 10
): Promise<CreatorAIMatchResult[]> {
  const startTime = Date.now();
  console.log(`🎯 Starting Creator AI Matching for project "${project.title}" with ${creatorIds.length} creators`);
  
  try {
    // Get enhanced creator profiles
    const enhancedCreators: CreatorProfileMatchingData[] = [];
    
    for (const creatorId of creatorIds) {
      const enhanced = await getEnhancedCreatorProfile(creatorId);
      if (enhanced) {
        enhancedCreators.push(enhanced);
      }
    }
    
    if (enhancedCreators.length === 0) {
      console.log("No valid creator profiles found for matching");
      return [];
    }
    
    console.log(`📊 Analyzing ${enhancedCreators.length} enhanced creator profiles`);
    
    // Use OpenAI if available, otherwise fallback to algorithm
    if (!openai) {
      console.log("🔄 Using fallback scoring algorithm (OpenAI not available)");
      const fallbackResults = enhancedCreators.map(creator => 
        calculateFallbackMatchScore(project, creator)
      );
      
      return fallbackResults
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, topN);
    }
    
    // Generate AI prompt
    const systemPrompt = generateCreatorMatchingPrompt(project, enhancedCreators);
    
    // Call OpenAI API
    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Analyze these creators and return the best matches for the project." }
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
        timeout: MATCH_TIMEOUT,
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
      
      const creatorMatches: CreatorAIMatchResult[] = matches.slice(0, topN).map(match => ({
        creatorId: match.creatorId,
        matchScore: Math.round(match.matchScore || 0),
        reasoning: match.reasoning || "AI analysis completed",
        categoryScores: {
          audienceAlignment: Math.round(match.categoryScores?.audienceAlignment || 0),
          contentStyle: Math.round(match.categoryScores?.contentStyle || 0),
          platformExpertise: Math.round(match.categoryScores?.platformExpertise || 0),
          brandFit: Math.round(match.categoryScores?.brandFit || 0),
          portfolioQuality: Math.round(match.categoryScores?.portfolioQuality || 0),
          performanceMetrics: Math.round(match.categoryScores?.performanceMetrics || 0),
          budgetAlignment: Math.round(match.categoryScores?.budgetAlignment || 0),
          experienceLevel: Math.round(match.categoryScores?.experienceLevel || 0)
        },
        strengths: match.strengths || [],
        concerns: match.concerns || [],
        recommendations: match.recommendations || []
      }));
      
      console.log(`✅ Found ${creatorMatches.length} AI-powered creator matches`);
      return creatorMatches;
      
    } catch (parseError) {
      console.error("Error parsing creator OpenAI response:", parseError);
      console.log("Raw content:", content);
      throw new Error("Failed to parse creator matching results");
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Creator AI Matching failed after ${duration}ms:`, error);
    
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
        throw new Error("OpenAI API authentication failed. Please check your API key configuration.");
      } else if (error.message.includes('429')) {
        throw new Error("OpenAI API rate limit exceeded. Please try again in a few moments.");
      } else if (error.message.includes('timeout')) {
        throw new Error("Creator AI matching request timed out. The system is experiencing high load.");
      }
    }
    
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`🎯 Creator AI matching completed in ${duration}ms`);
  }
}

// Store creator match results in database
export async function storeCreatorMatchResults(
  projectId: number,
  matches: CreatorAIMatchResult[],
  requestedByUserId: number
): Promise<void> {
  try {
    console.log(`💾 Storing ${matches.length} creator match results for project ${projectId}`);
    
    for (const match of matches) {
      const matchData: InsertCreatorProjectMatch = {
        projectId,
        creatorId: match.creatorId,
        matchScore: match.matchScore,
        matchReasoning: match.reasoning,
        categoryScores: JSON.stringify(match.categoryScores),
        strengths: match.strengths,
        concerns: match.concerns,
        recommendations: match.recommendations,
        matchStatus: 'pending',
        requestedByUserId,
        createdAt: new Date()
      };
      
      await storage.createCreatorProjectMatch(matchData);
    }
    
    console.log(`✅ Creator match results stored successfully`);
  } catch (error) {
    console.error("Error storing creator match results:", error);
    throw error;
  }
}

// Get detailed match analysis for a specific creator-project pair
export async function getDetailedCreatorMatchAnalysis(
  projectId: number,
  creatorId: number
): Promise<CreatorAIMatchResult | null> {
  try {
    // Get project details
    const project = await storage.getProject(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    
    // Run matching for single creator
    const matches = await matchCreatorsToProject(project, [creatorId], 1);
    
    return matches.length > 0 ? matches[0] : null;
  } catch (error) {
    console.error(`Error getting detailed creator match analysis:`, error);
    return null;
  }
}

// Find best creator matches for a project
export async function findBestCreatorMatches(
  projectId: number,
  topN: number = 10,
  includeAnalysis: boolean = true
): Promise<CreatorAIMatchResult[]> {
  try {
    console.log(`🔍 Finding best creator matches for project ${projectId}`);
    
    // Get project details
    const project = await storage.getProject(projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    
    // Get all available creators
    const allCreators = await storage.getAllCreatorProfiles();
    const creatorIds = allCreators.map(creator => creator.id);
    
    if (creatorIds.length === 0) {
      console.log("No creators found in database for matching");
      return [];
    }
    
    // Perform AI matching
    const matches = await matchCreatorsToProject(project, creatorIds, topN);
    
    // Store results if analysis is included
    if (includeAnalysis && matches.length > 0 && project.clientId) {
      await storeCreatorMatchResults(projectId, matches, project.clientId);
    }
    
    return matches;
  } catch (error) {
    console.error("Error finding best creator matches:", error);
    throw error;
  }
}

export {
  CreatorAIMatchResult,
  CreatorProfileMatchingData,
  calculatePortfolioQualityScore,
  calculatePerformanceMetrics
};