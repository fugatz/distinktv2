import { db } from "../db";
import { eq, inArray, and, sql } from "drizzle-orm";
import { 
  users, 
  directorProfiles, 
  clientProfiles,
  projects, 
  tags, 
  directorTags, 
  projectTags,
  directorCreativeStyles,
  directorProjectPreferences,
  directorWorkingStyles,
  directorCareerFocus,
  directorOpenEndedResponses
} from "../../shared/schema";
import { 
  generateDirectorMatches, 
  generateMatchExplanation, 
  DirectorMatchResult, 
  DirectorProfileMatchingData, 
  ProjectBriefMatchingData 
} from "./openai";

// Configuration constants
const MATCHING_CONFIG = {
  MAX_DIRECTORS_TO_EVALUATE: 20,
  AI_TIMEOUT_MS: 5000,
  DEFAULT_BUDGET_MULTIPLIER: 10,
  LOCATION_MATCH_WEIGHTS: {
    exact: 100,
    inTerritories: 90,
    globalTravel: 75,
    regionalTravel: 50,
    localOnly: 20,
    unknown: 30
  },
  CATEGORY_WEIGHTS: {
    creative: 0.4,
    technical: 0.3,
    practical: 0.2,
    personal: 0.1
  },
  DEFAULT_SCORES: {
    noSkillsRequired: 50,
    unknownWorkingStyle: 50,
    detailedWorkingStyle: 70
  }
} as const;

interface MatchingOptions {
  limit?: number;
  useAI?: boolean;
  considerAvailability?: boolean;
}

interface MatchResultValidation {
  isValid: boolean;
  errors: string[];
}

// Helper function to normalize tag categories
function normalizeTagCategory(category: string): string {
  return category.toLowerCase();
}

// Helper function to validate match results
function validateMatchResult(result: DirectorMatchResult): MatchResultValidation {
  const errors: string[] = [];
  
  if (result.matchScore < 0 || result.matchScore > 100) {
    errors.push('Match score must be between 0 and 100');
  }
  
  const areas = result.matchAreas;
  Object.entries(areas).forEach(([area, score]) => {
    if (score < 0 || score > 100) {
      errors.push(`${area} score must be between 0 and 100`);
    }
  });
  
  if (result.matchReasons.length === 0) {
    errors.push('At least one match reason must be provided');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Fetch project data suitable for the matching algorithm
 */
export async function getProjectMatchingData(projectId: number): Promise<ProjectBriefMatchingData | null> {
  try {
    // Get project details
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      console.error(`Project ${projectId} not found in database`);
      return null;
    }

    // Get client data through SQL joins
    const clientDetails = await db
      .select({
        userId: users.id,
        userName: users.name,
        userEmail: users.email,
        clientProfileId: clientProfiles.id,
        companyName: clientProfiles.companyName,
        industry: clientProfiles.industry
      })
      .from(projects)
      .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.id))
      .innerJoin(users, eq(clientProfiles.userId, users.id))
      .where(eq(projects.id, projectId))
      .limit(1);
    
    const client = clientDetails?.[0] || null;

    // Get project tags
    const projectTagsData = await db
      .select({
        tagName: tags.name,
        tagCategory: tags.category,
      })
      .from(projectTags)
      .innerJoin(tags, eq(projectTags.tagId, tags.id))
      .where(eq(projectTags.projectId, projectId));

    console.log(`Project ${projectId} found ${projectTagsData.length} tags`);
      
    // Group tags by normalized category
    const tagsByCategory: Record<string, string[]> = {};
    projectTagsData.forEach(tag => {
      const normalizedCategory = normalizeTagCategory(tag.tagCategory);
      if (!tagsByCategory[normalizedCategory]) {
        tagsByCategory[normalizedCategory] = [];
      }
      tagsByCategory[normalizedCategory].push(tag.tagName);
    });
    
    console.log(`Project ${projectId} tags by category:`, tagsByCategory);

    // Construct data with better defaults and null handling
    const visualStyle = tagsByCategory['style'] || [];
    const requiredSkills = [
      ...(tagsByCategory['technical'] || []),
      ...(tagsByCategory['skill'] || [])
    ];
    const industry = tagsByCategory['industry']?.[0] || client?.industry || '';

    // Calculate timeline with proper defaults
    const projectDeadline = project.deadline || new Date(Date.now() + 30*24*60*60*1000);

    return {
      id: project.id,
      title: project.title || 'Untitled Project',
      description: project.description || '',
      budget: {
        min: project.budgetMin || 0,
        max: project.budgetMax || 0
      },
      timeline: {
        start: project.createdAt.toISOString(),
        end: projectDeadline.toISOString()
      },
      location: project.location || '',
      industry,
      requiredExperience: 'Any', // TODO: Extract from project data when available
      visualStyle,
      requiredSkills,
      preferredApproach: project.projectType?.length > 0 
        ? project.projectType.join(', ') 
        : 'Not specified',
      clientPreferences: project.brief || '',
      additionalDetails: ''
    };
  } catch (error) {
    console.error("Error fetching project matching data:", error);
    throw new Error(`Failed to fetch project data for ID ${projectId}: ${error.message}`);
  }
}

/**
 * Batch fetch multiple director profiles for better performance
 */
export async function getMultipleDirectorMatchingData(
  directorIds: number[]
): Promise<DirectorProfileMatchingData[]> {
  if (directorIds.length === 0) return [];

  try {
    // Batch fetch all director profiles
    const profiles = await db
      .select()
      .from(directorProfiles)
      .where(inArray(directorProfiles.id, directorIds));

    if (profiles.length === 0) return [];

    // Batch fetch all user data
    const userIds = profiles.map(p => p.userId);
    const usersData = await db
      .select()
      .from(users)
      .where(inArray(users.id, userIds));
    
    // Create maps for quick lookup
    const userMap = new Map(usersData.map(u => [u.id, u]));
    const profileMap = new Map(profiles.map(p => [p.id, p]));

    // Batch fetch all related data in parallel
    const [
      allTags,
      allCreativeStyles,
      allProjectPrefs,
      allWorkingStyles,
      allCareerFocus,
      allOpenEnded
    ] = await Promise.all([
      db.select({
        directorId: directorTags.directorId,
        tagName: tags.name,
        tagCategory: tags.category,
      })
      .from(directorTags)
      .innerJoin(tags, eq(directorTags.tagId, tags.id))
      .where(inArray(directorTags.directorId, directorIds)),
      
      db.select().from(directorCreativeStyles)
        .where(inArray(directorCreativeStyles.directorId, directorIds)),
      
      db.select().from(directorProjectPreferences)
        .where(inArray(directorProjectPreferences.directorId, directorIds)),
      
      db.select().from(directorWorkingStyles)
        .where(inArray(directorWorkingStyles.directorId, directorIds)),
      
      db.select().from(directorCareerFocus)
        .where(inArray(directorCareerFocus.directorId, directorIds)),
      
      db.select().from(directorOpenEndedResponses)
        .where(inArray(directorOpenEndedResponses.directorId, directorIds))
    ]);

    // Create lookup maps for related data
    const tagsByDirector = new Map<number, typeof allTags>();
    allTags.forEach(tag => {
      if (!tagsByDirector.has(tag.directorId)) {
        tagsByDirector.set(tag.directorId, []);
      }
      tagsByDirector.get(tag.directorId)!.push(tag);
    });

    const creativeStyleMap = new Map(allCreativeStyles.map(s => [s.directorId, s]));
    const projectPrefsMap = new Map(allProjectPrefs.map(p => [p.directorId, p]));
    const workingStyleMap = new Map(allWorkingStyles.map(w => [w.directorId, w]));
    const careerFocusMap = new Map(allCareerFocus.map(c => [c.directorId, c]));
    const openEndedMap = new Map(allOpenEnded.map(o => [o.directorId, o]));

    // Assemble the data for each director
    return directorIds.map(directorId => {
      const profile = profileMap.get(directorId);
      if (!profile) return null;

      const user = userMap.get(profile.userId);
      if (!user) return null;

      const directorTagsData = tagsByDirector.get(directorId) || [];
      const creativeStyle = creativeStyleMap.get(directorId);
      const projectPreferences = projectPrefsMap.get(directorId);
      const workingStyle = workingStyleMap.get(directorId);
      const careerFocus = careerFocusMap.get(directorId);
      const openEndedResponses = openEndedMap.get(directorId);

      // Extract industry tags
      const industryTags = directorTagsData
        .filter(tag => normalizeTagCategory(tag.tagCategory) === 'industry')
        .map(tag => tag.tagName);

      return {
        id: profile.id,
        name: user.name,
        bio: profile.bio || '',
        location: profile.location || '',
        experienceLevel: profile.experienceLevel || '',
        creativeStyle: creativeStyle ? {
          visualStyles: creativeStyle.visualStyles || [],
          influencingDirectors: creativeStyle.influencingDirectors || [],
          influenceAspects: creativeStyle.influenceAspects || [],
          storytellingApproach: '',
          visualInfluences: ''
        } : undefined,
        projectPreferences: projectPreferences ? {
          projectTypeRankings: projectPreferences.projectTypeRankings || {},
          projectTypesAvoid: projectPreferences.projectTypesAvoid || [],
          budgetRangeMin: profile.dayRate || 0,
          budgetRangeMax: (profile.dayRate || 0) * MATCHING_CONFIG.DEFAULT_BUDGET_MULTIPLIER,
          preferredIndustries: industryTags,
          internationalPreference: profile.travelWillingness || 'local'
        } : undefined,
        geographicProfile: {
          baseLocation: profile.location || '',
          territories: profile.territories || [],
          availableRegions: profile.availableRegions || [],
          travelWillingness: profile.travelWillingness || 'local',
          remoteCapable: profile.remoteCapable || false,
          travelDayRateMultiplier: profile.travelDayRateMultiplier || 1.0,
          passports: profile.passports || [],
          workRestrictions: profile.workRestrictions || ''
        },
        locationPreferences: {
          locationStrategy: profile.locationStrategy as "anywhere" | "inclusive" | "exclusive" | "home_base_only" || "anywhere",
          preferredCountries: profile.preferredCountries || [],
          excludedCountries: profile.excludedCountries || [],
          homeBaseCity: profile.homeBaseCity || '',
          homeBaseCountry: profile.homeBaseCountry || '',
          homeLat: profile.homeBaseLat || undefined,
          homeLng: profile.homeBaseLng || undefined,
          maxTravelDistance: profile.maxTravelDistance || undefined,
          remoteWorkAvailable: profile.remoteWorkAvailable || false,
          locationNotes: profile.locationNotes || ''
        },
        workingStyle: workingStyle ? {
          directingStyle: workingStyle.directingStyle || '',
          talentApproach: workingStyle.talentApproach || '',
          clientCollaboration: workingStyle.clientCollaboration || ''
        } : undefined,
        careerFocus: careerFocus ? {
          developmentAreas: careerFocus.developmentAreas || [],
          projectScalePreference: careerFocus.projectScalePreference || '',
          careerGoals: ''
        } : undefined,
        openEndedResponses: openEndedResponses ? {
          uniqueApproach: openEndedResponses.uniqueDirectorialQuality || '',
          proudestWork: openEndedResponses.commercialSuccessDefinition || '',
          challengingProject: openEndedResponses.problemSolvingExample || '',
          dreamProject: openEndedResponses.directorMotivation || ''
        } : undefined
      };
    }).filter(p => p !== null) as DirectorProfileMatchingData[];
  } catch (error) {
    console.error("Error batch fetching director data:", error);
    return [];
  }
}

/**
 * Fetch director data suitable for the matching algorithm
 * (Kept for backward compatibility, but prefer getMultipleDirectorMatchingData for batch operations)
 */
export async function getDirectorMatchingData(directorId: number): Promise<DirectorProfileMatchingData | null> {
  const results = await getMultipleDirectorMatchingData([directorId]);
  return results[0] || null;
}

/**
 * Get all available directors suitable for matching
 */
export async function getAllAvailableDirectors(options: { onlyAvailable?: boolean } = {}): Promise<number[]> {
  try {
    let query = db
      .select({
        id: directorProfiles.id
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id));

    // Build WHERE conditions
    const conditions = [eq(users.role, 'director')];
    
    if (options.onlyAvailable) {
      conditions.push(eq(directorProfiles.availableForWork, true));
    }

    const results = await query.where(and(...conditions));
    return results.map(r => r.id);
  } catch (error) {
    console.error("Error fetching available directors:", error);
    return [];
  }
}

/**
 * Calculate location match score with improved logic
 */
function calculateLocationMatch(
  directorProfile: DirectorProfileMatchingData,
  projectLocation: string
): number {
  // Handle empty locations
  if (!projectLocation || projectLocation === "") {
    return 80; // Neutral score for unspecified location
  }
  
  if (!directorProfile.location || directorProfile.location === "") {
    return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.unknown;
  }

  // Normalize for comparison
  const projectLocationLower = projectLocation.toLowerCase().trim();
  const directorLocationLower = directorProfile.location.toLowerCase().trim();

  // Exact match
  if (directorLocationLower === projectLocationLower) {
    return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.exact;
  }

  // Check territories and available regions
  const territories = directorProfile.geographicProfile?.territories || [];
  const availableRegions = directorProfile.geographicProfile?.availableRegions || [];
  
  const inTerritories = territories.some(t => {
    const tLower = t.toLowerCase().trim();
    return tLower.includes(projectLocationLower) || projectLocationLower.includes(tLower);
  });
  
  const inAvailableRegions = availableRegions.some(r => {
    const rLower = r.toLowerCase().trim();
    return rLower.includes(projectLocationLower) || projectLocationLower.includes(rLower);
  });

  if (inTerritories || inAvailableRegions) {
    return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.inTerritories;
  }

  // Travel willingness scoring
  const travelWillingness = directorProfile.geographicProfile?.travelWillingness || 'local';
  switch (travelWillingness) {
    case 'global':
      return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.globalTravel;
    case 'regional':
      return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.regionalTravel;
    case 'local':
      return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.localOnly;
    default:
      return MATCHING_CONFIG.LOCATION_MATCH_WEIGHTS.unknown;
  }
}

/**
 * Generate director matches for a project using AI
 */
export async function generateAIMatches(
  projectId: number,
  options: MatchingOptions = { limit: 10, useAI: true }
): Promise<DirectorMatchResult[]> {
  try {
    // Get project brief data
    const projectBrief = await getProjectMatchingData(projectId);
    if (!projectBrief) {
      throw new Error(`Project with ID ${projectId} not found or has incomplete data`);
    }

    // Get available directors
    const directorIds = await getAllAvailableDirectors({ 
      onlyAvailable: options.considerAvailability 
    });

    if (directorIds.length === 0) {
      console.warn("No available directors found for matching");
      return [];
    }

    // Limit the number of directors for performance
    const limitedDirectorIds = directorIds.slice(0, MATCHING_CONFIG.MAX_DIRECTORS_TO_EVALUATE);
    console.log(`Evaluating ${limitedDirectorIds.length} directors for project ${projectId}`);

    // Batch fetch director profiles for efficiency
    const directorProfiles = await getMultipleDirectorMatchingData(limitedDirectorIds);

    if (directorProfiles.length === 0) {
      console.warn("No director profiles available for matching");
      return [];
    }

    let results: DirectorMatchResult[];

    // Use AI if enabled
    if (options.useAI) {
      try {
        console.log(`Using OpenAI to match ${directorProfiles.length} directors to project ${projectId}`);
        results = await generateDirectorMatches(
          projectBrief,
          directorProfiles,
          options.limit || 10
        );
      } catch (error) {
        console.error("Error during AI matching, falling back to rule-based:", error);
        results = fallbackDirectorMatching(projectBrief, directorProfiles, options.limit || 10);
      }
    } else {
      results = fallbackDirectorMatching(projectBrief, directorProfiles, options.limit || 10);
    }

    // Validate results
    const validResults = results.filter(result => {
      const validation = validateMatchResult(result);
      if (!validation.isValid) {
        console.warn(`Invalid match result for director ${result.directorId}:`, validation.errors);
        return false;
      }
      return true;
    });

    return validResults;
  } catch (error) {
    console.error("Error generating AI matches:", error);
    throw new Error(`Failed to generate matches for project ${projectId}: ${error.message}`);
  }
}

/**
 * Generate a detailed explanation for why a director matches a project
 */
export async function generateDirectorMatchExplanation(
  projectId: number,
  directorId: number
): Promise<string> {
  try {
    // Get project and director data
    const [projectBrief, directorProfile] = await Promise.all([
      getProjectMatchingData(projectId),
      getDirectorMatchingData(directorId)
    ]);

    if (!projectBrief || !directorProfile) {
      throw new Error("Project or director not found");
    }

    // Create a match result using fallback algorithm for base scores
    const fallbackResults = fallbackDirectorMatching(projectBrief, [directorProfile], 1);
    const baseMatchResult = fallbackResults[0] || {
      directorId,
      matchScore: 50,
      matchReasons: ["General compatibility"],
      matchAreas: {
        creative: 50,
        technical: 50,
        practical: 50,
        personal: 50
      },
      matchStrengths: ["Meets basic requirements"],
      matchWeaknesses: ["Limited specific alignment data"]
    };

    // Create a timeout promise
    const timeoutPromise = new Promise<string>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`OpenAI explanation request timed out after ${MATCHING_CONFIG.AI_TIMEOUT_MS}ms`));
      }, MATCHING_CONFIG.AI_TIMEOUT_MS);
    });

    try {
      // Race between OpenAI explanation and timeout
      return await Promise.race([
        generateMatchExplanation(projectBrief, directorProfile, baseMatchResult),
        timeoutPromise
      ]);
    } catch (error) {
      console.error("Error or timeout in OpenAI explanation:", error);
      
      // Generate a detailed fallback explanation
      return generateFallbackExplanation(projectBrief, directorProfile, baseMatchResult);
    }
  } catch (error) {
    console.error("Error generating match explanation:", error);
    return "Unable to generate match explanation. Please try again later.";
  }
}

/**
 * Generate a detailed fallback explanation when AI is unavailable
 */
function generateFallbackExplanation(
  projectBrief: ProjectBriefMatchingData,
  directorProfile: DirectorProfileMatchingData,
  matchResult: DirectorMatchResult
): string {
  const areas = matchResult.matchAreas;
  
  let explanation = `**Match Analysis for ${directorProfile.name}**\n\n`;
  explanation += `**Project:** ${projectBrief.title}\n`;
  explanation += `**Overall Match Score:** ${matchResult.matchScore}%\n\n`;
  
  explanation += `**Match Breakdown:**\n`;
  explanation += `- Creative Alignment: ${areas.creative}%\n`;
  explanation += `- Technical Capabilities: ${areas.technical}%\n`;
  explanation += `- Practical Considerations: ${areas.practical}%\n`;
  explanation += `- Working Style Compatibility: ${areas.personal}%\n\n`;
  
  if (matchResult.matchStrengths.length > 0) {
    explanation += `**Key Strengths:**\n`;
    matchResult.matchStrengths.forEach(strength => {
      explanation += `- ${strength}\n`;
    });
    explanation += '\n';
  }
  
  if (matchResult.matchWeaknesses.length > 0) {
    explanation += `**Areas for Consideration:**\n`;
    matchResult.matchWeaknesses.forEach(weakness => {
      explanation += `- ${weakness}\n`;
    });
    explanation += '\n';
  }
  
  explanation += `**Summary:** ${matchResult.matchReasons.join('. ')}\n`;
  
  return explanation;
}

/**
 * Improved fallback matching algorithm
 */
function fallbackDirectorMatching(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  limit: number
): DirectorMatchResult[] {
  const results: DirectorMatchResult[] = [];

  for (const director of directorProfiles) {
    // Initialize scores for each category
    const scores = {
      creative: 0,
      technical: 0,
      practical: 0,
      personal: 0
    };

    const strengths: string[] = [];
    const weaknesses: string[] = [];

    // 1. Creative style matching
    if (director.creativeStyle && projectBrief.visualStyle.length > 0) {
      const matchingStyles = director.creativeStyle.visualStyles.filter(
        style => projectBrief.visualStyle.includes(style)
      );
      scores.creative = Math.min(
        100, 
        (matchingStyles.length / projectBrief.visualStyle.length) * 100
      );
      
      if (scores.creative >= 70) {
        strengths.push(`Strong alignment with ${matchingStyles.join(', ')} visual style`);
      } else if (scores.creative <= 30) {
        weaknesses.push("Limited alignment with project's visual style preferences");
      }
    } else {
      scores.creative = 40; // Default score when data is incomplete
    }

    // 2. Technical skills matching
    if (projectBrief.requiredSkills.length > 0) {
      const directorIndustries = director.projectPreferences?.preferredIndustries || [];
      const matchingSkills = projectBrief.requiredSkills.filter(
        skill => directorIndustries.some(ind => 
          ind.toLowerCase().includes(skill.toLowerCase()) ||
          skill.toLowerCase().includes(ind.toLowerCase())
        )
      );
      scores.technical = Math.min(
        100,
        (matchingSkills.length / projectBrief.requiredSkills.length) * 100
      );
      
      if (scores.technical >= 70) {
        strengths.push("Has relevant technical expertise and industry experience");
      } else if (scores.technical <= 30) {
        weaknesses.push("May need additional support for specific technical requirements");
      }
    } else {
      scores.technical = MATCHING_CONFIG.DEFAULT_SCORES.noSkillsRequired;
    }

    // 3. Practical aspects (budget, location, timeline)
    let practicalScoreSum = 0;
    let practicalScoreCount = 0;

    // Budget matching
    if (director.projectPreferences && projectBrief.budget.max > 0) {
      const budgetMatch = (
        projectBrief.budget.min <= director.projectPreferences.budgetRangeMax &&
        projectBrief.budget.max >= director.projectPreferences.budgetRangeMin
      );
      practicalScoreSum += budgetMatch ? 100 : 0;
      practicalScoreCount++;
      
      if (budgetMatch) {
        strengths.push("Budget expectations align well");
      } else {
        weaknesses.push("Budget expectations may need negotiation");
      }
    }

    // Location matching with improved logic
    const locationScore = calculateLocationMatch(director, projectBrief.location);
    practicalScoreSum += locationScore;
    practicalScoreCount++;
    
    if (locationScore >= 80) {
      strengths.push("Excellent location compatibility");
    } else if (locationScore <= 30) {
      weaknesses.push("Location logistics may require additional planning");
    }

    scores.practical = practicalScoreCount > 0 
      ? Math.round(practicalScoreSum / practicalScoreCount)
      : 50;

    // 4. Personal/working style match
    if (director.workingStyle) {
      scores.personal = MATCHING_CONFIG.DEFAULT_SCORES.unknownWorkingStyle;
      
      if (director.workingStyle.directingStyle && director.workingStyle.clientCollaboration) {
        scores.personal = MATCHING_CONFIG.DEFAULT_SCORES.detailedWorkingStyle;
        strengths.push("Well-defined working style and collaboration approach");
      }
    } else {
      scores.personal = 40;
    }

    // Calculate overall match score
    const overallScore = 
      scores.creative * MATCHING_CONFIG.CATEGORY_WEIGHTS.creative +
      scores.technical * MATCHING_CONFIG.CATEGORY_WEIGHTS.technical +
      scores.practical * MATCHING_CONFIG.CATEGORY_WEIGHTS.practical +
      scores.personal * MATCHING_CONFIG.CATEGORY_WEIGHTS.personal;

    // Generate match reasons
    const matchReasons: string[] = [];
    if (overallScore >= 80) {
      matchReasons.push("Excellent overall match for project requirements");
    } else if (overallScore >= 60) {
      matchReasons.push("Good potential match with strong alignment in key areas");
    } else if (overallScore >= 40) {
      matchReasons.push("Moderate match with some areas of alignment");
    } else {
      matchReasons.push("Limited match, may require additional evaluation");
    }

    // Create match result
    results.push({
      directorId: director.id,
      matchScore: Math.round(overallScore),
      matchReasons,
      matchAreas: {
        creative: Math.round(scores.creative),
        technical: Math.round(scores.technical),
        practical: Math.round(scores.practical),
        personal: Math.round(scores.personal)
      },
      matchStrengths: strengths.length > 0 ? strengths : ["General suitability for project"],
      matchWeaknesses: weaknesses
    });
  }

  // Sort by match score and return top matches
  return results
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

export default {
  getProjectMatchingData,
  getDirectorMatchingData,
  getMultipleDirectorMatchingData,
  getAllAvailableDirectors,
  generateAIMatches,
  generateDirectorMatchExplanation
};