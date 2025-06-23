import { db } from "../db";
import { eq, and } from "drizzle-orm";
import { openai } from "../utils/openaiClient";
import { 
  directorProfiles, 
  directorQuestionnaires,
  directorCreativeStyles,
  directorProjectPreferences,
  directorWorkingStyles,
  directorCareerFocus,
  directorOpenEndedResponses,
  directorTags,
  directorMusicPreferences,
  tags,
  projects,
  projectTags,
  users
} from "../../shared/schema";

/**
 * Director Questionnaire data structure matching the JSON format
 * we designed for passing to OpenAI
 */
interface DirectorQuestionnaireData {
  directorId: number;
  profile: {
    creativeStyle: {
      visualStyles: string[];
      influences: {
        directors: string[];
        influenceAspects: string[];
      };
    };
    projectPreferences: {
      projectTypeRankings: Record<string, number>;
      projectTypesAvoid: string[];
      productionScenarios: string[];
    };
    workingStyle: {
      directingStyle: string;
      nonProfessionalTalentApproach: string;
      clientCollaboration: string;
    };
    careerFocus: {
      developmentAreas: string[];
      projectScalePreference: string;
    };
    openEndedResponses: {
      directorMotivation: string;
      commercialSuccessDefinition: string;
      reelSelectionCriteria: string;
      problemSolvingExample: string;
      preferredBriefType: string;
      visualStorytellingApproach: string;
      uniqueDirectorialQuality: string;
    };
  };
}

/**
 * Basic project data structure for matching
 */
interface ProjectData {
  id: number;
  title: string;
  description: string;
  brief: string | null;
  creativeLinks: string[] | null;
  budgetMin: number | null;
  budgetMax: number | null;
  projectType: string | null;
  location: string | null;
  buildRequired: boolean | null;
  tags: string[];
}

/**
 * Music personality data structure for enhanced matching
 */
interface MusicPersonalityData {
  spotifyConnected: boolean;
  spotifyUserId: string | null;
  genres: string[] | null;
  artists: string[] | null;
  personalityAnalysis?: {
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
    workingStyle: {
      type: string;
      description: string;
      recommendations: string[];
    };
    summary: string;
  };
}

/**
 * Fetch music personality data for a director
 */
export async function getDirectorMusicPersonalityData(directorId: number): Promise<MusicPersonalityData | null> {
  try {
    // Get music preferences including stored personality analysis
    const [musicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorId));

    if (!musicPrefs) {
      return null;
    }

    // Use stored personality analysis if available
    let personalityAnalysis = musicPrefs.personalityAnalysis || undefined;

    // If no stored analysis but Spotify is connected, generate and store new analysis
    if (!personalityAnalysis && musicPrefs.spotifyConnected) {
      try {
        // Get director profile to find user ID
        const [directorProfile] = await db
          .select()
          .from(directorProfiles)
          .where(eq(directorProfiles.id, directorId));

        if (directorProfile) {
          // Import the music personality controller function
          const { generateMusicPersonalityAnalysis } = await import('../controllers/music-personality-controller');
          
          // Create a mock request object for the analysis
          const mockReq = {
            params: { userId: directorProfile.userId.toString() }
          } as { params: { userId: string } };

          const mockRes = {
            status: () => ({ json: (data: unknown) => data }),
            json: (data: unknown) => data
          } as unknown as Response;

          try {
            const analysisResult = await generateMusicPersonalityAnalysis(mockReq as any, mockRes);
            if (analysisResult && typeof analysisResult === 'object' && 'creativity' in analysisResult) {
              personalityAnalysis = {
                creativity: (analysisResult as any).creativity,
                energy: (analysisResult as any).energy,
                mood: (analysisResult as any).mood,
                workingStyle: (analysisResult as any).workingStyle,
                summary: (analysisResult as any).summary
              };

              // Store the generated analysis for future use
              await db
                .update(directorMusicPreferences)
                .set({
                  personalityAnalysisGeneratedAt: new Date(),
                })
                .where(eq(directorMusicPreferences.directorId, directorId));

              console.log(`Generated and stored personality analysis for director ${directorId}`);
            }
          } catch (error) {
            console.log(`Could not generate personality analysis for director ${directorId}: ${error}`);
          }
        }
      } catch (error) {
        console.log(`Error getting personality analysis: ${error}`);
      }
    }

    return {
      spotifyConnected: musicPrefs.spotifyConnected || false,
      spotifyUserId: musicPrefs.spotifyUserId,
      genres: musicPrefs.genres,
      artists: musicPrefs.artists,
      personalityAnalysis
    };
  } catch (error) {
    console.error(`Error fetching music personality data for director ${directorId}:`, error);
    return null;
  }
}

/**
 * Fetch complete questionnaire data for a director
 */
export async function getDirectorQuestionnaireData(directorId: number): Promise<DirectorQuestionnaireData | null> {
  // First, check if the questionnaire exists
  const [questionnaireRecord] = await db
    .select()
    .from(directorQuestionnaires)
    .where(eq(directorQuestionnaires.directorId, directorId));

  if (!questionnaireRecord) {
    return null;
  }

  // Get creative style data
  const [creativeStyle] = await db
    .select()
    .from(directorCreativeStyles)
    .where(eq(directorCreativeStyles.id, questionnaireRecord.creativeStyleId!));

  // Get project preferences data
  const [projectPreferences] = await db
    .select()
    .from(directorProjectPreferences)
    .where(eq(directorProjectPreferences.id, questionnaireRecord.projectPreferenceId!));

  // Get working style data
  const [workingStyle] = await db
    .select()
    .from(directorWorkingStyles)
    .where(eq(directorWorkingStyles.id, questionnaireRecord.workingStyleId!));

  // Get career focus data
  const [careerFocus] = await db
    .select()
    .from(directorCareerFocus)
    .where(eq(directorCareerFocus.id, questionnaireRecord.careerFocusId!));

  // Get open-ended responses
  const [openEndedResponses] = await db
    .select()
    .from(directorOpenEndedResponses)
    .where(eq(directorOpenEndedResponses.id, questionnaireRecord.openEndedResponseId!));

  if (!creativeStyle || !projectPreferences || !workingStyle || !careerFocus || !openEndedResponses) {
    return null;
  }

  // Format the data in our JSON structure
  return {
    directorId,
    profile: {
      creativeStyle: {
        visualStyles: creativeStyle.visualStyles,
        influences: {
          directors: creativeStyle.influencingDirectors,
          influenceAspects: creativeStyle.influenceAspects,
        },
      },
      projectPreferences: {
        projectTypeRankings: projectPreferences.projectTypeRankings,
        projectTypesAvoid: projectPreferences.projectTypesAvoid,
        productionScenarios: projectPreferences.productionScenarios,
      },
      workingStyle: {
        directingStyle: workingStyle.directingStyle,
        nonProfessionalTalentApproach: workingStyle.talentApproach,
        clientCollaboration: workingStyle.clientCollaboration,
      },
      careerFocus: {
        developmentAreas: careerFocus.developmentAreas,
        projectScalePreference: careerFocus.projectScalePreference,
      },
      openEndedResponses: {
        directorMotivation: openEndedResponses.directorMotivation,
        commercialSuccessDefinition: openEndedResponses.commercialSuccessDefinition,
        reelSelectionCriteria: openEndedResponses.reelSelectionCriteria,
        problemSolvingExample: openEndedResponses.problemSolvingExample,
        preferredBriefType: openEndedResponses.preferredBriefType,
        visualStorytellingApproach: openEndedResponses.visualStorytellingApproach,
        uniqueDirectorialQuality: openEndedResponses.uniqueDirectorialQuality,
      },
    },
  };
}

/**
 * Get project data with tags for matching
 */
export async function getProjectData(projectId: number): Promise<ProjectData | null> {
  // Get project details
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId));

  if (!project) {
    return null;
  }

  // Get project tags
  const projectTagsData = await db
    .select({
      tagName: tags.name,
    })
    .from(projectTags)
    .innerJoin(tags, eq(projectTags.tagId, tags.id))
    .where(eq(projectTags.projectId, projectId));

  return {
    id: project.id,
    title: project.title,
    description: project.description,
    brief: project.brief,
    creativeLinks: project.creativeLinks,
    budgetMin: project.budgetMin,
    budgetMax: project.budgetMax,
    projectType: Array.isArray(project.projectType) ? project.projectType.join(', ') : project.projectType,
    location: project.location,
    buildRequired: project.buildRequired,
    tags: projectTagsData.map(tag => tag.tagName),
  };
}

/**
 * Get all available directors with their tags
 */
export async function getAllDirectorsWithTags() {
  // Simplified version without aggregation - we'll handle the grouping in JS
  const result = await db
    .select({
      id: directorProfiles.id,
      userId: directorProfiles.userId,
      tagId: tags.id,
      tagName: tags.name,
      tagType: tags.type,
      tagCategory: tags.category,
    })
    .from(directorProfiles)
    .leftJoin(directorTags, eq(directorProfiles.id, directorTags.directorId))
    .leftJoin(tags, eq(directorTags.tagId, tags.id));
    
  // Group results by director
  const directorsMap = new Map();
  
  for (const row of result) {
    if (!directorsMap.has(row.id)) {
      directorsMap.set(row.id, {
        id: row.id,
        userId: row.userId,
        tags: [],
      });
    }
    
    // Only add tag if it exists
    if (row.tagId) {
      const director = directorsMap.get(row.id);
      director.tags.push({
        id: row.tagId,
        name: row.tagName,
        type: row.tagType,
        category: row.tagCategory,
      });
    }
  }
  
  return Array.from(directorsMap.values());
}

/**
 * Traditional tag-based matching algorithm
 * Calculates a match score based on overlapping tags
 */
export async function calculateTagMatchScore(projectId: number, directorId: number): Promise<number> {
  // Get project tags
  const projectTagsData = await db
    .select({
      tagId: projectTags.tagId,
      tagName: tags.name,
      tagCategory: tags.category,
    })
    .from(projectTags)
    .innerJoin(tags, eq(projectTags.tagId, tags.id))
    .where(eq(projectTags.projectId, projectId));

  // Get director tags
  const directorTagsData = await db
    .select({
      tagId: directorTags.tagId,
      tagName: tags.name,
      tagCategory: tags.category,
    })
    .from(directorTags)
    .innerJoin(tags, eq(directorTags.tagId, tags.id))
    .where(eq(directorTags.directorId, directorId));

  // If either has no tags, return 0 match
  if (projectTagsData.length === 0 || directorTagsData.length === 0) {
    return 0;
  }

  // Calculate match score by category with weights
  const categoryWeights = {
    style: 3,
    industry: 2,
    experience: 2,
    location: 1.5,
    awards: 1,
  };

  let totalScore = 0;
  let maxPossibleScore = 0;

  // Group project tags by category
  const projectTagsByCategory: Record<string, string[]> = {};
  for (const tag of projectTagsData) {
    if (!projectTagsByCategory[tag.tagCategory]) {
      projectTagsByCategory[tag.tagCategory] = [];
    }
    projectTagsByCategory[tag.tagCategory].push(tag.tagName);
  }

  // Group director tags by category
  const directorTagsByCategory: Record<string, string[]> = {};
  for (const tag of directorTagsData) {
    if (!directorTagsByCategory[tag.tagCategory]) {
      directorTagsByCategory[tag.tagCategory] = [];
    }
    directorTagsByCategory[tag.tagCategory].push(tag.tagName);
  }

  // Calculate score by category
  for (const category in projectTagsByCategory) {
    const weight = categoryWeights[category as keyof typeof categoryWeights] || 1;
    const projectTags = projectTagsByCategory[category];
    const directorTags = directorTagsByCategory[category] || [];
    
    // Count matching tags
    let matchingTags = 0;
    for (const tag of projectTags) {
      if (directorTags.includes(tag)) {
        matchingTags++;
      }
    }
    
    // Calculate category score
    const categoryMaxScore = projectTags.length * weight;
    const categoryActualScore = matchingTags * weight;
    
    totalScore += categoryActualScore;
    maxPossibleScore += categoryMaxScore;
  }

  // Calculate final percentage (0-100)
  const matchPercentage = maxPossibleScore > 0 
    ? Math.round((totalScore / maxPossibleScore) * 100) 
    : 0;

  return matchPercentage;
}

/**
 * AI-powered semantic matching using OpenAI's API
 */
export async function calculateAIMatchScore(projectId: number, directorId: number): Promise<number> {
  // Get project data
  const projectData = await getProjectData(projectId);
  if (!projectData) {
    throw new Error(`Project with ID ${projectId} not found`);
  }

  // Get director questionnaire data
  const directorData = await getDirectorQuestionnaireData(directorId);
  if (!directorData) {
    // Fall back to tag matching if questionnaire not available
    return calculateTagMatchScore(projectId, directorId);
  }

  // Get music personality data for enhanced matching
  const musicPersonalityData = await getDirectorMusicPersonalityData(directorId);

  // Create a prompt for OpenAI that includes music personality insights
  const prompt = `
You are an expert in matching film directors with commercial projects based on their styles, preferences, experience, and creative personality traits.

Here is a project brief:
Project Title: ${projectData.title}
Project Description: ${projectData.description}
Brief: ${projectData.brief || 'Not provided'}
Project Type: ${projectData.projectType || 'Not specified'}
Budget Range: ${projectData.budgetMin ? '$' + projectData.budgetMin.toLocaleString() : 'N/A'} - ${projectData.budgetMax ? '$' + projectData.budgetMax.toLocaleString() : 'N/A'}
Location: ${projectData.location || 'Not specified'}
Build Required: ${projectData.buildRequired ? 'Yes' : 'No'}
Tags: ${projectData.tags.join(', ')}

Director Profile & Questionnaire Data:
${JSON.stringify(directorData.profile, null, 2)}

${musicPersonalityData?.personalityAnalysis ? `
Creative Personality Analysis (Based on Music Preferences):
- Creativity Score: ${musicPersonalityData.personalityAnalysis.creativity.score}/100
- Creative Traits: ${musicPersonalityData.personalityAnalysis.creativity.traits.join(', ')}
- Creativity Description: ${musicPersonalityData.personalityAnalysis.creativity.description}
- Energy Level: ${musicPersonalityData.personalityAnalysis.energy.score}/100 - ${musicPersonalityData.personalityAnalysis.energy.description}
- Primary Mood: ${musicPersonalityData.personalityAnalysis.mood.primary}
- Secondary Mood: ${musicPersonalityData.personalityAnalysis.mood.secondary}
- Mood Description: ${musicPersonalityData.personalityAnalysis.mood.description}
- Working Style Type: ${musicPersonalityData.personalityAnalysis.workingStyle.type}
- Working Style Description: ${musicPersonalityData.personalityAnalysis.workingStyle.description}
- Project Recommendations: ${musicPersonalityData.personalityAnalysis.workingStyle.recommendations.join(', ')}
- Personality Summary: ${musicPersonalityData.personalityAnalysis.summary}

Musical Background:
- Spotify Connected: ${musicPersonalityData.spotifyConnected ? 'Yes' : 'No'}
- Preferred Genres: ${musicPersonalityData.genres?.join(', ') || 'Not available'}
- Top Artists: ${musicPersonalityData.artists?.join(', ') || 'Not available'}
` : musicPersonalityData ? `
Musical Background:
- Spotify Connected: ${musicPersonalityData.spotifyConnected ? 'Yes' : 'No'}
- Preferred Genres: ${musicPersonalityData.genres?.join(', ') || 'Not available'}
- Top Artists: ${musicPersonalityData.artists?.join(', ') || 'Not available'}
- Note: Detailed personality analysis not available
` : `
Musical Background: Not available
`}

Based on this information, calculate a match score from 0-100 that represents how well this director matches the project needs.

In your analysis, consider:
1. How well the director's visual style aligns with the project requirements
2. Whether the project type matches the director's preferences and rankings
3. If the director's working style is appropriate for this specific project
4. Whether the director's responses to open-ended questions suggest they would be successful with this project
5. Any potential red flags or mismatches (e.g., the project falls into categories the director avoids)
${musicPersonalityData?.personalityAnalysis ? `
6. CREATIVE PERSONALITY MATCH: How the director's creativity score, energy level, and mood align with the project's creative demands
7. WORKING STYLE COMPATIBILITY: Whether the director's personality-based working style fits the project's collaboration needs
8. ENERGY & PACE ALIGNMENT: How the director's energy level matches the project's pace and intensity requirements
9. MOOD & TONE MATCH: Whether the director's mood characteristics align with the project's desired emotional tone
10. MUSIC-BASED INSIGHTS: How the director's musical preferences provide additional context for creative compatibility
` : `
6. Focus primarily on the questionnaire responses, professional experience, and portfolio alignment
7. Consider the director's stated working style and project preferences as the main indicators of compatibility
8. Note: Music personality data not available - base analysis on traditional filmmaking criteria
`}

Provide your match score as a JSON object with this structure:
{
  "matchScore": [numeric score between 0-100],
  "rationale": [explanation of the score],
  "strengths": [array of matching strengths],
  "weaknesses": [array of potential concerns]
}
`;

  // Verify that the OpenAI API key is available
  if (!process.env.OPENAI_API_KEY) {
    console.warn("OpenAI API key is not available. Falling back to basic tag matching.");
    // Fall back to basic tag matching
    return calculateTagMatchScore(projectId, directorId);
  }
  
  try {
    // Using the latest OpenAI model for enhanced matching accuracy
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        { role: "system", content: "You are an AI specializing in matching film directors to commercial projects. Always be objective and analytical." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    // Extract the JSON response
    const content = response.choices[0].message.content;
    if (!content) {
      console.warn("Empty response from OpenAI. Falling back to basic tag matching.");
      return calculateTagMatchScore(projectId, directorId);
    }

    try {
      const matchResult = JSON.parse(content);
      
      // Validate that the matchScore is a number
      if (typeof matchResult.matchScore !== 'number') {
        console.warn("Invalid match score in OpenAI response. Falling back to basic tag matching.");
        return calculateTagMatchScore(projectId, directorId);
      }
      
      // Return just the match score, ensuring it's within the expected range
      return Math.max(0, Math.min(100, matchResult.matchScore));
    } catch (parseError) {
      console.error("Error parsing OpenAI response:", parseError);
      return calculateTagMatchScore(projectId, directorId);
    }
  } catch (error) {
    console.error("Error with OpenAI API:", error);
    // Fall back to tag matching if AI matching fails
    return calculateTagMatchScore(projectId, directorId);
  }
}

/**
 * Get detailed AI match analysis with explanation
 */
export async function getDetailedAIMatchAnalysis(projectId: number, directorId: number) {
  // Get project data
  const projectData = await getProjectData(projectId);
  if (!projectData) {
    throw new Error(`Project with ID ${projectId} not found`);
  }

  // Get director questionnaire data
  const directorData = await getDirectorQuestionnaireData(directorId);
  if (!directorData) {
    throw new Error(`Director questionnaire data not found for director ID ${directorId}`);
  }

  // Create a prompt for OpenAI
  const prompt = `
You are an expert in matching film directors with commercial projects based on their styles, preferences, and experience.

Here is a project brief:
Project Title: ${projectData.title}
Project Description: ${projectData.description}
Brief: ${projectData.brief || 'Not provided'}
Project Type: ${projectData.projectType || 'Not specified'}
Budget Range: ${projectData.budgetMin ? '$' + projectData.budgetMin.toLocaleString() : 'N/A'} - ${projectData.budgetMax ? '$' + projectData.budgetMax.toLocaleString() : 'N/A'}
Location: ${projectData.location || 'Not specified'}
Build Required: ${projectData.buildRequired ? 'Yes' : 'No'}
Tags: ${projectData.tags.join(', ')}

And here is information about a director:
${JSON.stringify(directorData.profile, null, 2)}

Analyze in detail how well this director matches this project. Provide a thorough analysis with the following structure:

1. Overall match score (0-100)
2. Key strengths - why this director would be good for the project
3. Potential concerns - areas where there might not be alignment
4. Specific project elements that align with the director's questionnaire responses
5. Summary of fit

Return your analysis as a JSON object with the following structure:
{
  "matchScore": [numeric score between 0-100],
  "summary": [1-2 sentence overall assessment],
  "strengths": [array of 3-5 key strengths],
  "concerns": [array of 0-3 potential concerns],
  "alignmentDetails": {
    "creativeStyle": [assessment of creative style match],
    "projectType": [assessment of project type match],
    "workingStyle": [assessment of working style match],
    "expertise": [assessment of expertise match]
  },
  "detailedRationale": [paragraph explaining the match in detail]
}
`;

  // Check if OpenAI API key is available
  if (!process.env.OPENAI_API_KEY) {
    console.warn("OpenAI API key is not available. Returning fallback analysis.");
    // Return a fallback analysis
    return {
      matchScore: 50,
      summary: "Basic compatibility assessment (OpenAI API key not available).",
      strengths: [
        "Director is available for projects of this type.",
        "Location compatibility based on basic information."
      ],
      concerns: [
        "Detailed AI analysis not available due to missing API key."
      ],
      alignmentDetails: {
        creativeStyle: "Cannot assess without AI analysis.",
        projectType: "Basic compatibility assumed.",
        workingStyle: "Unknown without detailed analysis.",
        expertise: "Cannot evaluate without AI analysis."
      },
      detailedRationale: "This is a basic compatibility assessment. For more detailed analysis, please ensure the OpenAI API key is configured."
    };
  }

  try {
    // Using the latest OpenAI model for detailed match analysis
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        { role: "system", content: "You are an AI specializing in matching film directors to commercial projects. Provide detailed, nuanced analysis." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    // Extract the JSON response
    const content = response.choices[0].message.content;
    if (!content) {
      console.warn("Empty response from OpenAI. Returning fallback analysis.");
      // Return a fallback analysis
      return {
        matchScore: 50,
        summary: "Basic compatibility assessment (AI analysis unavailable).",
        strengths: [
          "Director is available for projects of this type.",
          "Location compatibility based on basic information."
        ],
        concerns: [
          "Detailed AI analysis not available due to API error."
        ],
        alignmentDetails: {
          creativeStyle: "Cannot assess without AI analysis.",
          projectType: "Basic compatibility assumed.",
          workingStyle: "Unknown without detailed analysis.",
          expertise: "Cannot evaluate without AI analysis."
        },
        detailedRationale: "This is a basic compatibility assessment. The AI analysis service encountered an error."
      };
    }

    try {
      const result = JSON.parse(content);
      
      // Validate the result has the required fields
      if (!result.matchScore || !result.summary || !result.strengths) {
        console.warn("Invalid response structure from OpenAI. Returning fallback analysis.");
        return {
          matchScore: 50,
          summary: "Basic compatibility assessment (invalid AI response).",
          strengths: [
            "Director is available for projects of this type.",
            "Location compatibility based on basic information."
          ],
          concerns: [
            "Detailed AI analysis not available due to invalid response structure."
          ],
          alignmentDetails: {
            creativeStyle: "Cannot assess due to invalid AI response.",
            projectType: "Basic compatibility assumed.",
            workingStyle: "Unknown due to invalid AI response.",
            expertise: "Cannot evaluate due to invalid AI response."
          },
          detailedRationale: "This is a basic compatibility assessment. The AI analysis returned an invalid response structure."
        };
      }
      
      return result;
    } catch (parseError) {
      console.error("Error parsing OpenAI response:", parseError);
      return {
        matchScore: 50,
        summary: "Basic compatibility assessment (JSON parse error).",
        strengths: [
          "Director is available for projects of this type.",
          "Location compatibility based on basic information."
        ],
        concerns: [
          "Detailed AI analysis not available due to response parsing error."
        ],
        alignmentDetails: {
          creativeStyle: "Cannot assess due to JSON parsing error.",
          projectType: "Basic compatibility assumed.",
          workingStyle: "Unknown due to JSON parsing error.",
          expertise: "Cannot evaluate due to JSON parsing error."
        },
        detailedRationale: "This is a basic compatibility assessment. There was an error parsing the AI analysis response."
      };
    }
  } catch (error) {
    console.error("Error with OpenAI API:", error);
    // Return a fallback analysis rather than throwing
    return {
      matchScore: 50,
      summary: "Basic compatibility assessment (AI service error).",
      strengths: [
        "Director is available for projects of this type.",
        "Location compatibility based on basic information."
      ],
      concerns: [
        "Detailed AI analysis not available due to service error."
      ],
      alignmentDetails: {
        creativeStyle: "Cannot assess without AI analysis.",
        projectType: "Basic compatibility assumed.",
        workingStyle: "Unknown without detailed analysis.",
        expertise: "Cannot evaluate without AI analysis."
      },
      detailedRationale: "This is a basic compatibility assessment. The AI analysis service encountered an error: " + 
        (error instanceof Error ? error.message : String(error))
    };
  }
}

/**
 * Enhanced semantic tag matching using OpenAI to understand relationships
 * between project tags and director tags that may not be exact matches
 */
export async function calculateEnhancedTagMatchScore(projectId: number, directorId: number): Promise<{
  score: number;
  matches: Array<{
    projectTag: string;
    directorTag: string;
    relevanceScore: number;
    explanation: string;
  }>;
}> {
  // Get project tags
  const projectTagsData = await db
    .select({
      tagId: projectTags.tagId,
      tagName: tags.name,
      tagCategory: tags.category,
    })
    .from(projectTags)
    .innerJoin(tags, eq(projectTags.tagId, tags.id))
    .where(eq(projectTags.projectId, projectId));

  // Get director tags
  const directorTagsData = await db
    .select({
      tagId: directorTags.tagId,
      tagName: tags.name,
      tagCategory: tags.category,
    })
    .from(directorTags)
    .innerJoin(tags, eq(directorTags.tagId, tags.id))
    .where(eq(directorTags.directorId, directorId));

  // If either has no tags, return 0 match
  if (projectTagsData.length === 0 || directorTagsData.length === 0) {
    return { score: 0, matches: [] };
  }

  // Group tags by category
  const projectTagsByCategory: Record<string, string[]> = {};
  for (const tag of projectTagsData) {
    if (!projectTagsByCategory[tag.tagCategory]) {
      projectTagsByCategory[tag.tagCategory] = [];
    }
    projectTagsByCategory[tag.tagCategory].push(tag.tagName);
  }

  const directorTagsByCategory: Record<string, string[]> = {};
  for (const tag of directorTagsData) {
    if (!directorTagsByCategory[tag.tagCategory]) {
      directorTagsByCategory[tag.tagCategory] = [];
    }
    directorTagsByCategory[tag.tagCategory].push(tag.tagName);
  }

  // Calculate match score by category with weights
  const categoryWeights = {
    style: 3,
    industry: 2, 
    experience: 2,
    location: 1.5,
    awards: 1,
  };

  // Create a prompt for OpenAI to analyze tag relationships
  const prompt = `
I need to match a commercial project with potential directors based on their tags.

Project Tags:
${Object.entries(projectTagsByCategory)
  .map(([category, tags]) => `${category.toUpperCase()}: ${tags.join(', ')}`)
  .join('\n')}

Director Tags:
${Object.entries(directorTagsByCategory)
  .map(([category, tags]) => `${category.toUpperCase()}: ${tags.join(', ')}`)
  .join('\n')}

Please analyze the semantic relationships between the project tags and director tags by category.
For each project tag, find the most semantically related director tag(s) even if they're not exact matches.
Consider industry knowledge and contextual relationships (e.g., "Automotive" is related to "Luxury Car Brands").

For each category with the same tag type, generate a relevance score from 0-1 that indicates how closely the director's tags align with the project's needs.
Return a JSON object with the following structure:
{
  "overallScore": [overall match percentage from 0-100],
  "categoryScores": {
    "style": [score from 0-1],
    "industry": [score from 0-1],
    "experience": [score from 0-1],
    "location": [score from 0-1],
    "awards": [score from 0-1]
  },
  "matches": [
    {
      "projectTag": [project tag],
      "directorTag": [director tag],
      "relevanceScore": [score from 0-1],
      "explanation": [brief explanation of the relationship]
    },
    ...
  ]
}
`;

  // Verify that the OpenAI API key is available
  if (!process.env.OPENAI_API_KEY) {
    console.warn("OpenAI API key is not available. Falling back to basic tag matching.");
    // Fall back to basic tag matching
    const fallbackScore = await calculateTagMatchScore(projectId, directorId);
    return {
      score: fallbackScore,
      matches: [
        {
          projectTag: "Fallback matching used",
          directorTag: "OpenAI API key not found",
          relevanceScore: 0,
          explanation: "Basic tag matching was used instead of semantic analysis."
        }
      ]
    };
  }
  
  try {
    // Using the latest OpenAI model for enhanced tag relationship analysis
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        { 
          role: "system", 
          content: "You are an AI specializing in understanding the relationships between tags in the commercial film industry. You have deep knowledge of how different styles, industries, and experiences relate to each other in film production." 
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    // Extract the JSON response
    const content = response.choices[0].message.content;
    if (!content) {
      console.warn("Empty response from OpenAI. Falling back to basic tag matching.");
      const fallbackScore = await calculateTagMatchScore(projectId, directorId);
      return {
        score: fallbackScore,
        matches: [
          {
            projectTag: "Fallback matching used",
            directorTag: "Empty OpenAI response",
            relevanceScore: 0,
            explanation: "Basic tag matching was used due to empty API response."
          }
        ]
      };
    }

    try {
      const result = JSON.parse(content);
      
      // Validate the result has the expected structure
      if (!result.overallScore || !Array.isArray(result.matches)) {
        console.warn("Invalid response structure from OpenAI. Falling back to basic tag matching.");
        const fallbackScore = await calculateTagMatchScore(projectId, directorId);
        return {
          score: fallbackScore,
          matches: [
            {
              projectTag: "Fallback matching used",
              directorTag: "Invalid OpenAI response structure",
              relevanceScore: 0,
              explanation: "Basic tag matching was used due to invalid API response structure."
            }
          ]
        };
      }
      
      return {
        score: result.overallScore,
        matches: result.matches
      };
    } catch (parseError) {
      console.error("Error parsing OpenAI response:", parseError);
      const fallbackScore = await calculateTagMatchScore(projectId, directorId);
      return {
        score: fallbackScore,
        matches: [
          {
            projectTag: "Fallback matching used",
            directorTag: "JSON parse error",
            relevanceScore: 0,
            explanation: "Basic tag matching was used due to JSON parsing error."
          }
        ]
      };
    }
  } catch (error) {
    console.error("Error with semantic tag matching:", error);
    // Fall back to traditional tag matching
    const fallbackScore = await calculateTagMatchScore(projectId, directorId);
    return { score: fallbackScore, matches: [] };
  }
}

/**
 * Find the best director matches for a project using enhanced tag matching
 */
export async function findBestDirectorMatches(projectId: number, limit: number = 10, useEnhancedMatching: boolean = true) {
  // Get all available directors
  const availableDirectors = await getAllDirectorsWithTags();
  
  // Calculate match scores for each director
  const matchResults = await Promise.all(
    availableDirectors.map(async (director) => {
      try {
        let matchScore = 0;
        let matchDetails = null;
        
        // Use enhanced matching if requested, otherwise fall back to standard methods
        if (useEnhancedMatching) {
          try {
            // First try the enhanced semantic tag matching
            const enhancedResult = await calculateEnhancedTagMatchScore(projectId, director.id);
            matchScore = enhancedResult.score;
            matchDetails = enhancedResult.matches;
          } catch (error) {
            console.error(`Enhanced matching failed for director ${director.id}:`, error);
            // If enhanced matching fails, try AI questionnaire matching
            try {
              matchScore = await calculateAIMatchScore(projectId, director.id);
            } catch (innerError) {
              console.error(`AI matching also failed for director ${director.id}:`, innerError);
              // Finally fall back to simple tag matching
              matchScore = await calculateTagMatchScore(projectId, director.id);
            }
          }
        } else {
          // Just use the original AI matching if enhanced matching not requested
          try {
            matchScore = await calculateAIMatchScore(projectId, director.id);
          } catch (error) {
            console.error(`AI matching failed for director ${director.id}:`, error);
            // Fall back to simple tag matching
            matchScore = await calculateTagMatchScore(projectId, director.id);
          }
        }
        
        return {
          directorId: director.id,
          userId: director.userId,
          matchScore,
          matchDetails
        };
      } catch (error) {
        console.error(`All matching methods failed for director ${director.id}:`, error);
        // If everything fails, return a zero score
        return {
          directorId: director.id,
          userId: director.userId,
          matchScore: 0,
          matchDetails: null
        };
      }
    })
  );
  
  // Sort by match score (descending) and return top matches
  return matchResults
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}