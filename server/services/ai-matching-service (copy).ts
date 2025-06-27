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
} from "@shared/schema";
import { generateDirectorMatches, generateMatchExplanation, DirectorMatchResult, DirectorProfileMatchingData, ProjectBriefMatchingData } from "./openai";

interface MatchingOptions {
  limit?: number;
  useAI?: boolean;
  considerAvailability?: boolean;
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
      return null;
    }

    // Get client data through SQL joins - avoids undefined references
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
    
    // Use the first result or create empty data
    const client = clientDetails && clientDetails.length > 0 ? clientDetails[0] : null;

    // Get project tags
    const projectTagsData = await db
      .select({
        tagName: tags.name,
        tagCategory: tags.category,
      })
      .from(projectTags)
      .innerJoin(tags, eq(projectTags.tagId, tags.id))
      .where(eq(projectTags.projectId, projectId));

    console.log(`Project ${projectId} tags:`, projectTagsData);
      
    // Group tags by category
    const tagsByCategory: Record<string, string[]> = {};
    projectTagsData.forEach(tag => {
      if (!tagsByCategory[tag.tagCategory]) {
        tagsByCategory[tag.tagCategory] = [];
      }
      tagsByCategory[tag.tagCategory].push(tag.tagName);
    });
    
    console.log(`Project ${projectId} tags by category:`, tagsByCategory);

    // Construct visual style tags - this would be in the 'style' or 'Style' category
    // Try both lowercase and capitalized versions due to possible inconsistency in database
    const visualStyle = tagsByCategory['style'] || tagsByCategory['Style'] || [];

    // Construct required skills - these could be from various categories
    const requiredSkills = [
      ...(tagsByCategory['technical'] || tagsByCategory['Technical'] || []),
      ...(tagsByCategory['skill'] || tagsByCategory['Skill'] || [])
    ];

    // Return formatted project brief data
    return {
      id: project.id,
      title: project.title,
      description: project.description || '',
      budget: {
        min: project.budgetMin || 0,
        max: project.budgetMax || 0
      },
      timeline: {
        start: project.createdAt.toISOString(),
        end: project.deadline ? project.deadline.toISOString() : new Date(Date.now() + 30*24*60*60*1000).toISOString()
      },
      location: project.location || '',
      industry: tagsByCategory['industry']?.[0] || tagsByCategory['Industry']?.[0] || '',
      requiredExperience: 'Any', // Default value if not specified
      visualStyle,
      requiredSkills,
      preferredApproach: project.projectType && project.projectType.length > 0 ? project.projectType.join(', ') : 'Not specified',
      clientPreferences: project.brief || '',
      additionalDetails: ''
    };
  } catch (error) {
    console.error("Error fetching project matching data:", error);
    throw error;
  }
}

/**
 * Fetch director data suitable for the matching algorithm
 */
export async function getDirectorMatchingData(directorId: number): Promise<DirectorProfileMatchingData | null> {
  try {
    // Get director profile
    const [profile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, directorId));

    if (!profile) {
      return null;
    }

    // Get user data for name
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, profile.userId));

    if (!user) {
      return null;
    }

    // Get director tags
    const directorTagsData = await db
      .select({
        tagName: tags.name,
        tagCategory: tags.category,
      })
      .from(directorTags)
      .innerJoin(tags, eq(directorTags.tagId, tags.id))
      .where(eq(directorTags.directorId, directorId));

    // Get creative style data
    const [creativeStyle] = await db
      .select()
      .from(directorCreativeStyles)
      .where(eq(directorCreativeStyles.directorId, directorId));

    // Get project preferences data
    const [projectPreferences] = await db
      .select()
      .from(directorProjectPreferences)
      .where(eq(directorProjectPreferences.directorId, directorId));

    // Get working style data
    const [workingStyle] = await db
      .select()
      .from(directorWorkingStyles)
      .where(eq(directorWorkingStyles.directorId, directorId));

    // Get career focus data
    const [careerFocus] = await db
      .select()
      .from(directorCareerFocus)
      .where(eq(directorCareerFocus.directorId, directorId));

    // Get open-ended responses
    const [openEndedResponses] = await db
      .select()
      .from(directorOpenEndedResponses)
      .where(eq(directorOpenEndedResponses.directorId, directorId));

    // Format the director profile data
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
        storytellingApproach: '', // This information is in open-ended responses
        visualInfluences: '' // This information is in open-ended responses
      } : undefined,
      projectPreferences: projectPreferences ? {
        projectTypeRankings: projectPreferences.projectTypeRankings || {},
        projectTypesAvoid: projectPreferences.projectTypesAvoid || [],
        budgetRangeMin: profile.dayRate || 0,
        budgetRangeMax: (profile.dayRate || 0) * 10, // Estimated max budget based on day rate
        preferredIndustries: directorTagsData
          .filter(tag => tag.tagCategory === 'industry' || tag.tagCategory === 'Industry')
          .map(tag => tag.tagName),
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
      workingStyle: workingStyle ? {
        directingStyle: workingStyle.directingStyle || '',
        talentApproach: workingStyle.talentApproach || '',
        clientCollaboration: workingStyle.clientCollaboration || ''
      } : undefined,
      careerFocus: careerFocus ? {
        developmentAreas: careerFocus.developmentAreas || [],
        projectScalePreference: careerFocus.projectScalePreference || '',
        careerGoals: '' // Not available in schema
      } : undefined,
      openEndedResponses: openEndedResponses ? {
        uniqueApproach: openEndedResponses.uniqueDirectorialQuality || '',
        proudestWork: openEndedResponses.commercialSuccessDefinition || '',
        challengingProject: openEndedResponses.problemSolvingExample || '',
        dreamProject: openEndedResponses.directorMotivation || ''
      } : undefined
    };
  } catch (error) {
    console.error("Error fetching director matching data:", error);
    throw error;
  }
}

/**
 * Get all available directors suitable for matching
 */
export async function getAllAvailableDirectors(options: { onlyAvailable?: boolean } = {}): Promise<number[]> {
  try {
    // Get all active directors with availability info
    const availableDirectors = await db
      .select({
        id: directorProfiles.id,
        availableForWork: directorProfiles.availableForWork
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .where(eq(users.role, 'director'));
    
    // If we need to filter by availability
    let filteredDirectors = availableDirectors;
    if (options.onlyAvailable) {
      filteredDirectors = availableDirectors.filter(d => d.availableForWork === true);
    }

    return filteredDirectors.map(r => r.id);
  } catch (error) {
    console.error("Error fetching available directors:", error);
    return [];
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
      throw new Error(`Project with ID ${projectId} not found`);
    }

    // Get available directors
    const directorIds = await getAllAvailableDirectors({ 
      onlyAvailable: options.considerAvailability 
    });

    // Check if we have any directors to match
    if (directorIds.length === 0) {
      console.warn("No available directors found for matching");
      return [];
    }

    // Limit the number of directors for performance reasons
    const limitedDirectorIds = directorIds.slice(0, Math.min(directorIds.length, 20));

    // Fetch director profile data for each director
    const directorProfiles: DirectorProfileMatchingData[] = [];
    for (const directorId of limitedDirectorIds) {
      const profile = await getDirectorMatchingData(directorId);
      if (profile) {
        directorProfiles.push(profile);
      }
    }

    if (directorProfiles.length === 0) {
      console.warn("No director profiles available for matching");
      return [];
    }

    // Always use AI if useAI option is true
    if (options.useAI) {
      try {
        console.log(`Using OpenAI to match ${directorProfiles.length} directors to project ${projectId}`);
        const aiResults = await generateDirectorMatches(
          projectBrief,
          directorProfiles,
          options.limit || 10
        );
        return aiResults;
      } catch (error) {
        console.error("Error during AI matching:", error);
        throw new Error("AI matching service unavailable. Please try again later.");
      }
    } 
    
    // Fallback to basic matching if AI fails or is disabled
    return fallbackDirectorMatching(projectBrief, directorProfiles, options.limit || 10);
  } catch (error) {
    console.error("Error generating AI matches:", error);
    throw error;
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
    const projectBrief = await getProjectMatchingData(projectId);
    const directorProfile = await getDirectorMatchingData(directorId);

    if (!projectBrief || !directorProfile) {
      throw new Error("Project or director not found");
    }

    // Create a match result with basic info
    const matchResult: DirectorMatchResult = {
      directorId,
      matchScore: 75, // Placeholder score
      matchReasons: ["Placeholder reason"],
      matchAreas: {
        creative: 70,
        technical: 80,
        practical: 75,
        personal: 75
      },
      matchStrengths: ["Placeholder strength"],
      matchWeaknesses: ["Placeholder weakness"]
    };

    // Create a timeout promise that rejects after 5 seconds
    const timeoutPromise = new Promise<string>((_, reject) => {
      setTimeout(() => {
        reject(new Error("OpenAI explanation request timed out after 5 seconds"));
      }, 5000);
    });

    try {
      // Race between OpenAI explanation and timeout
      return await Promise.race([
        generateMatchExplanation(projectBrief, directorProfile, matchResult),
        timeoutPromise
      ]);
    } catch (error) {
      console.error("Error or timeout in OpenAI explanation:", error);
      return "The AI explanation service is currently busy. Here's a basic analysis: " +
        `Director ${directorProfile.name} has been identified as a potential match for project "${projectBrief.title}". ` +
        "Our system considers factors like creative style, technical capabilities, practical considerations, and personal working style. " +
        "For a more detailed analysis, please try again in a few moments.";
    }
  } catch (error) {
    console.error("Error generating match explanation:", error);
    return "Unable to generate match explanation. Please try again later.";
  }
}

/**
 * Simple fallback matching algorithm that doesn't require OpenAI
 */
function fallbackDirectorMatching(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  limit: number
): DirectorMatchResult[] {
  // Define category weights for scoring
  const categoryWeights = {
    creative: 0.4,
    technical: 0.3,
    practical: 0.2,
    personal: 0.1
  };

  const results: DirectorMatchResult[] = [];

  for (const director of directorProfiles) {
    // Initialize scores for each category
    const scores = {
      creative: 0,
      technical: 0,
      practical: 0,
      personal: 0
    };

    // 1. Match creative style (visual style preferences)
    if (director.creativeStyle && projectBrief.visualStyle.length > 0) {
      const matchingStyles = director.creativeStyle.visualStyles.filter(
        style => projectBrief.visualStyle.includes(style)
      );
      scores.creative = Math.min(
        100, 
        (matchingStyles.length / projectBrief.visualStyle.length) * 100
      );
    }

    // 2. Match technical skills
    if (projectBrief.requiredSkills.length > 0) {
      // Use tags from director profile as proxy for skills
      const directorTags = director.projectPreferences?.preferredIndustries || [];
      const matchingSkills = projectBrief.requiredSkills.filter(
        skill => directorTags.includes(skill)
      );
      scores.technical = Math.min(
        100,
        (matchingSkills.length / projectBrief.requiredSkills.length) * 100
      );
    } else {
      // No specific skills required, so give a neutral score
      scores.technical = 50;
    }

    // 3. Match practical aspects (budget, location)
    if (director.projectPreferences) {
      // Budget match
      const budgetMatch = (
        projectBrief.budget.min <= director.projectPreferences.budgetRangeMax &&
        projectBrief.budget.max >= director.projectPreferences.budgetRangeMin
      ) ? 100 : 0;
      
      // Location match - simple check if strings contain each other
      const directorLocation = director.location || '';
      const projectLocation = projectBrief.location || '';
      const locationMatch = (
        directorLocation.includes(projectLocation) ||
        projectLocation.includes(directorLocation) ||
        directorLocation === "" ||
        projectLocation === ""
      ) ? 100 : 0;
      
      scores.practical = (budgetMatch + locationMatch) / 2;
    }

    // 4. Personal/working style match
    if (director.workingStyle) {
      // This is harder to quantify without AI, so use a moderate default score
      scores.personal = 50;
      
      // Boost score if we have detailed information about working style
      if (director.workingStyle.directingStyle && director.workingStyle.clientCollaboration) {
        scores.personal = 70;
      }
    }

    // Calculate overall match score
    const overallScore = 
      scores.creative * categoryWeights.creative +
      scores.technical * categoryWeights.technical +
      scores.practical * categoryWeights.practical +
      scores.personal * categoryWeights.personal;

    // Identify strengths and weaknesses
    const strengths = [];
    const weaknesses = [];
    
    if (scores.creative >= 70) strengths.push("Strong creative style alignment");
    else if (scores.creative <= 30) weaknesses.push("Limited creative style alignment");
    
    if (scores.technical >= 70) strengths.push("Has relevant technical skills");
    else if (scores.technical <= 30) weaknesses.push("May need additional technical support");
    
    if (scores.practical >= 70) strengths.push("Practical factors (budget, location) are aligned");
    else if (scores.practical <= 30) weaknesses.push("Practical considerations may be challenging");
    
    // Create match result
    results.push({
      directorId: director.id,
      matchScore: Math.round(overallScore),
      matchReasons: strengths.length > 0 ? strengths : ["Overall suitable match"],
      matchAreas: {
        creative: Math.round(scores.creative),
        technical: Math.round(scores.technical),
        practical: Math.round(scores.practical),
        personal: Math.round(scores.personal)
      },
      matchStrengths: strengths,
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
  getAllAvailableDirectors,
  generateAIMatches,
  generateDirectorMatchExplanation
};