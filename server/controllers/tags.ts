import { Request, Response } from "express";
import { storage } from "../storage";
import { insertTagSchema } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { cache } from "../utils/cache";

// Cache TTLs in milliseconds
const SHORT_TTL = 60 * 1000; // 1 minute
const MEDIUM_TTL = 5 * 60 * 1000; // 5 minutes
const LONG_TTL = 30 * 60 * 1000; // 30 minutes

// Get all tags for a director
export async function getDirectorTags(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Valid directorId required" });
    }
    
    // Check if the director profile exists - this check isn't cached since it's a security validation
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Get the tags with caching
    const cacheKey = `director_tags:${directorId}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getDirectorTags(directorId),
      MEDIUM_TTL
    );
    
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting director tags:", error);
    return res.status(500).json({ message: "Failed to get director tags" });
  }
}

// Get all tags
export async function getAllTags(req: Request, res: Response) {
  try {
    // Get user role from authenticated session
    const userRole = req.user?.role || 'guest';
    
    // Create cache key based on user role for role-specific filtering
    const cacheKey = `tags_${userRole}`;
    
    // Tags rarely change, so we can cache them with a longer TTL
    const allTags = await cache.getOrSet(
      'all_tags',
      () => storage.getTags(),
      LONG_TTL
    );
    
    // Filter tags based on user role visibility
    const filteredTags = allTags.filter(tag => {
      // If no visibility roles are set, show to everyone (backward compatibility)
      if (!tag.visibilityRoles || tag.visibilityRoles.length === 0) {
        return true;
      }
      
      // Check if user role is in the visibility roles array
      return tag.visibilityRoles.includes(userRole);
    });
    
    return res.status(200).json(filteredTags);
  } catch (error) {
    console.error("Error getting all tags:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Get tags by type (self or curator)
export async function getTagsByType(req: Request, res: Response) {
  try {
    let { type } = req.params;
    
    // Convert type to standardized format
    if (type.toLowerCase() === "self") {
      type = "Self";
    } else if (type.toLowerCase() === "curator") {
      type = "Curator";
    } else {
      return res.status(400).json({ message: "Type must be 'self' or 'curator'" });
    }
    
    // Cache based on type
    const cacheKey = `tags_by_type:${type}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getTagsByType(type),
      LONG_TTL
    );
    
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
    
    // Cache based on category
    const cacheKey = `tags_by_category:${category}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getTagsByCategory(category),
      LONG_TTL
    );
    
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting tags by category:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Get tags by category and type
export async function getTagsByCategoryAndType(req: Request, res: Response) {
  try {
    const { category } = req.params;
    let { type } = req.params;
    
    // Convert type to standardized format
    if (type.toLowerCase() === "self") {
      type = "Self";
    } else if (type.toLowerCase() === "curator") {
      type = "Curator";
    } else {
      return res.status(400).json({ message: "Type must be 'self' or 'curator'" });
    }
    
    if (!category) {
      return res.status(400).json({ message: "Category is required" });
    }
    
    // Cache based on category and type combination
    const cacheKey = `tags_by_category_and_type:${category}:${type}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getTagsByCategoryAndType(category, type),
      LONG_TTL
    );
    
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
    let tagData = insertTagSchema.parse(req.body);
    
    // Standardize tag types to properly capitalized versions
    if (tagData.type === "self" || tagData.type === "Self") {
      tagData.type = "Self";
    } else if (tagData.type === "curator" || tagData.type === "Curator") {
      tagData.type = "Curator";
    }
    
    // Standardize category capitalization for consistency
    if (tagData.category) {
      // Convert first letter to uppercase, rest lowercase
      const formattedCategory = 
        tagData.category.charAt(0).toUpperCase() + 
        tagData.category.slice(1).toLowerCase();
      
      // Special case for multi-word categories with spaces
      if (formattedCategory === "Years of experience") {
        tagData.category = "Years of Experience";
      } else {
        tagData.category = formattedCategory;
      }
    }
    
    // If it's a curator tag, check if the user is an admin
    if (tagData.type === "Curator") {
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Only admins can create curator tags" });
      }
    }
    
    // Create the tag
    const tag = await storage.createTag(tagData);
    
    // Invalidate affected cache entries
    cache.invalidatePattern('all_tags');
    cache.invalidatePattern(`tags_by_type:${tag.type}`);
    cache.invalidatePattern(`tags_by_category:${tag.category}`);
    cache.invalidatePattern(`tags_by_category_and_type:${tag.category}:${tag.type}`);
    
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
    
    // Invalidate director tags cache
    cache.invalidatePattern(`director_tags:${directorId}`);
    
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

// === PHOTOGRAPHER TAG METHODS ===

// Get tags assigned to a specific photographer
export async function getPhotographerTags(req: Request, res: Response) {
  try {
    const photographerId = parseInt(req.params.photographerId);
    
    if (isNaN(photographerId)) {
      return res.status(400).json({ message: "Valid photographerId required" });
    }
    
    // Cache key for photographer tags
    const cacheKey = `photographer_tags:${photographerId}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getPhotographerTags(photographerId),
      MEDIUM_TTL
    );
    
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting photographer tags:", error);
    return res.status(500).json({ message: "Failed to get photographer tags" });
  }
}

// Add a tag to a photographer profile
export async function addPhotographerTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const photographerId = parseInt(req.params.photographerId);
    const { tagId } = req.body;
    
    if (isNaN(photographerId) || !tagId) {
      return res.status(400).json({ message: "Valid photographerId and tagId required" });
    }
    
    // Check if the photographer profile exists
    const profile = await storage.getPhotographerProfile(photographerId);
    if (!profile) {
      return res.status(404).json({ message: "Photographer profile not found" });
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
    
    // Admins can add any tag type
    // For non-admins: only profile owners can add self tags
    if (isAdmin) {
      // Allow admin to add any tag
    } else if (tag.type === "curator") {
      return res.status(403).json({ message: "Only admins can assign curator tags" });
    } else if (!isOwner) {
      return res.status(403).json({ message: "You can only add self tags to your own profile" });
    }
    
    // Check if tag is already assigned to this photographer
    const existingTags = await storage.getPhotographerTags(photographerId);
    const isTagAlreadyAssigned = existingTags.some(existingTag => existingTag.id === tagId);
    
    if (isTagAlreadyAssigned) {
      return res.status(409).json({ message: "Tag is already assigned to this photographer" });
    }
    
    // Add the tag
    let photographerTag;
    try {
      photographerTag = await storage.addPhotographerTag(photographerId, tagId);
    } catch (dbError: any) {
      // Handle duplicate key constraint error specifically
      if (dbError.code === '23505' && dbError.constraint === 'photographer_tags_photographer_id_tag_id_key') {
        return res.status(409).json({ message: "Tag is already assigned to this photographer" });
      }
      throw dbError; // Re-throw other database errors
    }
    
    // Invalidate photographer tags cache
    cache.invalidatePattern(`photographer_tags:${photographerId}`);
    
    return res.status(201).json(photographerTag);
  } catch (error) {
    console.error("Error adding tag to photographer:", error);
    return res.status(500).json({ message: "Failed to add tag to photographer" });
  }
}

// Remove a tag from a photographer profile
export async function removePhotographerTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const photographerId = parseInt(req.params.photographerId);
    const tagId = parseInt(req.params.tagId);
    
    if (isNaN(photographerId) || isNaN(tagId)) {
      return res.status(400).json({ message: "Valid photographerId and tagId required" });
    }
    
    // Check if the photographer profile belongs to the user
    const profile = await storage.getPhotographerProfile(photographerId);
    if (!profile) {
      return res.status(404).json({ message: "Photographer profile not found" });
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
    await storage.removePhotographerTag(photographerId, tagId);
    
    // Invalidate photographer tags cache
    cache.invalidatePattern(`photographer_tags:${photographerId}`);
    
    return res.status(200).json({ message: "Tag removed successfully" });
  } catch (error) {
    console.error("Error removing tag from photographer:", error);
    return res.status(500).json({ message: "Failed to remove tag from photographer" });
  }
}

// === EDITOR TAG METHODS ===

// Get tags assigned to a specific editor
export async function getEditorTags(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Valid editorId required" });
    }
    
    // Cache key for editor tags
    const cacheKey = `editor_tags:${editorId}`;
    const tags = await cache.getOrSet(
      cacheKey,
      () => storage.getEditorTags(editorId),
      MEDIUM_TTL
    );
    
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting editor tags:", error);
    return res.status(500).json({ message: "Failed to get editor tags" });
  }
}

// Add a tag to an editor profile
export async function addEditorTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const editorId = parseInt(req.params.editorId);
    const { tagId } = req.body;
    
    if (isNaN(editorId) || !tagId) {
      return res.status(400).json({ message: "Valid editorId and tagId required" });
    }
    
    // Check if the editor profile exists
    const profile = await storage.getEditorProfile(editorId);
    if (!profile) {
      return res.status(404).json({ message: "Editor profile not found" });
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
    
    // Admins can add any tag type
    // For non-admins: only profile owners can add self tags
    if (isAdmin) {
      // Allow admin to add any tag
    } else if (tag.type === "curator") {
      return res.status(403).json({ message: "Only admins can assign curator tags" });
    } else if (!isOwner) {
      return res.status(403).json({ message: "You can only add self tags to your own profile" });
    }
    
    // Check if tag is already assigned to this editor
    const existingTags = await storage.getEditorTags(editorId);
    const isTagAlreadyAssigned = existingTags.some(existingTag => existingTag.id === tagId);
    
    if (isTagAlreadyAssigned) {
      return res.status(409).json({ message: "Tag is already assigned to this editor" });
    }
    
    // Add the tag
    let editorTag;
    try {
      editorTag = await storage.addEditorTag(editorId, tagId);
    } catch (dbError: any) {
      // Handle duplicate key constraint error specifically
      if (dbError.code === '23505' && dbError.constraint === 'editor_tags_editor_id_tag_id_key') {
        return res.status(409).json({ message: "Tag is already assigned to this editor" });
      }
      throw dbError; // Re-throw other database errors
    }
    
    // Invalidate editor tags cache
    cache.invalidatePattern(`editor_tags:${editorId}`);
    
    return res.status(201).json(editorTag);
  } catch (error) {
    console.error("Error adding tag to editor:", error);
    return res.status(500).json({ message: "Failed to add tag to editor" });
  }
}

// Remove a tag from an editor profile
export async function removeEditorTag(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const editorId = parseInt(req.params.editorId);
    const tagId = parseInt(req.params.tagId);
    
    if (isNaN(editorId) || isNaN(tagId)) {
      return res.status(400).json({ message: "Valid editorId and tagId required" });
    }
    
    // Check if the editor profile belongs to the user
    const profile = await storage.getEditorProfile(editorId);
    if (!profile) {
      return res.status(404).json({ message: "Editor profile not found" });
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
    await storage.removeEditorTag(editorId, tagId);
    
    // Invalidate editor tags cache
    cache.invalidatePattern(`editor_tags:${editorId}`);
    
    return res.status(200).json({ message: "Tag removed successfully" });
  } catch (error) {
    console.error("Error removing tag from editor:", error);
    return res.status(500).json({ message: "Failed to remove tag from editor" });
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