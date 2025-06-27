// ENHANCED AI MATCHING SERVICE WITH RICH TALENT DATA
import { db } from "../db";
import { eq, inArray, and } from "drizzle-orm";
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
  directorOpenEndedResponses,
} from "@shared/schema";
import {
  generateDirectorMatches,
  generateMatchExplanation,
  DirectorMatchResult,
  DirectorProfileMatchingData,
  ProjectBriefMatchingData,
} from "./openai";

interface MatchingOptions {
  limit?: number;
  useAI?: boolean;
  considerAvailability?: boolean;
}

function extractDirectorMeta(openEndedResponses: any) {
  return {
    storytellingApproach: openEndedResponses?.directorMotivation || "",
    visualInfluences: openEndedResponses?.uniqueDirectorialQuality || "",
    careerGoals: openEndedResponses?.commercialSuccessDefinition || "",
    challengeProfile: openEndedResponses?.problemSolvingExample || "",
  };
}

export async function getProjectMatchingData(
  projectId: number,
): Promise<ProjectBriefMatchingData | null> {
  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));
    if (!project) return null;

    const clientDetails = await db
      .select({
        userId: users.id,
        userName: users.name,
        userEmail: users.email,
        clientProfileId: clientProfiles.id,
        companyName: clientProfiles.companyName,
        industry: clientProfiles.industry,
      })
      .from(projects)
      .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.id))
      .innerJoin(users, eq(clientProfiles.userId, users.id))
      .where(eq(projects.id, projectId))
      .limit(1);

    const client = clientDetails?.[0] || null;

    const projectTagsData = await db
      .select({ tagName: tags.name, tagCategory: tags.category })
      .from(projectTags)
      .innerJoin(tags, eq(projectTags.tagId, tags.id))
      .where(eq(projectTags.projectId, projectId));

    const tagsByCategory: Record<string, string[]> = {};
    projectTagsData.forEach((tag) => {
      const category = tag.tagCategory.toLowerCase();
      if (!tagsByCategory[category]) tagsByCategory[category] = [];
      tagsByCategory[category].push(tag.tagName);
    });

    const visualStyle = tagsByCategory["style"] || [];
    const requiredSkills = [
      ...(tagsByCategory["technical"] || []),
      ...(tagsByCategory["skill"] || []),
    ];

    return {
      id: project.id,
      title: project.title,
      description: project.description || "",
      budget: {
        min: project.budgetMin || 0,
        max: project.budgetMax || 0,
      },
      timeline: {
        start: project.createdAt.toISOString(),
        end: project.deadline
          ? project.deadline.toISOString()
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
      location: project.location || "",
      industry: tagsByCategory["industry"]?.[0] || "",
      requiredExperience: "Any",
      visualStyle,
      requiredSkills,
      preferredApproach: project.projectType?.join(", ") || "Not specified",
      clientPreferences: project.brief || "",
      additionalDetails: "",
    };
  } catch (error) {
    console.error("Error fetching project matching data:", error);
    throw error;
  }
}

export async function getDirectorMatchingData(
  directorId: number,
): Promise<DirectorProfileMatchingData | null> {
  try {
    const [profile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, directorId));
    if (!profile) return null;

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, profile.userId));
    if (!user) return null;

    const directorTagsData = await db
      .select({ tagName: tags.name, tagCategory: tags.category })
      .from(directorTags)
      .innerJoin(tags, eq(directorTags.tagId, tags.id))
      .where(eq(directorTags.directorId, directorId));

    const [creativeStyle] = await db
      .select()
      .from(directorCreativeStyles)
      .where(eq(directorCreativeStyles.directorId, directorId));
    const [projectPreferences] = await db
      .select()
      .from(directorProjectPreferences)
      .where(eq(directorProjectPreferences.directorId, directorId));
    const [workingStyle] = await db
      .select()
      .from(directorWorkingStyles)
      .where(eq(directorWorkingStyles.directorId, directorId));
    const [careerFocus] = await db
      .select()
      .from(directorCareerFocus)
      .where(eq(directorCareerFocus.directorId, directorId));
    const [openEndedResponses] = await db
      .select()
      .from(directorOpenEndedResponses)
      .where(eq(directorOpenEndedResponses.directorId, directorId));

    const meta = extractDirectorMeta(openEndedResponses);

    return {
      id: profile.id,
      name: user.name,
      bio: profile.bio || "",
      location: profile.location || "",
      experienceLevel: profile.experienceLevel || "",
      creativeStyle: creativeStyle
        ? {
            visualStyles: creativeStyle.visualStyles || [],
            influencingDirectors: creativeStyle.influencingDirectors || [],
            influenceAspects: creativeStyle.influenceAspects || [],
            storytellingApproach: meta.storytellingApproach,
            visualInfluences: meta.visualInfluences,
          }
        : undefined,
      projectPreferences: projectPreferences
        ? {
            projectTypeRankings: projectPreferences.projectTypeRankings || {},
            projectTypesAvoid: projectPreferences.projectTypesAvoid || [],
            budgetRangeMin: profile.dayRate || 0,
            budgetRangeMax: (profile.dayRate || 0) * 10,
            preferredIndustries: directorTagsData
              .filter((tag) => /industry/i.test(tag.tagCategory))
              .map((tag) => tag.tagName),
            internationalPreference: profile.travelWillingness || "local",
          }
        : undefined,
      geographicProfile: {
        baseLocation: profile.location || "",
        territories: profile.territories || [],
        availableRegions: profile.availableRegions || [],
        travelWillingness: profile.travelWillingness || "local",
        remoteCapable: profile.remoteCapable || false,
        travelDayRateMultiplier: profile.travelDayRateMultiplier || 1.0,
        passports: profile.passports || [],
        workRestrictions: profile.workRestrictions || "",
      },
      workingStyle: workingStyle
        ? {
            directingStyle: workingStyle.directingStyle || "",
            talentApproach: workingStyle.talentApproach || "",
            clientCollaboration: workingStyle.clientCollaboration || "",
          }
        : undefined,
      careerFocus: careerFocus
        ? {
            developmentAreas: careerFocus.developmentAreas || [],
            projectScalePreference: careerFocus.projectScalePreference || "",
            careerGoals: meta.careerGoals,
          }
        : undefined,
      openEndedResponses: openEndedResponses
        ? {
            uniqueApproach: meta.visualInfluences,
            proudestWork: meta.careerGoals,
            challengingProject: meta.challengeProfile,
            dreamProject: meta.storytellingApproach,
          }
        : undefined,
    };
  } catch (error) {
    console.error("Error fetching director matching data:", error);
    throw error;
  }
}

// Remaining functions: getAllAvailableDirectors, generateAIMatches, fallbackDirectorMatching, etc.
// No changes required there unless we want to further enhance fallback scoring or explanation generation.
// Let me know if you'd like me to revise those sections next.
