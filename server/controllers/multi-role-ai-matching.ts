import { Request, Response } from "express";
import { z } from "zod";
import { storage } from "../storage";
import * as multiRoleAI from "../services/multi-role-ai-matching";

// Validation schemas
const multiRoleMatchingRequestSchema = z.object({
  roleRequirements: z.object({
    directors: z.number().min(0).max(10).optional(),
    photographers: z.number().min(0).max(10).optional(),
    editors: z.number().min(0).max(10).optional(),
  }).optional(),
  filters: z.object({
    directors: z.object({
      experienceLevel: z.string().optional(),
      location: z.string().optional(),
      budgetRange: z.object({
        min: z.number().optional(),
        max: z.number().optional(),
      }).optional(),
    }).optional(),
    photographers: z.object({
      specialty: z.string().optional(),
      location: z.string().optional(),
      studioAccess: z.boolean().optional(),
    }).optional(),
    editors: z.object({
      specialties: z.array(z.string()).optional(),
      location: z.string().optional(),
      remoteCapable: z.boolean().optional(),
    }).optional(),
  }).optional(),
});

const singleRoleMatchingRequestSchema = z.object({
  topN: z.number().min(1).max(15).default(5),
  filters: z.record(z.any()).optional(),
});

export async function generateMultiRoleMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    // Validate request body
    const validationResult = multiRoleMatchingRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: "Invalid request format",
        details: validationResult.error.errors
      });
    }

    const { roleRequirements = {}, filters = {} } = validationResult.data;

    // Get project details
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Prepare project brief for AI matching
    const projectBrief: multiRoleAI.ProjectBriefMatchingData = {
      id: project.id,
      title: project.title,
      description: project.description || "",
      budget: {
        min: project.budgetMin || project.extractedBudgetMin || 50000,
        max: project.budgetMax || project.extractedBudgetMax || 500000,
      },
      timeline: {
        start: new Date().toISOString(),
        end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      },
      location: project.location || "Remote",
      industry: "Commercial",
      requiredExperience: "Senior",
      visualStyle: ["Modern", "Professional"],
      requiredSkills: ["Commercial Production"],
      preferredApproach: "Collaborative",
      clientPreferences: "High quality production",
      additionalDetails: project.brief || "",
      roleRequirements: {
        directors: roleRequirements.directors ? { count: roleRequirements.directors, priority: 'primary' } : undefined,
        photographers: roleRequirements.photographers ? { count: roleRequirements.photographers, priority: 'primary' } : undefined,
        editors: roleRequirements.editors ? { count: roleRequirements.editors, priority: 'primary' } : undefined,
      }
    };

    // Fetch creative pools based on requirements
    const creativePools: {
      directors?: multiRoleAI.DirectorProfileMatchingData[];
      photographers?: multiRoleAI.PhotographerProfileMatchingData[];
      editors?: multiRoleAI.EditorProfileMatchingData[];
    } = {};

    // Fetch directors if requested
    if (roleRequirements.directors && roleRequirements.directors > 0) {
      const directors = await storage.getDirectorsForMatching(filters.directors);
      creativePools.directors = directors.map(transformDirectorProfile);
    }

    // Fetch photographers if requested
    if (roleRequirements.photographers && roleRequirements.photographers > 0) {
      const photographers = await storage.getPhotographersForMatching(filters.photographers);
      creativePools.photographers = photographers.map(transformPhotographerProfile);
    }

    // Fetch editors if requested
    if (roleRequirements.editors && roleRequirements.editors > 0) {
      const editors = await storage.getEditorsForMatching(filters.editors);
      creativePools.editors = editors.map(transformEditorProfile);
    }

    // Generate AI matches for all requested roles
    const matches = await multiRoleAI.generateMultiRoleMatches(
      projectBrief,
      creativePools,
      roleRequirements
    );

    res.json({
      projectId,
      projectTitle: project.title,
      matches,
      summary: {
        directorsFound: matches.directors.length,
        photographersFound: matches.photographers.length,
        editorsFound: matches.editors.length,
        totalMatches: matches.directors.length + matches.photographers.length + matches.editors.length
      }
    });

  } catch (error) {
    console.error("Multi-role AI matching error:", error);
    res.status(500).json({ 
      error: "AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function generateDirectorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const directors = await storage.getDirectorsForMatching(filters);
    const directorProfiles = directors.map(transformDirectorProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generateDirectorMatches(projectBrief, directorProfiles, topN);

    res.json({ matches });

  } catch (error) {
    console.error("Director AI matching error:", error);
    res.status(500).json({ 
      error: "Director AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function generatePhotographerMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const photographers = await storage.getPhotographersForMatching(filters);
    const photographerProfiles = photographers.map(transformPhotographerProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generatePhotographerMatches(projectBrief, photographerProfiles, topN);

    res.json({ matches });

  } catch (error) {
    console.error("Photographer AI matching error:", error);
    res.status(500).json({ 
      error: "Photographer AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

export async function generateEditorMatches(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const validationResult = singleRoleMatchingRequestSchema.safeParse(req.body);
    
    if (isNaN(projectId) || !validationResult.success) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const { topN, filters } = validationResult.data;

    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const editors = await storage.getEditorsForMatching(filters);
    const editorProfiles = editors.map(transformEditorProfile);

    const projectBrief = createProjectBrief(project);
    const matches = await multiRoleAI.generateEditorMatches(projectBrief, editorProfiles, topN);

    res.json({ matches });

  } catch (error) {
    console.error("Editor AI matching error:", error);
    res.status(500).json({ 
      error: "Editor AI matching failed",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Helper functions
function createProjectBrief(project: any): multiRoleAI.ProjectBriefMatchingData {
  return {
    id: project.id,
    title: project.title,
    description: project.description || "",
    budget: {
      min: project.budgetMin || project.extractedBudgetMin || 50000,
      max: project.budgetMax || project.extractedBudgetMax || 500000,
    },
    timeline: {
      start: new Date().toISOString(),
      end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    },
    location: project.location || "Remote",
    industry: "Commercial",
    requiredExperience: "Senior",
    visualStyle: ["Modern", "Professional"],
    requiredSkills: ["Commercial Production"],
    preferredApproach: "Collaborative",
    clientPreferences: "High quality production",
    additionalDetails: project.brief || "",
  };
}

function transformDirectorProfile(director: any): multiRoleAI.DirectorProfileMatchingData {
  return {
    id: director.id,
    name: `Director ${director.id}`,
    bio: director.bio,
    location: director.location,
    experienceLevel: director.experienceLevel,
    geographicProfile: {
      baseLocation: director.location || "",
      territories: director.territories ? director.territories.split(',') : [],
      availableRegions: [director.location || ""],
      travelWillingness: "Medium",
      remoteCapable: true,
      travelDayRateMultiplier: 1.5,
      passports: director.passports ? director.passports.split(',') : ["US"],
      workRestrictions: director.workRestrictions || "None"
    }
  };
}

function transformPhotographerProfile(photographer: any): multiRoleAI.PhotographerProfileMatchingData {
  return {
    id: photographer.id,
    name: `Photographer ${photographer.id}`,
    bio: photographer.bio,
    location: photographer.location,
    experienceLevel: photographer.experienceLevel,
    specialty: photographer.specialty,
    shootingStyle: photographer.shootingStyle,
    equipmentList: photographer.equipmentList,
    studioAccess: photographer.studioAccess,
    studioLocation: photographer.studioLocation,
    publicationCredits: photographer.publicationCredits,
    postProductionCapable: photographer.postProductionCapable,
    territories: photographer.territories ? photographer.territories.split(',') : [],
    dayRate: photographer.dayRate,
    passports: photographer.passports ? photographer.passports.split(',') : [],
    workRestrictions: photographer.workRestrictions,
    portfolioUrls: photographer.portfolioUrls ? photographer.portfolioUrls.split(',') : [],
    geographicProfile: {
      baseLocation: photographer.location || "",
      territories: photographer.territories ? photographer.territories.split(',') : [],
      travelWillingness: "Medium",
      remoteCapable: photographer.postProductionCapable || false,
      passports: photographer.passports ? photographer.passports.split(',') : [],
      workRestrictions: photographer.workRestrictions || "None"
    }
  };
}

function transformEditorProfile(editor: any): multiRoleAI.EditorProfileMatchingData {
  return {
    id: editor.id,
    name: `Editor ${editor.id}`,
    bio: editor.bio,
    location: editor.location,
    experienceLevel: editor.experienceLevel,
    softwareProficiency: editor.softwareProficiency,
    editingStyle: editor.editingStyle,
    specialties: editor.specialties ? editor.specialties.split(',') : [],
    colorGradingCapable: editor.colorGradingCapable,
    motionGraphicsCapable: editor.motionGraphicsCapable,
    soundDesignCapable: editor.soundDesignCapable,
    hardwareSetup: editor.hardwareSetup,
    remoteCapable: editor.remoteCapable,
    territories: editor.territories ? editor.territories.split(',') : [],
    dayRate: editor.dayRate,
    passports: editor.passports ? editor.passports.split(',') : [],
    workRestrictions: editor.workRestrictions,
    portfolioUrls: editor.portfolioUrls ? editor.portfolioUrls.split(',') : [],
    geographicProfile: {
      baseLocation: editor.location || "",
      territories: editor.territories ? editor.territories.split(',') : [],
      travelWillingness: editor.remoteCapable ? "High" : "Medium",
      remoteCapable: editor.remoteCapable || false,
      passports: editor.passports ? editor.passports.split(',') : [],
      workRestrictions: editor.workRestrictions || "None"
    }
  };
}