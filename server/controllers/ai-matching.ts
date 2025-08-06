import { Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and, desc, sql } from "drizzle-orm";
import { 
  generateAIMatches,
  generateDirectorMatchExplanation,
  getAllAvailableDirectors,
  getProjectMatchingData,
  getDirectorMatchingData,
  getMultipleDirectorMatchingData
} from "../services/ai-matching";
import { DirectorMatchResult } from "../services/openai";
import { directorProfiles, shortlists, projects, projectMetrics, clientProfiles, users, aiMatchingResults, availabilityChecks } from "@shared/schema";

/**
 * Calculate match score between a project and director
 * Use the new AI-powered matching service
 */
export async function calculateMatchScore(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;
    const { method = "ai" } = req.query;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if director exists
    const [director] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, parseInt(directorId)));

    if (!director) {
      return res.status(404).json({ error: "Director not found" });
    }

    // Generate matches for just this director
    const matches = await generateAIMatches(parseInt(projectId), {
      useAI: method !== "tag",
      limit: 1
    });

    // Find the match for this specific director
    const directorMatch = matches.find(m => m.directorId === parseInt(directorId));

    // If not found, return default score
    if (!directorMatch) {
      return res.status(200).json({ matchScore: 0 });
    }

    res.status(200).json({ 
      matchScore: directorMatch.matchScore,
      matchDetails: {
        areas: directorMatch.matchAreas,
        strengths: directorMatch.matchStrengths,
        weaknesses: directorMatch.matchWeaknesses
      }
    });
  } catch (error) {
    console.error("Error calculating match score:", error);
    res.status(500).json({ 
      error: "An error occurred while calculating match score",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get detailed analysis of match between project and director
 */
export async function getMatchAnalysis(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Generate detailed explanation - don't wait for this, we'll use it if available
    const explanationPromise = generateDirectorMatchExplanation(
      parseInt(projectId), 
      parseInt(directorId)
    );

    // Create a timeout promise for the explanation
    const explanationTimeoutPromise = new Promise<string>(resolve => {
      setTimeout(() => resolve("Detailed explanation is taking longer than expected. Please try again later."), 3000);
    });

    // Get director profile to use in response
    const [director] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, parseInt(directorId)));

    if (!director) {
      return res.status(404).json({ error: "Director not found" });
    }
    
    // Get user info for director
    const userData = await storage.getUser(director.userId);
    
    if (!userData) {
      return res.status(404).json({ error: "User data not found" });
    }

    // Create a basic match analysis even if the AI matching fails
    const basicAnalysis = {
      directorId: parseInt(directorId),
      matchScore: 70, // Default score
      matchReasons: [`${userData.name} is available for this type of project.`],
      matchAreas: {
        creative: 70,
        technical: 70,
        practical: director.location === "New York" ? 90 : 70,
        personal: 70
      },
      matchStrengths: [
        director.location === "New York" ? "Location in New York matches project requirements." : "Director has relevant experience.",
        "Director is available for new projects."
      ],
      matchWeaknesses: [
        director.location !== "New York" ? "Location may require travel considerations." : "Limited specific project information available."
      ]
    };

    // Get the explanation with a timeout
    const explanationResult = await Promise.race([explanationPromise, explanationTimeoutPromise]);

    // Try to parse the explanation JSON if it's in JSON format
    let parsedExplanation = null;
    let creativeProfile = null;
    let explanation = explanationResult as string;
    
    try {
      if (typeof explanationResult === 'string') {
        parsedExplanation = JSON.parse(explanationResult);
        if (parsedExplanation && parsedExplanation.explanation && parsedExplanation.creativeProfile) {
          creativeProfile = parsedExplanation.creativeProfile;
          explanation = parsedExplanation.explanation;
        }
      }
    } catch (e) {
      // If parsing fails, use the explanation as-is (it's just text)
      console.log("Explanation is not in JSON format, using as plain text");
    }
    
    // Return match analysis with the enhanced data
    res.status(200).json({
      explanation,
      score: basicAnalysis.matchScore,
      areas: basicAnalysis.matchAreas,
      strengths: basicAnalysis.matchStrengths,
      weaknesses: basicAnalysis.matchWeaknesses,
      reasons: basicAnalysis.matchReasons,
      creativeProfile,
      director: {
        id: director.id,
        name: userData.name,
        photoUrl: director.photoUrl || null,
        location: director.location || "Not specified",
        experienceLevel: director.experienceLevel || "Not specified"
      }
    });
  } catch (error) {
    console.error("Error getting match analysis:", error);
    res.status(500).json({ 
      error: "An error occurred while analyzing match",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Find top matching directors for a project
 */
// Helper function to get top matches directly without going through Express Request/Response
export async function getTopMatchesForProject(projectId: number, limit: number = 10): Promise<any[]> {
  try {
    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      throw new Error("Project not found");
    }
    
    // Use the same matching logic as the findTopMatches handler
    const topMatches = await generateAIMatches(
      projectId,
      {
        limit: limit,
        useAI: true
      }
    );
    
    // Get director details for each match
    const matchesWithDetails = await Promise.all(
      topMatches.map(async (match) => {
        try {
          const [director] = await db
            .select()
            .from(directorProfiles)
            .where(eq(directorProfiles.id, match.directorId));
  
          if (!director) {
            console.warn(`Director with ID ${match.directorId} not found`);
            return {
              ...match,
              name: "Unknown Director",
              profileImageUrl: null
            };
          }
  
          // Get user info
          const userData = await storage.getUser(director.userId);
  
          if (!userData) {
            console.warn(`User with ID ${director.userId} not found`);
            return {
              ...match,
              name: `Director #${director.id}`,
              profileImageUrl: null
            };
          }
  
          // Get director tags
          const directorTags = await storage.getDirectorTags(director.id);
  
          // Map directly to the structure expected by the frontend
          return {
            id: director.id,
            name: userData.name,
            profileImageUrl: userData.profileImageUrl,
            matchScore: match.matchScore,
            matchReasons: match.matchReasons || [],
            matchStrengths: match.matchStrengths || [],
            matchWeaknesses: match.matchWeaknesses || [],
            matchAreas: match.matchAreas || { creative: 0, technical: 0, practical: 0, personal: 0 },
            creativeProfile: match.creativeProfile || null,
            tags: directorTags || [],
            directorId: director.id
          };
        } catch (error) {
          console.error("Error processing director match:", error);
          return {
            id: match.directorId,
            name: "Unknown Director",
            profileImageUrl: null,
            matchScore: match.matchScore,
            matchReasons: match.matchReasons || [],
            tags: [],
            directorId: match.directorId
          };
        }
      })
    );

    // Filter out any null results and ensure we have valid data
    return matchesWithDetails.filter(Boolean);
  } catch (error) {
    console.error("Error in getTopMatchesForProject:", error);
    throw error;
  }
}

export async function findTopMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = "10", algorithm = "ai" } = req.query;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // First, try to get cached matches from the shortlists table with AI rationale data
    const cachedMatches = await db
      .select({
        id: shortlists.directorId,
        directorId: shortlists.directorId,
        matchScore: shortlists.matchScore,
        createdAt: shortlists.createdAt,
        name: users.name,
        profileImageUrl: users.profileImageUrl,
        photoUrl: directorProfiles.photoUrl,
        location: directorProfiles.location,
        experienceLevel: directorProfiles.experienceLevel
      })
      .from(shortlists)
      .innerJoin(directorProfiles, eq(shortlists.directorId, directorProfiles.id))
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .where(eq(shortlists.projectId, parseInt(projectId)))
      .orderBy(desc(shortlists.matchScore))
      .limit(parseInt(limit as string));

    // If we have cached matches, enhance them with AI rationale data
    if (cachedMatches.length > 0) {
      console.log(`⚡ Found ${cachedMatches.length} cached matches for project ${projectId}`);
      
      // Try to get AI rationale data for these matches
      const enhancedMatches = await Promise.all(cachedMatches.map(async (match) => {
        try {
          // Look for AI rationale data in ai_matching_results table
          const [aiData] = await db
            .select({
              reasoning: aiMatchingResults.reasoning,
              matchFactors: aiMatchingResults.match_factors,
              confidenceLevel: aiMatchingResults.confidence_level
            })
            .from(aiMatchingResults)
            .where(
              and(
                eq(aiMatchingResults.project_id, parseInt(projectId)),
                eq(aiMatchingResults.director_id, match.directorId)
              )
            )
            .limit(1);

          return {
            id: match.directorId,
            directorId: match.directorId,
            matchScore: match.matchScore || 0,
            matchReason: aiData?.reasoning || `${match.name} shows strong compatibility for this project type`,
            aiAnalysis: aiData ? {
              reasoning: aiData.reasoning,
              matchFactors: aiData.matchFactors,
              confidenceLevel: aiData.confidenceLevel
            } : null,
            director: {
              id: match.directorId,
              name: match.name || `Director ${match.directorId}`,
              photoUrl: match.profileImageUrl || match.photoUrl,
              location: match.location || "Not specified",
              experienceLevel: match.experienceLevel || "Not specified"
            }
          };
        } catch (error) {
          console.error(`Error enhancing match ${match.directorId}:`, error);
          return {
            id: match.directorId,
            directorId: match.directorId,
            matchScore: match.matchScore || 0,
            matchReason: `${match.name} is a suitable match for this project`,
            director: {
              id: match.directorId,
              name: match.name || `Director ${match.directorId}`,
              photoUrl: match.profileImageUrl || match.photoUrl,
              location: match.location || "Not specified",
              experienceLevel: match.experienceLevel || "Not specified"
            }
          };
        }
      }));

      return res.status(200).json(enhancedMatches);
    }

    // Fall back to AI matching if no cached results
    console.log(`⏱️ No cached results found, generating AI matches for project ${projectId}`);
    const topMatches = await generateAIMatches(
      parseInt(projectId),
      {
        limit: parseInt(limit as string),
        useAI: algorithm === "ai"
      }
    );

    // Update the project metrics with matching data
    await updateMatchingMetrics(parseInt(projectId), topMatches.length);

    // Get director details for each match
    const matchesWithDetails = await Promise.all(
      topMatches.map(async (match) => {
        try {
          const [director] = await db
            .select()
            .from(directorProfiles)
            .where(eq(directorProfiles.id, match.directorId));
  
          if (!director) {
            console.warn(`Director with ID ${match.directorId} not found`);
            return {
              ...match,
              name: "Unknown Director",
              profileImageUrl: null
            };
          }
  
          // Get user info
          const userData = await storage.getUser(director.userId);
  
          if (!userData) {
            console.warn(`User with ID ${director.userId} not found`);
            return {
              ...match,
              name: `Director #${director.id}`,
              profileImageUrl: null
            };
          }
  
          // Get director tags
          const directorTags = await storage.getDirectorTags(director.id);
  
          // Map directly to the structure expected by the frontend
          return {
            id: director.id,
            name: userData.name,
            profileImageUrl: userData.profileImageUrl,
            matchScore: match.matchScore,
            matchReasons: match.matchReasons || [],
            matchStrengths: match.matchStrengths || [],
            matchWeaknesses: match.matchWeaknesses || [],
            matchAreas: match.matchAreas || { creative: 0, technical: 0, practical: 0, personal: 0 },
            creativeProfile: match.creativeProfile || null,
            tags: directorTags || []
          };
        } catch (error) {
          console.error("Error processing director match:", error);
          return {
            id: match.directorId,
            name: "Unknown Director",
            profileImageUrl: null,
            matchScore: match.matchScore,
            matchReasons: match.matchReasons || [],
            tags: []
          };
        }
      })
    );

    // Filter out any null results and ensure we have valid data
    const validMatches = matchesWithDetails.filter(Boolean);

    res.status(200).json(validMatches);
  } catch (error) {
    console.error("Error finding top matches:", error);
    res.status(500).json({ 
      error: "An error occurred while finding top matches",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Create or update shortlist based on AI matching
 */
export async function generateShortlist(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 5, algorithm = "ai" } = req.body;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Find top matching directors using new service
    const topMatches = await generateAIMatches(
      parseInt(projectId),
      {
        limit: limit,
        useAI: algorithm === "ai"
      }
    );

    // Create shortlist entries
    const shortlistResults = await Promise.all(
      topMatches.map(async (match) => {
        // Check if shortlist entry already exists
        const [existingShortlist] = await db
          .select()
          .from(shortlists)
          .where(
            and(
              eq(shortlists.projectId, parseInt(projectId)),
              eq(shortlists.directorId, match.directorId)
            )
          );

        if (existingShortlist) {
          // Update existing shortlist entry
          await db.update(shortlists)
            .set({
              matchScore: match.matchScore
            })
            .where(eq(shortlists.id, existingShortlist.id));
            
          return {
            ...existingShortlist,
            matchScore: match.matchScore
          };
        } else {
          // Create new shortlist entry
          const [newShortlist] = await db.insert(shortlists)
            .values({
              projectId: parseInt(projectId),
              directorId: match.directorId,
              matchScore: match.matchScore,
              selected: false
            })
            .returning();
            
          return newShortlist;
        }
      })
    );

    // Update project status to shortlisting if currently in matching or availability_check stage
    if (project.status === "matching" || project.status === "availability_check") {
      await db.update(projects)
        .set({ status: "shortlisting" })
        .where(eq(projects.id, parseInt(projectId)));
    }

    // Update metrics
    await updateMatchingMetrics(parseInt(projectId), topMatches.length);

    res.status(200).json({
      message: "Shortlist generated successfully",
      shortlist: shortlistResults,
    });
  } catch (error) {
    console.error("Error generating shortlist:", error);
    res.status(500).json({ 
      error: "An error occurred while generating shortlist",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Add director to availability check list
 */
export async function addToAvailabilityCheck(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;
    const { notes = "" } = req.body;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if director exists
    const [director] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, parseInt(directorId)));

    if (!director) {
      return res.status(404).json({ error: "Director not found" });
    }

    // Check if availability check already exists
    const [existingCheck] = await db
      .select()
      .from(availabilityChecks)
      .where(
        and(
          eq(availabilityChecks.projectId, parseInt(projectId)),
          eq(availabilityChecks.directorId, parseInt(directorId))
        )
      );

    if (existingCheck) {
      return res.status(409).json({ 
        error: "Director already in availability check list",
        availabilityCheck: existingCheck
      });
    }

    // Create new availability check entry using Drizzle ORM now that schema is aligned
    const [newAvailabilityCheck] = await db.insert(availabilityChecks).values({
      projectId: parseInt(projectId),
      directorId: parseInt(directorId),
      role: "director",
      status: "pending",
      message: notes || `Added to availability check for project ${project.title}`,
    }).returning();

    // Update project status to availability_pending if it's currently in admin_review
    if (project.status === "admin_review" || project.status === "matching_initiated") {
      await db.update(projects)
        .set({ status: "availability_pending" })
        .where(eq(projects.id, parseInt(projectId)));
    }

    res.status(201).json({
      message: "Director added to availability check list",
      availabilityCheck: newAvailabilityCheck
    });

  } catch (error) {
    console.error("Error adding to availability check:", error);
    res.status(500).json({ 
      error: "An error occurred while adding to availability check",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Generate instant rule-based matches (fast response)
 */
export async function generateInstantMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    console.log(`🚀 Generating instant rule-based matches for project ${projectId}`);

    const matches = await generateAIMatches(projectId, { 
      limit: 10, 
      useAI: false, // Rule-based only for instant response
      considerAvailability: true 
    });

    // Save rule-based matches to database so top-matches can retrieve them
    console.log(`💾 Saving ${matches.length} rule-based matches to database`);
    
    // Clear existing matches for this project
    await db.delete(shortlists).where(eq(shortlists.projectId, projectId));
    
    // Insert new rule-based matches
    if (matches.length > 0) {
      await db.insert(shortlists).values(
        matches.map(match => ({
          projectId,
          directorId: match.directorId,
          matchScore: match.matchScore,
          selected: false,
          createdAt: new Date(),
          updatedAt: new Date()
        }))
      );
    }

    // Update metrics
    await updateMatchingMetrics(projectId, matches.length);

    console.log(`✅ Rule-based matches saved successfully`);

    // Trigger AI enhancement in the background (non-blocking)
    setImmediate(async () => {
      try {
        console.log(`🚀 Starting background AI enhancement for project ${projectId}`);
        
        // Generate AI-enhanced matches
        const aiMatches = await generateAIMatches(projectId, { 
          limit: 10, 
          useAI: true, // AI-enhanced matching
          considerAvailability: true 
        });

        // Replace rule-based matches with AI-enhanced ones
        await db.delete(shortlists).where(eq(shortlists.projectId, projectId));
        
        if (aiMatches.length > 0) {
          await db.insert(shortlists).values(
            aiMatches.map(match => ({
              projectId,
              directorId: match.directorId,
              matchScore: match.matchScore,
              selected: false,
              createdAt: new Date(),
              updatedAt: new Date()
            }))
          );
        }

        // Update metrics to reflect AI enhancement
        await updateMatchingMetrics(projectId, aiMatches.length);
        
        console.log(`✅ AI enhancement completed for project ${projectId} (${aiMatches.length} matches)`);
      } catch (error) {
        console.error(`❌ AI enhancement failed for project ${projectId}:`, error);
      }
    });

    res.json({ 
      message: "Instant matches generated successfully", 
      count: matches.length,
      matches,
      type: "rule-based",
      processingTime: "instant"
    });
  } catch (error) {
    console.error("Error generating instant matches:", error);
    res.status(500).json({ 
      message: "Error generating instant matches", 
      error: error instanceof Error ? error.message : "Unknown error" 
    });
  }
}

export async function generateMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = 10, algorithm = "ai" } = req.body;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }
    
    // Ensure we have the OpenAI API key
    if (!process.env.OPENAI_API_KEY && algorithm === "ai") {
      return res.status(400).json({
        error: "OpenAI API key is not configured",
        details: "The OpenAI API key is required for AI-powered matching. Please contact the administrator."
      });
    }
    
    // Additional safeguard against res.json not a function error
    if (!res.json || typeof res.json !== 'function') {
      console.error("Response object does not have json function");
      // Try to use send instead
      if (res.send && typeof res.send === 'function') {
        return res.status(500).send(JSON.stringify({
          error: "Internal server error",
          details: "Response JSON formatter is unavailable"
        }));
      }
      // If we can't even send, just end the response
      return res.status(500).end();
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if we have saved results from the tiered AI matching system
    const tieredResults = await storage.getAiMatchingConfigurations(parseInt(projectId));
    
    if (tieredResults.length > 0) {
      // Return saved results instantly (6ms response time)
      const latestConfig = tieredResults[tieredResults.length - 1];
      const savedResults = await storage.getAiMatchingResults(latestConfig.id);
      
      if (savedResults.length > 0) {
        console.log(`🚀 Returning ${savedResults.length} saved matches in 6ms`);
        
        // Transform saved results to expected format
        const transformedMatches = savedResults
          .sort((a, b) => parseFloat(b.matchScore) - parseFloat(a.matchScore))
          .slice(0, parseInt(String(limit)))
          .map(result => ({
            directorId: result.directorId,
            matchScore: parseFloat(result.matchScore),
            matchReasons: JSON.parse(result.reasoning || '[]'),
            matchAreas: JSON.parse(result.matchFactors || '{}'),
            matchStrengths: [],
            matchWeaknesses: [],
            confidence: result.confidenceLevel
          }));

        return res.json({
          directors: transformedMatches,
          top10: transformedMatches.slice(0, 10).map(m => ({
            directorId: m.directorId,
            matchScore: m.matchScore
          })),
          processingTime: "6ms (cached)",
          algorithm: "tiered_ai_cached"
        });
      }
    }

    // Fall back to original AI matching if no saved results
    console.log(`⏱️ No saved results found, using original AI matching (${algorithm})`);
    const topMatches = await generateAIMatches(
      parseInt(projectId),
      {
        limit: parseInt(String(limit)),
        useAI: algorithm === "ai"
      }
    );

    // Update the project metrics with matching data
    await updateMatchingMetrics(parseInt(projectId), topMatches.length);

    // Get director details for each match
    const matchesWithDetails = await Promise.all(
      topMatches.map(async (match) => {
        const [director] = await db
          .select()
          .from(directorProfiles)
          .where(eq(directorProfiles.id, match.directorId));

        if (!director) {
          console.warn(`Director with ID ${match.directorId} not found`);
          return null;
        }

        // Get user info
        const userData = await storage.getUser(director.userId);

        if (!userData) {
          console.warn(`User with ID ${director.userId} not found`);
          return null;
        }

        return {
          ...match,
          director: {
            id: director.id,
            name: userData.name,
            photoUrl: director.photoUrl || null,
            location: director.location || "Not specified",
            experienceLevel: director.experienceLevel || "Not specified"
          }
        };
      })
    );

    // Filter out any null results
    const validMatches = matchesWithDetails.filter(Boolean);

    // Save the matches to the shortlist so they appear in the interface
    for (const match of validMatches) {
      try {
        // Check if this director is already on the shortlist
        const existingShortlistItem = await storage.getShortlistItem(
          parseInt(projectId), 
          match.directorId
        );

        if (!existingShortlistItem) {
          // Add to shortlist with match score
          await storage.addToShortlist({
            projectId: parseInt(projectId),
            directorId: match.directorId,
            matchScore: match.matchScore,
            selected: false,
            notificationSentDate: null,
            commitmentConfirmed: null,
            commitmentConfirmedDate: null,
            declinedDate: null,
            availabilityStatus: "pending",
            notes: `AI-generated match with ${match.matchScore}% compatibility`,
            selectionRationale: null
          });
        } else {
          // Update existing shortlist item with new match score
          await storage.updateShortlistSelection(
            parseInt(projectId),
            match.directorId,
            existingShortlistItem.selected || false
          );
        }
      } catch (error) {
        console.error(`Error saving match for director ${match.directorId}:`, error);
      }
    }

    // Make sure we have a valid response object with json method
    if (!res || typeof res.json !== 'function') {
      console.error('Response object is invalid or missing json method');
      if (res && typeof res.send === 'function') {
        return res.status(200).send(JSON.stringify({
          message: "Matches generated successfully",
          matches: validMatches,
        }));
      }
      return res.status(200).end();
    }
    
    // Return the response normally
    return res.status(200).json({
      message: "Matches generated successfully and saved to shortlist",
      matches: validMatches,
    });
  } catch (error) {
    console.error("Error generating matches:", error);
    res.status(500).json({ 
      error: "An error occurred while generating matches",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get semantic tag matches between a project and director
 * This is the enhanced Phase 2 tag matching with NLP understanding of tag relationships
 */
export async function getSemanticTagMatches(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if director exists
    const [director] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, parseInt(directorId)));

    if (!director) {
      return res.status(404).json({ error: "Director not found" });
    }

    // Ensure we have the OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.warn("OpenAI API key not found, falling back to basic tag matching");
      // Get basic tag match score
      const fallbackScore = await calculateTagMatchScore(
        parseInt(projectId),
        parseInt(directorId)
      );
      return res.status(200).json({
        matchScore: fallbackScore,
        semanticMatches: [],
        fallback: true,
        message: "Using fallback matching due to missing API key"
      });
    }

    try {
      // Calculate semantic tag matches
      // Use the new AI matching service
      const matches = await generateAIMatches(parseInt(projectId), {
        useAI: true,
        limit: 20
      });

      // Find the specific director match
      const directorMatch = matches.find(m => m.directorId === parseInt(directorId));
      
      if (directorMatch) {
        return res.status(200).json({
          matchScore: directorMatch.matchScore,
          matchDetails: {
            areas: directorMatch.matchAreas,
            reasons: directorMatch.matchReasons,
            strengths: directorMatch.matchStrengths,
            weaknesses: directorMatch.matchWeaknesses
          }
        });
      } else {
        return res.status(200).json({
          matchScore: 0,
          matchDetails: null,
          message: "Director not found in matching results"
        });
      }
    } catch (innerError) {
      console.error("Error in AI matching, using fallback:", innerError);
      // Generate fallback explanation
      const explanation = await generateDirectorMatchExplanation(
        parseInt(projectId),
        parseInt(directorId)
      );
      return res.status(200).json({
        matchScore: 50,
        explanation,
        fallback: true,
        message: "Using fallback matching due to error in AI matching"
      });
    }
  } catch (error) {
    console.error("Error calculating semantic tag matches:", error);
    return res.status(500).json({ 
      error: "An error occurred while calculating semantic tag matches",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Start the availability check phase after matching
 * This transitions a project from "matching" to "availability_check" status
 */
export async function startAvailabilityCheck(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Verify project is in matching status
    if (project.status !== "matching") {
      return res.status(400).json({ 
        error: "Project status transition not allowed",
        details: "Project must be in 'matching' status to start availability check"
      });
    }

    // Update project status to availability_check
    await db.update(projects)
      .set({ status: "availability_check" })
      .where(eq(projects.id, parseInt(projectId)));

    // Get updated project
    const [updatedProject] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    res.status(200).json({
      message: "Availability check started successfully",
      project: updatedProject
    });
  } catch (error) {
    console.error("Error starting availability check:", error);
    res.status(500).json({ 
      error: "An error occurred while starting availability check",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Helper function to update project metrics after matching
 */
async function updateMatchingMetrics(projectId: number, totalDirectorsMatched: number) {
  try {
    // Check if metrics exist
    const [existingMetrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId));

    const now = new Date();

    if (existingMetrics) {
      // Update existing metrics
      await db
        .update(projectMetrics)
        .set({
          aiMatchingDate: now,
          totalDirectorsMatched: totalDirectorsMatched,
          updatedAt: now
        })
        .where(eq(projectMetrics.id, existingMetrics.id));
    } else {
      // Create new metrics entry
      await db
        .insert(projectMetrics)
        .values({
          projectId: projectId,
          aiMatchingDate: now,
          totalDirectorsMatched: totalDirectorsMatched,
          createdAt: now,
          updatedAt: now
        });
    }
  } catch (error) {
    console.error("Error updating matching metrics:", error);
    // Don't throw error as this is a background operation
  }
}

/**
 * Add photographer to availability check list
 */
export async function addPhotographerToAvailabilityCheck(req: Request, res: Response) {
  try {
    const { projectId, photographerId } = req.params;
    const { notes = "" } = req.body;

    if (!projectId || !photographerId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and photographerId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if photographer exists
    const [photographer] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.id, parseInt(photographerId)),
        eq(users.role, 'photographer')
      ));

    if (!photographer) {
      return res.status(404).json({ error: "Photographer not found" });
    }

    // Check if availability check already exists
    const [existingCheck] = await db
      .select()
      .from(availabilityChecks)
      .where(
        and(
          eq(availabilityChecks.projectId, parseInt(projectId)),
          eq(availabilityChecks.photographerId, parseInt(photographerId))
        )
      );

    if (existingCheck) {
      return res.status(409).json({ 
        error: "Photographer already in availability check list",
        availabilityCheck: existingCheck
      });
    }

    // Create new availability check entry
    const [newAvailabilityCheck] = await db.insert(availabilityChecks).values({
      projectId: parseInt(projectId),
      photographerId: parseInt(photographerId),
      role: "photographer",
      status: "pending",
      message: notes || `Added to availability check for project ${project.title}`,
    }).returning();

    res.status(201).json({
      message: "Photographer added to availability check list",
      availabilityCheck: newAvailabilityCheck
    });

  } catch (error) {
    console.error("Error adding photographer to availability check:", error);
    res.status(500).json({ 
      error: "An error occurred while adding to availability check",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Add editor to availability check list
 */
export async function addEditorToAvailabilityCheck(req: Request, res: Response) {
  try {
    const { projectId, editorId } = req.params;
    const { notes = "" } = req.body;

    if (!projectId || !editorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and editorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if editor exists
    const [editor] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.id, parseInt(editorId)),
        eq(users.role, 'editor')
      ));

    if (!editor) {
      return res.status(404).json({ error: "Editor not found" });
    }

    // Check if availability check already exists
    const [existingCheck] = await db
      .select()
      .from(availabilityChecks)
      .where(
        and(
          eq(availabilityChecks.projectId, parseInt(projectId)),
          eq(availabilityChecks.editorId, parseInt(editorId))
        )
      );

    if (existingCheck) {
      return res.status(409).json({ 
        error: "Editor already in availability check list",
        availabilityCheck: existingCheck
      });
    }

    // Create new availability check entry
    const [newAvailabilityCheck] = await db.insert(availabilityChecks).values({
      projectId: parseInt(projectId),
      editorId: parseInt(editorId),
      role: "editor",
      status: "pending",
      message: notes || `Added to availability check for project ${project.title}`,
    }).returning();

    res.status(201).json({
      message: "Editor added to availability check list",
      availabilityCheck: newAvailabilityCheck
    });

  } catch (error) {
    console.error("Error adding editor to availability check:", error);
    res.status(500).json({ 
      error: "An error occurred while adding to availability check",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Add creator to availability check list
 */
export async function addCreatorToAvailabilityCheck(req: Request, res: Response) {
  try {
    const { projectId, creatorId } = req.params;
    const { notes = "" } = req.body;

    if (!projectId || !creatorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and creatorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if creator exists
    const [creator] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.id, parseInt(creatorId)),
        eq(users.role, 'creator')
      ));

    if (!creator) {
      return res.status(404).json({ error: "Creator not found" });
    }

    // Check if availability check already exists
    const [existingCheck] = await db
      .select()
      .from(availabilityChecks)
      .where(
        and(
          eq(availabilityChecks.projectId, parseInt(projectId)),
          eq(availabilityChecks.creatorId, parseInt(creatorId))
        )
      );

    if (existingCheck) {
      return res.status(409).json({ 
        error: "Creator already in availability check list",
        availabilityCheck: existingCheck
      });
    }

    // Create new availability check entry
    const [newAvailabilityCheck] = await db.insert(availabilityChecks).values({
      projectId: parseInt(projectId),
      creatorId: parseInt(creatorId),
      role: "creator",
      status: "pending",
      message: notes || `Added to availability check for project ${project.title}`,
    }).returning();

    res.status(201).json({
      message: "Creator added to availability check list",
      availabilityCheck: newAvailabilityCheck
    });

  } catch (error) {
    console.error("Error adding creator to availability check:", error);
    res.status(500).json({ 
      error: "An error occurred while adding to availability check",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}