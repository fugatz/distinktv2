import { Request, Response } from "express";
import { storage } from "../storage";
import { insertTagSchema } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

// Get all tags for a director
export async function getDirectorTags(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Valid directorId required" });
    }
    
    // Check if the director profile exists
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Get the tags
    const tags = await storage.getDirectorTags(directorId);
    
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting director tags:", error);
    return res.status(500).json({ message: "Failed to get director tags" });
  }
}

// Get all tags
export async function getAllTags(req: Request, res: Response) {
  try {
    const tags = await storage.getTags();
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting all tags:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Get tags by type (self or curator)
export async function getTagsByType(req: Request, res: Response) {
  try {
    const { type } = req.params;
    
    // Validate type param
    if (type !== "self" && type !== "curator") {
      return res.status(400).json({ message: "Type must be 'self' or 'curator'" });
    }
    
    const tags = await storage.getTagsByType(type);
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting tags by type:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Get tags by category
export async function getTagsByCategory(req: Request, res: Response) {
  try {
    const { category } = req.params;
    
    if (!category) {
      return res.status(400).json({ message: "Category is required" });
    }
    
    const tags = await storage.getTagsByCategory(category);
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting tags by category:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Get tags by category and type
export async function getTagsByCategoryAndType(req: Request, res: Response) {
  try {
    const { category, type } = req.params;
    
    // Validate type param
    if (type !== "self" && type !== "curator") {
      return res.status(400).json({ message: "Type must be 'self' or 'curator'" });
    }
    
    if (!category) {
      return res.status(400).json({ message: "Category is required" });
    }
    
    const tags = await storage.getTagsByCategoryAndType(category, type);
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting tags by category and type:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Create a new tag
// For self-assigned tags, any user can create them
// For curator tags, only admin users can create them
export async function createTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const tagData = insertTagSchema.parse(req.body);
    
    // If it's a curator tag, check if the user is an admin
    if (tagData.type === "curator") {
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Only admins can create curator tags" });
      }
    }
    
    // Create the tag
    const tag = await storage.createTag(tagData);
    
    return res.status(201).json(tag);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating tag:", error);
    return res.status(500).json({ message: "Failed to create tag" });
  }
}

// Add a tag to a director profile
export async function addDirectorTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.directorId);
    const { tagId } = req.body;
    
    if (isNaN(directorId) || !tagId) {
      return res.status(400).json({ message: "Valid directorId and tagId required" });
    }
    
    // Check if the director profile belongs to the user
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the user has permission
    const tag = await storage.getTag(tagId);
    if (!tag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    
    // Check if user is admin or the owner of the profile
    const user = await storage.getUser(userId);
    const isAdmin = user && user.role === "admin";
    const isOwner = profile.userId === userId;
    
    console.log(`User role: ${user?.role}, Tag type: ${tag.type}, isAdmin: ${isAdmin}, isOwner: ${isOwner}`);
    
    // Admins can add any tag type
    // For non-admins: only profile owners can add self tags
    if (isAdmin) {
      console.log("Admin is allowed to add any tag type");
      // Allow admin to add any tag
    } else if (tag.type === "curator") {
      console.log("Non-admin attempting to add curator tag - denied");
      return res.status(403).json({ message: "Only admins can assign curator tags" });
    } else if (!isOwner) {
      console.log("Non-owner attempting to add self tag - denied");
      return res.status(403).json({ message: "You can only add self tags to your own profile" });
    }
    
    // Add the tag
    const directorTag = await storage.addDirectorTag(directorId, tagId);
    
    return res.status(201).json(directorTag);
  } catch (error) {
    console.error("Error adding tag to director:", error);
    return res.status(500).json({ message: "Failed to add tag to director" });
  }
}

// Remove a tag from a director profile
export async function removeDirectorTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.directorId);
    const tagId = parseInt(req.params.tagId);
    
    if (isNaN(directorId) || isNaN(tagId)) {
      return res.status(400).json({ message: "Valid directorId and tagId required" });
    }
    
    // Check if the director profile belongs to the user
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the user has permission
    const tag = await storage.getTag(tagId);
    if (!tag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    
    // Check if user is admin or the owner of the profile
    const user = await storage.getUser(userId);
    const isAdmin = user && user.role === "admin";
    const isOwner = profile.userId === userId;
    
    // Admins can remove any tag type
    // For non-admins: only profile owners can remove self tags
    if (isAdmin) {
      // Allow admin to remove any tag
    } else if (tag.type === "curator") {
      return res.status(403).json({ message: "Only admins can remove curator tags" });
    } else if (!isOwner) {
      return res.status(403).json({ message: "You can only remove self tags from your own profile" });
    }
    
    // Remove the tag
    await storage.removeDirectorTag(directorId, tagId);
    
    return res.status(200).json({ message: "Tag removed successfully" });
  } catch (error) {
    console.error("Error removing tag from director:", error);
    return res.status(500).json({ message: "Failed to remove tag from director" });
  }
}

// Add a tag to a project
export async function addProjectTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.projectId);
    const { tagId } = req.body;
    
    if (isNaN(projectId) || !tagId) {
      return res.status(400).json({ message: "Valid projectId and tagId required" });
    }
    
    // Check if the project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check if the user has permission to modify this project
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile || clientProfile.id !== project.clientId) {
      // Check if the user is an admin
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Not authorized to modify this project" });
      }
    }
    
    // Check if the tag exists
    const tag = await storage.getTag(tagId);
    if (!tag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    
    // For curator tags, the user must be an admin
    if (tag.type === "curator") {
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Only admins can assign curator tags" });
      }
    }
    
    // Add the tag
    const projectTag = await storage.addProjectTag(projectId, tagId);
    
    return res.status(201).json(projectTag);
  } catch (error) {
    console.error("Error adding tag to project:", error);
    return res.status(500).json({ message: "Failed to add tag to project" });
  }
}

// Remove all tags from a project
export async function removeProjectTags(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Valid projectId required" });
    }
    
    // Check if the project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check if the user has permission to modify this project
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile || clientProfile.id !== project.clientId) {
      // Check if the user is an admin
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Not authorized to modify this project" });
      }
    }
    
    // Remove all tags
    await storage.removeProjectTags(projectId);
    
    return res.status(200).json({ message: "Project tags removed successfully" });
  } catch (error) {
    console.error("Error removing project tags:", error);
    return res.status(500).json({ message: "Failed to remove project tags" });
  }
}