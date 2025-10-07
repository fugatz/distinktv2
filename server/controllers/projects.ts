import { Request, Response } from "express";
import { storage } from "../storage";
import { insertProjectSchema, insertShortlistSchema, projectStatuses } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { getTopMatchesForProject } from "./ai-matching";

// Get projects for current user
export async function getProjects(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    
    // Get user and check role
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let projects = [];
    
    if (user.role === "client") {
      // Get all client profiles for this user (handle multiple profiles)
      const clientProfiles = await storage.getAllClientProfilesByUserId(userId);
      if (!clientProfiles || clientProfiles.length === 0) {
        return res.status(404).json({ message: "Client profile not found" });
      }
      
      // Get projects for all client profiles
      const allProjects = [];
      for (const clientProfile of clientProfiles) {
        const profileProjects = await storage.getClientProjects(clientProfile.id);
        allProjects.push(...profileProjects);
      }
      
      // Sort by creation date (newest first)
      projects = allProjects.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (user.role === "director") {
      // Get director profile
      const directorProfile = await storage.getDirectorProfileByUserId(userId);
      if (!directorProfile) {
        return res.status(404).json({ message: "Director profile not found" });
      }
      
      // Get projects where director is shortlisted
      projects = await storage.getDirectorProjects(directorProfile.id);
    } else if (user.role === "admin") {
      // Admins can see all projects
      projects = await storage.getAllProjects();
    }
    
    // Debug logging for thumbnail mapping
    const thumbnailCounts = {
      total: projects.length,
      withThumbnails: projects.filter(p => p.thumbnailImageUrl).length,
      withPosters: projects.filter(p => p.posterImageUrl).length
    };
    console.log('📊 Projects thumbnail debug:', thumbnailCounts);
    
    return res.status(200).json(projects);
  } catch (error) {
    console.error("Error getting projects:", error);
    return res.status(500).json({ message: "Failed to get projects" });
  }
}

// Get a single project by ID
export async function getProjectById(req: Request, res: Response) {
  try {
    // Get user ID from auth session if available
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    } else if (user.role === "director") {
      // Get director profile
      const directorProfile = await storage.getDirectorProfileByUserId(userId);
      if (directorProfile) {
        // Check if director is shortlisted for this project
        const shortlist = await storage.getShortlistItem(projectId, directorProfile.id);
        if (shortlist) {
          authorized = true;
        }
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to view this project" });
    }
    
    // Get project tags
    const tags = await storage.getProjectTags(projectId);
    
    // Combine data with tags
    const projectData = {
      ...project,
      tags
    };
    
    return res.status(200).json(projectData);
  } catch (error) {
    console.error("Error getting project:", error);
    return res.status(500).json({ message: "Failed to get project" });
  }
}

// Create a new project
export async function createProject(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    
    // Check if user is a client
    const user = await storage.getUser(userId);
    if (!user || user.role !== "client") {
      return res.status(403).json({ message: "Only clients can create projects" });
    }
    
    // Get client profile
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile) {
      return res.status(404).json({ message: "Client profile not found" });
    }
    
    // Get data with client ID
    // Note: clientId should be the client profile ID, not the user ID
    // The clientId in the projects table is a foreign key to client_profiles.id
    const rawData = {
      ...req.body,
      clientId: clientProfile.id,
    };
    
    // Process sharing fields
    if (rawData.sharedWithEmails && Array.isArray(rawData.sharedWithEmails)) {
      // Validate and normalize email addresses
      const validEmails = rawData.sharedWithEmails
        .filter(email => email && typeof email === 'string')
        .map(email => email.toLowerCase().trim())
        .filter(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)); // Basic email validation
      
      rawData.sharedWithEmails = validEmails;
    } else {
      rawData.sharedWithEmails = [];
    }
    
    // Ensure shareWithCompany is a boolean
    rawData.shareWithCompany = Boolean(rawData.shareWithCompany);
    
    // Handle date conversion for deadline if it's a string
    if (typeof rawData.deadline === 'string' && rawData.deadline) {
      try {
        // Create a date object from the string
        rawData.deadline = new Date(rawData.deadline);
        console.log("Converted deadline string to Date:", rawData.deadline);
      } catch (e) {
        console.error("Failed to parse deadline string:", e);
        // If conversion fails, set it to null
        rawData.deadline = null;
      }
    }
    
    // Validate project data
    const projectData = insertProjectSchema.parse(rawData);
    
    // Create project
    const project = await storage.createProject(projectData);
    
    // Handle reference documents (creativeDecks and productionDocs)
    // Skip if documents are already uploaded to avoid duplicates
    const existingDocuments = await storage.getProjectDocuments(project.id);
    const existingCreativeDecks = existingDocuments.filter(d => d.documentType === 'creative_deck');
    
    if (req.body.creativeDecks && Array.isArray(req.body.creativeDecks) && existingCreativeDecks.length === 0) {
      console.log(`📁 Adding ${req.body.creativeDecks.length} creative deck references to project ${project.id}`);
      for (const doc of req.body.creativeDecks) {
        if (doc.url && !doc.url.startsWith('/uploads/')) { // Avoid creating refs with invalid paths
          // Detect MIME type from filename extension
          const fileExt = (doc.name || 'Creative Deck').toLowerCase().split('.').pop();
          let mimeType = 'application/json'; // fallback
          if (fileExt === 'pdf') mimeType = 'application/pdf';
          else if (fileExt === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          else if (fileExt === 'doc') mimeType = 'application/msword';
          
          await storage.createProjectDocument({
            projectId: project.id,
            fileName: doc.name || 'Creative Deck',
            filePath: doc.url,
            fileSize: 0,
            fileType: mimeType,
            documentType: 'creative_deck',
            description: 'Creative reference deck',
            uploadedBy: userId,
            textContent: null,
          });
        } else {
          console.log(`⚠️ Skipping creative deck with invalid path: ${doc.url}`);
        }
      }
    } else if (existingCreativeDecks.length > 0) {
      console.log(`✅ Project ${project.id} already has ${existingCreativeDecks.length} creative deck documents, skipping duplicates`);
    }
    
    const existingProductionDocs = existingDocuments.filter(d => d.documentType === 'production_requirements');
    
    if (req.body.productionDocs && Array.isArray(req.body.productionDocs) && existingProductionDocs.length === 0) {
      console.log(`📁 Adding ${req.body.productionDocs.length} production doc references to project ${project.id}`);
      for (const doc of req.body.productionDocs) {
        if (doc.url && !doc.url.startsWith('/uploads/')) { // Avoid creating refs with invalid paths
          // Detect MIME type from filename extension
          const fileExt = (doc.name || 'Production Document').toLowerCase().split('.').pop();
          let mimeType = 'application/json'; // fallback
          if (fileExt === 'pdf') mimeType = 'application/pdf';
          else if (fileExt === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          else if (fileExt === 'doc') mimeType = 'application/msword';
          
          await storage.createProjectDocument({
            projectId: project.id,
            fileName: doc.name || 'Production Document',
            filePath: doc.url,
            fileSize: 0,
            fileType: mimeType,
            documentType: 'production_requirements',
            description: 'Production requirements document',
            uploadedBy: userId,
            textContent: null,
          });
        } else {
          console.log(`⚠️ Skipping production doc with invalid path: ${doc.url}`);
        }
      }
    } else if (existingProductionDocs.length > 0) {
      console.log(`✅ Project ${project.id} already has ${existingProductionDocs.length} production documents, skipping duplicates`);
    }
    
    // Handle tags - support both tag IDs (numbers) and tag names (strings from brief extraction)
    if (req.body.tags && Array.isArray(req.body.tags) && req.body.tags.length > 0) {
      console.log(`Processing ${req.body.tags.length} tags for project ${project.id}:`, req.body.tags);
      
      for (const tag of req.body.tags) {
        let tagId: number;
        
        if (typeof tag === 'number') {
          // Tag is already an ID - use directly
          tagId = tag;
        } else if (typeof tag === 'string') {
          // Tag is a name from brief extraction - normalize and find or create it
          const normalizedTagName = tag.trim().toLowerCase();
          if (!normalizedTagName) continue; // Skip empty tags
          
          const existingTag = await storage.getTagByName(normalizedTagName);
          if (existingTag) {
            tagId = existingTag.id;
            console.log(`Found existing tag: "${normalizedTagName}" (ID: ${tagId})`);
          } else {
            // Create new tag with AI-extracted source
            const newTag = await storage.createTag(normalizedTagName);
            tagId = newTag.id;
            console.log(`Created new AI-extracted tag: "${normalizedTagName}" (ID: ${tagId})`);
          }
        } else {
          console.warn(`Skipping invalid tag type:`, tag);
          continue;
        }
        
        await storage.addProjectTag(project.id, tagId);
      }
      console.log(`Successfully added tags to project ${project.id}`);
    } else {
      console.log(`No tags provided for project ${project.id}`);
    }
    
    // Also handle canonicalTags from brief extraction (if provided separately)
    if (req.body.canonicalTags && Array.isArray(req.body.canonicalTags) && req.body.canonicalTags.length > 0) {
      console.log(`Processing ${req.body.canonicalTags.length} canonical tags from brief extraction`);
      
      for (const tagName of req.body.canonicalTags) {
        if (typeof tagName === 'string') {
          const normalizedTagName = tagName.trim().toLowerCase();
          if (!normalizedTagName) continue; // Skip empty tags
          
          const existingTag = await storage.getTagByName(normalizedTagName);
          let tagId: number;
          
          if (existingTag) {
            tagId = existingTag.id;
          } else {
            const newTag = await storage.createTag(normalizedTagName);
            tagId = newTag.id;
            console.log(`Created canonical tag: "${normalizedTagName}" (ID: ${tagId})`);
          }
          
          await storage.addProjectTag(project.id, tagId);
        }
      }
    }
    
    return res.status(201).json(project);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating project:", error);
    return res.status(500).json({ message: "Failed to create project" });
  }
}

// Update a project
export async function updateProject(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to update this project" });
    }
    
    // Validate status if it's being updated
    if (req.body.status && !projectStatuses.includes(req.body.status)) {
      return res.status(400).json({ 
        message: `Invalid status. Must be one of: ${projectStatuses.join(", ")}` 
      });
    }
    
    // Sanitize data before updating
    const projectData = { ...req.body };
    
    // Remove or properly format timestamp fields to prevent database errors
    const timestampFields = ['deadline', 'awardDate', 'createdAt', 'updatedAt'];
    
    // CRITICAL: Special handling for the Drizzle ORM - we need actual Date objects
    console.log("Project data before timestamp processing:", 
      Object.entries(projectData)
        .filter(([k]) => timestampFields.includes(k))
        .map(([k, v]) => `${k}: ${v} (${typeof v})`)
    );
    
    // Process timestamp fields
    timestampFields.forEach(field => {
      if (field in projectData) {
        // Handle null explicitly - important to set null directly, not undefined
        if (projectData[field] === null || projectData[field] === undefined || projectData[field] === '') {
          // Keep null values for explicitly nullable fields
          if (field === 'deadline' || field === 'awardDate') {
            console.log(`Setting ${field} to null explicitly`);
            projectData[field] = null;
          } else {
            // For system fields like createdAt, just remove them
            console.log(`Removing ${field} field as it's null/undefined`);
            delete projectData[field];
          }
        } 
        // Convert strings to Date objects
        else if (typeof projectData[field] === 'string') {
          try {
            const dateStr = projectData[field];
            // Create a proper JavaScript Date object
            const date = new Date(dateStr);
            
            // Check if valid date
            if (!isNaN(date.getTime())) {
              console.log(`Converting ${field} from ${dateStr} to Date object: ${date}`);
              // Replace the string with the actual Date object that Drizzle needs
              projectData[field] = date;
            } else {
              // Invalid date string, remove the field
              console.log(`Invalid date string for ${field}, removing field:`, projectData[field]);
              delete projectData[field];
            }
          } catch (e) {
            // Error parsing date, remove the field
            console.log(`Error parsing date for ${field}, removing field:`, e);
            delete projectData[field];
          }
        } 
        // Already a Date object, leave it alone
        else if (projectData[field] instanceof Date) {
          console.log(`${field} is already a Date object:`, projectData[field]);
        } 
        // Unknown type, remove it
        else {
          console.log(`Invalid type for ${field}, expected Date but got ${typeof projectData[field]}`);
          delete projectData[field];
        }
      }
    });
    
    console.log('Sanitized project data for update:', projectData);
    
    // Update project
    const updatedProject = await storage.updateProject(projectId, projectData);
    
    // Handle reference documents updates (creativeDecks and productionDocs)
    // Only update if we have explicit reference documents to avoid removing uploaded files
    if (req.body.creativeDecks && Array.isArray(req.body.creativeDecks)) {
      // Remove existing creative deck documents that are references only (not uploaded files)
      const existingCreativeDecks = await storage.getProjectDocuments(projectId);
      for (const doc of existingCreativeDecks.filter(d => d.documentType === 'creative_deck' && d.fileSize === 0)) {
        console.log(`🗑️ Removing reference document: ${doc.fileName}`);
        await storage.deleteProjectDocument(doc.id);
      }
      
      // Add new creative deck references (skip invalid paths)
      for (const doc of req.body.creativeDecks) {
        if (doc.url && !doc.url.startsWith('/uploads/')) { // Avoid creating refs with invalid paths
          // Detect MIME type from filename extension
          const fileExt = (doc.name || 'Creative Deck').toLowerCase().split('.').pop();
          let mimeType = 'application/json'; // fallback
          if (fileExt === 'pdf') mimeType = 'application/pdf';
          else if (fileExt === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          else if (fileExt === 'doc') mimeType = 'application/msword';
          
          await storage.createProjectDocument({
            projectId: projectId,
            fileName: doc.name || 'Creative Deck',
            filePath: doc.url,
            fileSize: 0,
            fileType: mimeType,
            documentType: 'creative_deck',
            description: 'Creative reference deck',
            uploadedBy: userId,
            textContent: null,
          });
        } else {
          console.log(`⚠️ Skipping creative deck with invalid path: ${doc.url}`);
        }
      }
    }
    
    if (req.body.productionDocs && Array.isArray(req.body.productionDocs)) {
      // Remove existing production documents that are references only (not uploaded files)
      const existingProductionDocs = await storage.getProjectDocuments(projectId);
      for (const doc of existingProductionDocs.filter(d => d.documentType === 'production_requirements' && d.fileSize === 0)) {
        console.log(`🗑️ Removing reference document: ${doc.fileName}`);
        await storage.deleteProjectDocument(doc.id);
      }
      
      // Add new production document references (skip invalid paths)
      for (const doc of req.body.productionDocs) {
        if (doc.url && !doc.url.startsWith('/uploads/')) { // Avoid creating refs with invalid paths
          // Detect MIME type from filename extension
          const fileExt = (doc.name || 'Production Document').toLowerCase().split('.').pop();
          let mimeType = 'application/json'; // fallback
          if (fileExt === 'pdf') mimeType = 'application/pdf';
          else if (fileExt === 'docx') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          else if (fileExt === 'doc') mimeType = 'application/msword';
          
          await storage.createProjectDocument({
            projectId: projectId,
            fileName: doc.name || 'Production Document',
            filePath: doc.url,
            fileSize: 0,
            fileType: mimeType,
            documentType: 'production_requirements',
            description: 'Production requirements document',
            uploadedBy: userId,
            textContent: null,
          });
        } else {
          console.log(`⚠️ Skipping production doc with invalid path: ${doc.url}`);
        }
      }
    }
    
    // If tags are provided, update them
    if (req.body.tags && Array.isArray(req.body.tags)) {
      console.log(`Updating tags for project ${projectId}:`, req.body.tags);
      
      // Remove existing tags
      await storage.removeProjectTags(projectId);
      
      // Add new tags
      for (const tagId of req.body.tags) {
        await storage.addProjectTag(projectId, tagId);
      }
    } else {
      console.log(`No tags provided for project update ${projectId}`);
    }
    
    return res.status(200).json(updatedProject);
  } catch (error) {
    console.error("Error updating project:", error);
    return res.status(500).json({ message: "Failed to update project" });
  }
}

// Start availability check for a project
export async function startAvailabilityCheck(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to modify this project" });
    }
    
    // Check if project is in matching status
    if (project.status !== "matching") {
      return res.status(400).json({ 
        message: "Project must be in 'matching' status to start availability check" 
      });
    }
    
    // Update project status to 'availability_check'
    const updatedProject = await storage.updateProject(projectId, {
      status: "availability_check"
    });
    
    // Get top matching directors using our direct helper function
    const topMatches = await getTopMatchesForProject(projectId, 10);
    
    // For each matched director, create a director availability record and send a message
    const directorAvailabilityPromises = [];
    const messagePromises = [];
    
    const adminUser = await storage.getAdminUser();
    if (!adminUser) {
      console.error("No admin user found for system messages");
      return res.status(500).json({ message: "System error: No admin user found" });
    }
    
    for (const match of topMatches) {
      // Create director availability record
      directorAvailabilityPromises.push(
        storage.createDirectorAvailability({
          projectId: parseInt(projectId),
          directorId: match.directorId,
          status: "pending",
          notes: null
        })
      );
      
      // Get director user ID
      const directorProfile = await storage.getDirectorProfile(match.directorId);
      if (directorProfile) {
        // Create system message to notify director
        const directorUser = await storage.getUser(directorProfile.userId);
        if (directorUser) {
          const messageContent = `You have a new project opportunity! The '${project.title}' project is looking for a director, and we've identified you as a potential match. Please review the details and confirm your availability and interest.`;
          
          messagePromises.push(
            storage.createMessage({
              fromUserId: adminUser.id,
              toUserId: directorUser.id,
              projectId: parseInt(projectId),
              content: messageContent,
              messageType: "availability_check",
              actionUrl: `/director/projects/${projectId}`
            })
          );
        }
      }
    }
    
    // Wait for all operations to complete
    await Promise.all([...directorAvailabilityPromises, ...messagePromises]);
    
    return res.status(200).json({ 
      message: "Availability check started successfully",
      project: updatedProject
    });
  } catch (error) {
    console.error("Error starting availability check:", error);
    return res.status(500).json({ message: "Failed to start availability check" });
  }
}

// Delete a project
export async function deleteProject(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to delete this project" });
    }
    
    // Delete project
    await storage.deleteProject(projectId);
    
    return res.status(200).json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    return res.status(500).json({ message: "Failed to delete project" });
  }
}

// Get shortlist for a project
export async function getShortlist(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to view this shortlist" });
    }
    
    // Get shortlist
    const shortlist = await storage.getProjectShortlist(projectId);
    
    return res.status(200).json(shortlist);
  } catch (error) {
    console.error("Error getting shortlist:", error);
    return res.status(500).json({ message: "Failed to get shortlist" });
  }
}

// Add a director to the shortlist
export async function addToShortlist(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to modify this shortlist" });
    }
    
    // Get directorId from params if provided, otherwise from body
    let directorId: number;
    let matchScore: number | undefined;

    if (req.params.directorId) {
      // If directorId is in the URL params (using the /shortlist/:directorId endpoint)
      directorId = parseInt(req.params.directorId);
      if (isNaN(directorId)) {
        return res.status(400).json({ message: "Invalid director ID in URL" });
      }
      
      // Check if matchScore is in the body
      if (req.body && req.body.matchScore !== undefined) {
        const scoreSchema = z.number().min(0).max(1);
        try {
          matchScore = scoreSchema.parse(req.body.matchScore);
        } catch (err) {
          return res.status(400).json({ message: "Invalid match score (must be between 0 and 1)" });
        }
      }
    } else {
      // If using the /shortlist endpoint with body payload
      const shortlistSchema = z.object({
        directorId: z.number().int().positive(),
        matchScore: z.number().min(0).max(1).optional(),
      });
      
      try {
        const validatedData = shortlistSchema.parse(req.body);
        directorId = validatedData.directorId;
        matchScore = validatedData.matchScore;
      } catch (err) {
        if (err instanceof ZodError) {
          const validationError = fromZodError(err);
          return res.status(400).json({ message: validationError.message });
        }
        return res.status(400).json({ message: "Invalid request body" });
      }
    }
    
    // Check if director exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Check if already in shortlist
    const existingShortlist = await storage.getShortlistItem(projectId, directorId);
    if (existingShortlist) {
      return res.status(400).json({ message: "Director already in shortlist" });
    }
    
    // Add to shortlist
    const shortlistItem = await storage.addToShortlist({
      projectId,
      directorId,
      matchScore: matchScore || 0.8, // Default match score if not provided
      selected: false,
    });
    
    return res.status(201).json(shortlistItem);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error adding to shortlist:", error);
    return res.status(500).json({ message: "Failed to add to shortlist" });
  }
}

// Remove a director from the shortlist
export async function updateShortlistItem(req: Request, res: Response) {
  try {
    const { id: projectId, directorId } = req.params;
    const pId = parseInt(projectId);
    const dId = parseInt(directorId);
    const { selected, status, commitmentConfirmed } = req.body;

    // Validate the request
    if (isNaN(pId) || isNaN(dId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID or director ID",
      });
    }

    // Make sure the project exists
    const project = await storage.getProject(pId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // Make sure the director is in the shortlist
    const shortlistItem = await storage.getShortlistItem(pId, dId);
    if (!shortlistItem) {
      return res.status(404).json({
        success: false,
        message: "Director not in shortlist",
      });
    }

    // Update the shortlist item with the provided fields
    const updatedItem = await storage.updateShortlistSelection(
      pId, 
      dId, 
      selected !== undefined ? selected : shortlistItem.selected
    );

    // Return the updated shortlist item
    return res.status(200).json({
      success: true,
      shortlistItem: updatedItem,
    });
  } catch (error) {
    console.error("Error updating shortlist item:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred updating the shortlist item",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function removeFromShortlist(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(projectId) || isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to modify this shortlist" });
    }
    
    // Check if in shortlist
    const shortlistItem = await storage.getShortlistItem(projectId, directorId);
    if (!shortlistItem) {
      return res.status(404).json({ message: "Director not found in shortlist" });
    }
    
    // Remove from shortlist
    await storage.removeFromShortlist(projectId, directorId);
    
    return res.status(200).json({ message: "Director removed from shortlist successfully" });
  } catch (error) {
    console.error("Error removing from shortlist:", error);
    return res.status(500).json({ message: "Failed to remove from shortlist" });
  }
}

// Select a director for a project
export async function selectDirector(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const projectId = parseInt(req.params.id);
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(projectId) || isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    let authorized = false;
    
    if (user.role === "admin") {
      authorized = true;
    } else if (user.role === "client") {
      // Get client profile
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (clientProfile && clientProfile.id === project.clientId) {
        authorized = true;
      }
    }
    
    if (!authorized) {
      return res.status(403).json({ message: "Not authorized to select director for this project" });
    }
    
    // Check if in shortlist
    const shortlistItem = await storage.getShortlistItem(projectId, directorId);
    if (!shortlistItem) {
      return res.status(404).json({ message: "Director not found in shortlist" });
    }
    
    // Reset all selected directors
    await storage.resetSelectedDirectors(projectId);
    
    // Select this director
    const updatedShortlistItem = await storage.updateShortlistSelection(projectId, directorId, true);
    
    // Update project status to "selection"
    await storage.updateProject(projectId, { status: "selection" });
    
    return res.status(200).json(updatedShortlistItem);
  } catch (error) {
    console.error("Error selecting director:", error);
    return res.status(500).json({ message: "Failed to select director" });
  }
}
