import { Request, Response } from "express";
import { storage } from "../storage";
import * as bcrypt from "bcrypt";
import { eq, and, or, desc } from "drizzle-orm";
import { oneSignalUserSync } from "../services/onesignal-user-sync";

async function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10);
}



export async function getAllUsers(req: Request, res: Response) {
  try {
    const users = await storage.getAllUsers();
    res.json(users);
  } catch (error) {
    console.error("Error getting all users:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getUserById(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    const user = await storage.getUserWithProfile(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json(user);
  } catch (error) {
    console.error("Error getting user by ID:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function createUser(req: Request, res: Response) {
  try {
    const { email, password, name, role } = req.body;
    
    // Check if email is already in use
    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "Email already in use" });
    }
    
    // Hash the password
    const hashedPassword = await hashPassword(password);
    
    // Create the user
    const user = await storage.createUser({
      email,
      password: hashedPassword,
      name,
      role: role || "client",
      status: "active",
      verified: true,
    });
    
    // Sync admin-created user to OneSignal
    try {
      await oneSignalUserSync.syncUser({
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        language: 'en',
        isActive: true
      });
      console.log(`✅ OneSignal sync complete for admin-created user: ${user.email} (${user.role})`);
    } catch (onesignalError) {
      console.error(`OneSignal sync failed for admin-created user ${user.id}:`, onesignalError);
      // Don't fail user creation if OneSignal fails
    }
    
    res.status(201).json(user);
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateUser(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    const user = await storage.getUser(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // If password is being updated, hash it
    const updateData = { ...req.body };
    if (updateData.password) {
      updateData.password = await hashPassword(updateData.password);
    }
    
    const updatedUser = await storage.updateUser(id, updateData);
    
    // If the user is updating their own account and they're currently logged in,
    // update the session to reflect any changes
    if (req.session.userId === id) {
      // We need to refresh the session if the user has updated their own account
      // This prevents losing admin status after updating password
      req.session.touch();
      
      // If the updated user is the currently logged-in user, update req.user
      // so that subsequent middleware calls in the same request still work
      if (req.user && req.user.id === id) {
        req.user = updatedUser;
      }
    }
    
    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateUserStatus(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    const { status } = req.body;
    if (!status || !["active", "inactive", "suspended", "archived"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    
    const user = await storage.getUser(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const updatedUser = await storage.updateUser(id, { status });
    
    // If the user is updating their own account and they're currently logged in,
    // update the session to reflect any changes
    if (req.session.userId === id) {
      req.session.touch();
      
      // If the updated user is the currently logged-in user, update req.user
      if (req.user && req.user.id === id) {
        req.user = updatedUser;
      }
    }
    
    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating user status:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function unarchiveUser(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Use getUserById with includeArchived=true to find the user regardless of status
    const user = await storage.getUserById(id, true);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // If user is not archived, notify the client
    if (user.status !== "archived") {
      return res.status(400).json({ message: "User is not archived", user });
    }
    
    // Update the user status to "active"
    const updatedUser = await storage.updateUser(id, { status: "active" });
    res.status(200).json({ message: "User successfully unarchived", user: updatedUser });
  } catch (error) {
    console.error("Error unarchiving user:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateUserVerification(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    const { verified } = req.body;
    if (typeof verified !== "boolean") {
      return res.status(400).json({ message: "Invalid verification status" });
    }
    
    const user = await storage.getUser(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Only update verifiedAt when verification status is actually changing
    const updateData: any = { verified };
    
    // Set verifiedAt only when changing from false to true (verifying for the first time)
    if (verified && !user.verified) {
      updateData.verifiedAt = new Date();
    }
    // Clear verifiedAt only when changing from true to false (unverifying)
    else if (!verified && user.verified) {
      updateData.verifiedAt = null;
    }
    // Otherwise preserve existing verifiedAt timestamp
    
    const updatedUser = await storage.updateUser(id, updateData);
    
    // If the user is updating their own account and they're currently logged in,
    // update the session to reflect any changes
    if (req.session.userId === id) {
      req.session.touch();
      
      // If the updated user is the currently logged-in user, update req.user
      if (req.user && req.user.id === id) {
        req.user = updatedUser;
      }
    }
    
    res.json(updatedUser);
  } catch (error) {
    console.error("Error updating user verification:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function deleteUser(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Use getUserById with includeArchived=true to find the user even if already archived
    const user = await storage.getUserById(id, true);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // If user is already archived, notify the client
    if (user.status === "archived") {
      return res.status(200).json({ message: "User is already archived", user });
    }
    
    // Don't allow users to archive themselves
    if (req.session.userId === id) {
      return res.status(400).json({ message: "You cannot archive your own account" });
    }
    
    // Update the user status to "archived" instead of deleting
    const updatedUser = await storage.updateUser(id, { status: "archived" });
    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error archiving user:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getDirectorAgreementStatuses(req: Request, res: Response) {
  try {
    // Only admins should be able to access this endpoint
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Get all director profiles with their agreement status
    const directorProfiles = await storage.getAllDirectorProfiles();
    
    // For each director profile, get the user information
    const directorsWithDetails = await Promise.all(
      directorProfiles.map(async (profile) => {
        const user = await storage.getUserById(profile.userId, true);
        
        if (!user) {
          return null;
        }
        
        return {
          id: profile.id,
          userId: profile.userId,
          name: user.name,
          email: user.email,
          agreementAccepted: profile.agreementAccepted,
          agreementAcceptedDate: profile.agreementAcceptedDate,
          agreementAcceptedByAdmin: profile.agreementAcceptedByAdmin || false,
        };
      })
    );
    
    // Filter out any null entries
    const validDirectors = directorsWithDetails.filter(Boolean);
    
    return res.status(200).json(validDirectors);
  } catch (error) {
    console.error('Error fetching director agreement statuses:', error);
    return res.status(500).json({ message: 'An error occurred while fetching director agreement statuses' });
  }
}

// Add an endpoint to allow admins to send agreement reminders
export async function sendAgreementReminder(req: Request, res: Response) {
  try {
    // Only admins should be able to access this endpoint
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile
    const directorProfile = await storage.getDirectorProfile(directorId);
    
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Get the user information
    const user = await storage.getUserById(directorProfile.userId, true);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Check if the director has already accepted the agreement
    if (directorProfile.agreementAccepted) {
      return res.status(400).json({ message: 'This director has already accepted the agreement' });
    }
    
    // In a real implementation, we would send an email here using a service like SendGrid
    // For now, we'll just log it and return success
    console.log(`[MOCK] Sending agreement reminder to ${user.email} for director ID ${directorId}`);
    
    return res.status(200).json({ message: 'Reminder sent successfully' });
  } catch (error) {
    console.error('Error sending agreement reminder:', error);
    return res.status(500).json({ message: 'An error occurred while sending the agreement reminder' });
  }
}

// Additional admin controller functions for projects, tags, and statistics dashboards

export async function getAllProjects(req: Request, res: Response) {
  try {
    const projects = await storage.getAllProjects();
    res.json(projects);
  } catch (error) {
    console.error("Error getting all projects:", error);
    res.status(500).json({ message: "Server error" });
  }
}

// Get all pending projects (status=pending_review)
export async function getPendingProjects(req: Request, res: Response) {
  try {
    const projects = await storage.getProjectsByStatus("pending_review");
    
    if (!projects || !Array.isArray(projects)) {
      return res.json([]);
    }
    
    // Add client details to each project
    const projectsWithClientDetails = await Promise.all(projects.map(async (project) => {
      try {
        // Check if project has a valid clientId
        if (!project.clientId || isNaN(project.clientId)) {
          return {
            ...project,
            clientName: "Unknown",
            clientEmail: "Unknown",
            clientCompany: "Unknown"
          };
        }
        
        const client = await storage.getClientProfile(project.clientId);
        let user = null;
        
        if (client && client.userId) {
          user = await storage.getUser(client.userId);
        }
        
        return {
          ...project,
          clientName: user?.name || "Unknown",
          clientEmail: user?.email || "Unknown",
          clientCompany: client?.companyName || "Unknown"
        };
      } catch (profileError) {
        console.error(`Error getting client details for project ${project.id}:`, profileError);
        return {
          ...project,
          clientName: "Unknown",
          clientEmail: "Unknown",
          clientCompany: "Unknown"
        };
      }
    }));
    
    res.json(projectsWithClientDetails);
  } catch (error) {
    console.error("Error getting pending projects:", error);
    res.status(500).json({ message: "Server error" });
  }
}

// Get count of pending projects
export async function getPendingProjectsCount(req: Request, res: Response) {
  try {
    const projects = await storage.getProjectsByStatus("pending_review");
    
    if (!projects || !Array.isArray(projects)) {
      return res.json({ count: 0 });
    }
    
    res.json({ count: projects.length });
  } catch (error) {
    console.error("Error getting pending projects count:", error);
    res.status(500).json({ message: "Server error" });
  }
}

/**
 * Get all projects in the matching stage for the admin matching dashboard
 */
export async function getMatchingProjects(req: Request, res: Response) {
  try {
    const projects = await storage.getProjectsByStatus("matching");
    
    if (!projects || !Array.isArray(projects)) {
      return res.json([]);
    }
    
    // Add client details and metrics to each project
    const projectsWithDetails = await Promise.all(projects.map(async (project) => {
      try {
        // Get client details
        const client = project.clientId ? await storage.getUser(project.clientId) : null;
        
        // Get project tags
        const tags = await storage.getProjectTags(project.id);
        
        // Get project metrics
        const metrics = await storage.getProjectMetrics(project.id);
        
        // Get shortlist count - ensure we use the correct method name from IStorage
        const shortlist = await storage.getProjectShortlist(project.id);
        const shortlistCount = shortlist ? shortlist.length : 0;
        
        // Format the data for the frontend
        const matchingStatus = {
          totalDirectorsMatched: metrics?.totalDirectorsMatched || 0,
          aiMatchingDate: metrics?.aiMatchingDate || null,
          shortlistCount: shortlistCount
        };
        
        return {
          ...project,
          clientName: client?.name || "Unknown Client",
          tags: tags || [],
          matchingStatus
        };
      } catch (err) {
        console.error(`Error processing project ${project.id}:`, err);
        return {
          ...project,
          clientName: "Error Loading",
          tags: [],
          matchingStatus: {
            totalDirectorsMatched: 0,
            aiMatchingDate: null,
            shortlistCount: 0
          }
        };
      }
    }));
    
    res.json(projectsWithDetails);
  } catch (error) {
    console.error("Error getting matching projects:", error);
    res.status(500).json({ message: "Server error" });
  }
}





// Approve a pending project (change status to matching)
export async function approveProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    const project = await storage.getProject(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    if (project.status !== "pending_review") {
      return res.status(400).json({ message: "Project is not pending review" });
    }
    
    // Update project status to matching
    const updatedProject = await storage.updateProject(id, { 
      status: "matching",
      adminReviewDate: new Date() 
    });
    
    // Record the admin review in the project metrics
    const projectMetrics = await storage.getProjectMetricsByProjectId(id);
    if (projectMetrics) {
      await storage.updateProjectMetrics(projectMetrics.id, { 
        adminReviewDate: new Date() 
      });
    } else {
      await storage.createProjectMetrics({
        projectId: id,
        adminReviewDate: new Date()
      });
    }
    
    res.json(updatedProject);
  } catch (error) {
    console.error("Error approving project:", error);
    res.status(500).json({ message: "Server error" });
  }
}

// Reject a pending project (change status back to draft)
export async function rejectProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    const { feedback } = req.body;
    if (!feedback) {
      return res.status(400).json({ message: "Feedback is required" });
    }
    
    const project = await storage.getProject(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    if (project.status !== "pending_review") {
      return res.status(400).json({ message: "Project is not pending review" });
    }
    
    // Update project status to draft
    const updatedProject = await storage.updateProject(id, { 
      status: "draft",
      adminFeedback: feedback 
    });
    
    // Get client profile to send notification
    const clientProfile = await storage.getClientProfile(project.clientId);
    if (clientProfile) {
      const user = await storage.getUser(clientProfile.userId);
      if (user) {
        // In a real implementation, we would send an email here
        console.log(`[MOCK] Sending project rejection notification to ${user.email} for project ID ${id}`);
      }
    }
    
    res.json(updatedProject);
  } catch (error) {
    console.error("Error rejecting project:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getProjectById(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    const project = await storage.getProject(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    res.json(project);
  } catch (error) {
    console.error("Error getting project by ID:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function createProject(req: Request, res: Response) {
  try {
    const project = await storage.createProject(req.body);
    res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    const project = await storage.getProject(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    const updatedProject = await storage.updateProject(id, req.body);
    res.json(updatedProject);
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function deleteProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    const project = await storage.getProject(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    await storage.deleteProject(id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getAllTags(req: Request, res: Response) {
  try {
    const tags = await storage.getAllTags();
    res.json(tags);
  } catch (error) {
    console.error("Error getting all tags:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getDashboardStats(req: Request, res: Response) {
  try {
    // Gather various stats for the admin dashboard
    const [userCount, directorCount, photographerCount, editorCount, creatorCount, allTalentCount, clientCount, projectCount, activeProjectCount] = await Promise.all([
      storage.countUsers(),
      storage.countDirectors(),
      storage.countPhotographers(),
      storage.countEditors(),
      storage.countCreators(),
      storage.countAllTalent(),
      storage.countClients(),
      storage.countProjects(),
      storage.countActiveProjects(),
    ]);
    
    res.json({
      userCount,
      directorCount,
      photographerCount,
      editorCount,
      creatorCount,
      allTalentCount,
      clientCount,
      projectCount,
      activeProjectCount,
      // You could add more stats here
    });
  } catch (error) {
    console.error("Error getting dashboard stats:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getClientProfiles(req: Request, res: Response) {
  try {
    const clientProfiles = await storage.getClientProfiles();
    res.json(clientProfiles);
  } catch (error) {
    console.error("Error getting client profiles:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateClientProfile(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid client profile ID" });
    }
    
    // Get the client profile to ensure it exists
    const clientProfile = await storage.getClientProfile(id);
    if (!clientProfile) {
      return res.status(404).json({ message: "Client profile not found" });
    }
    
    // Update the client profile
    const updatedProfile = await storage.updateClientProfile(id, req.body);
    res.json(updatedProfile);
  } catch (error) {
    console.error("Error updating client profile:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getUnverifiedUsers(req: Request, res: Response) {
  try {
    // Get all users and filter by verification status
    const users = await storage.getAllUsers();
    
    // Filter unverified users and organize by role
    const unverifiedUsers = users.filter(user => user.verified === false && user.status === 'active');
    const unverifiedDirectors = unverifiedUsers.filter(user => user.role === 'director');
    const unverifiedClients = unverifiedUsers.filter(user => user.role === 'client');
    
    res.json({
      directors: unverifiedDirectors,
      clients: unverifiedClients,
      totalCount: unverifiedUsers.length
    });
  } catch (error) {
    console.error("Error getting unverified users:", error);
    res.status(500).json({ message: "Failed to get unverified users" });
  }
}

export async function getRecentClients(req: Request, res: Response) {
  try {
    const recentClients = await storage.getRecentClients(10);
    res.json(recentClients);
  } catch (error) {
    console.error("Error getting recent clients:", error);
    res.status(500).json({ message: "Failed to get recent clients" });
  }
}

export async function getRecentProjects(req: Request, res: Response) {
  try {
    const recentProjects = await storage.getRecentProjects(10);
    res.json(recentProjects);
  } catch (error) {
    console.error("Error getting recent projects:", error);
    res.status(500).json({ message: "Failed to get recent projects" });
  }
}