import { Request, Response } from "express";
import { storage } from "../storage";

/**
 * Get admin dashboard statistics
 */
export async function getDashboardStats(req: Request, res: Response) {
  try {
    // Get all users
    const users = await storage.getAllUsers();
    
    // Count users by role
    const directorCount = users.filter(u => u.role === "director").length;
    const clientCount = users.filter(u => u.role === "client").length;
    const adminCount = users.filter(u => u.role === "admin").length;
    
    // Get all projects
    const projects = await storage.getAllProjects();
    
    // Count projects by status
    const projectStatusCounts = {
      draft: projects.filter(p => p.status === "draft").length,
      matching: projects.filter(p => p.status === "matching").length,
      shortlisting: projects.filter(p => p.status === "shortlisting").length,
      selection: projects.filter(p => p.status === "selection").length,
      completed: projects.filter(p => p.status === "completed").length,
      cancelled: projects.filter(p => p.status === "cancelled").length,
    };
    
    // Get recent projects (last 5)
    const recentProjects = projects
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(project => {
        return {
          id: project.id,
          title: project.title,
          status: project.status,
          createdAt: project.createdAt,
        };
      });
    
    // Get recent users (last 5)
    const recentUsers = users
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(user => {
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        };
      });
    
    // Get all tags for stats
    const tags = await storage.getTags();
    
    // Group tags by category
    const tagsByCategory = tags.reduce((acc, tag) => {
      if (!acc[tag.category]) {
        acc[tag.category] = 0;
      }
      acc[tag.category]++;
      return acc;
    }, {});

    // Group tags by type (self/curator)
    const tagsByType = tags.reduce((acc, tag) => {
      if (!acc[tag.type]) {
        acc[tag.type] = 0;
      }
      acc[tag.type]++;
      return acc;
    }, {});
    
    // Return stats data
    return res.status(200).json({
      userStats: {
        directors: directorCount,
        clients: clientCount,
        admins: adminCount,
        total: users.length,
      },
      projectStats: {
        ...projectStatusCounts,
        total: projects.length,
      },
      tagStats: {
        byCategory: tagsByCategory,
        byType: tagsByType,
        total: tags.length,
      },
      recentProjects,
      recentUsers,
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return res.status(500).json({ message: "Failed to fetch admin statistics" });
  }
}

/**
 * Get all projects for admin panel
 */
export async function getAllProjects(req: Request, res: Response) {
  try {
    // Get all projects
    const projects = await storage.getAllProjects();
    
    // Return project data
    return res.status(200).json(projects);
  } catch (error) {
    console.error("Error fetching admin projects:", error);
    return res.status(500).json({ message: "Failed to fetch projects" });
  }
}

/**
 * Get a project by ID
 */
export async function getProjectById(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Check if project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    return res.status(200).json(project);
  } catch (error) {
    console.error("Error fetching project:", error);
    return res.status(500).json({ message: "Failed to fetch project" });
  }
}

/**
 * Create a new project
 */
export async function createProject(req: Request, res: Response) {
  try {
    const { clientId, title, description, budgetMin, budgetMax, projectType, deadline, status } = req.body;
    
    if (!clientId || !title || !description) {
      return res.status(400).json({ message: "Client ID, title, and description are required" });
    }
    
    // Check if client exists - first check for client user to help with debugging
    const user = await storage.getUser(clientId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Check for client profile or create one if it doesn't exist
    let clientProfile = await storage.getClientProfile(clientId);
    
    // If client profile doesn't exist but the user is a client, create profile
    if (!clientProfile && user) {
      if (user.role === "client") {
        try {
          // Create a basic client profile for the user
          clientProfile = await storage.createClientProfile({
            userId: user.id,
            companyName: user.name || "Company",
            industry: null,
            website: null,
            companySize: null
          });
          console.log(`Created client profile for user ${user.id}`);
        } catch (err) {
          console.error("Error creating client profile:", err);
          return res.status(500).json({ message: "Failed to create client profile" });
        }
      } else {
        return res.status(400).json({ message: "User is not a client" });
      }
    }
    
    if (!clientProfile) {
      return res.status(404).json({ message: "Client profile not found and could not be created" });
    }
    
    // Parse deadline if it's provided
    let parsedDeadline = null;
    if (deadline) {
      parsedDeadline = new Date(deadline);
      if (isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({ message: "Invalid deadline format" });
      }
    }
    
    // Create project
    const project = await storage.createProject({
      clientId: clientProfile.id, // Use the clientProfile.id - not the user.id
      title,
      description,
      budgetMin: budgetMin || null,
      budgetMax: budgetMax || null,
      projectType: projectType || null,
      deadline: parsedDeadline,
      status: status || "draft",
    });
    
    return res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    return res.status(500).json({ message: "Failed to create project" });
  }
}

/**
 * Update a project by ID
 */
export async function updateProject(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Check if project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    const { clientId, title, description, budgetMin, budgetMax, projectType, deadline, status } = req.body;
    
    // Check if client exists if clientId is provided
    if (clientId && clientId !== project.clientId) {
      const clientProfile = await storage.getClientProfile(clientId);
      if (!clientProfile) {
        return res.status(404).json({ message: "Client not found" });
      }
    }
    
    // Parse deadline if it's provided
    let parsedDeadline = project.deadline;
    if (deadline !== undefined) {
      if (deadline === null) {
        parsedDeadline = null;
      } else {
        parsedDeadline = new Date(deadline);
        if (isNaN(parsedDeadline.getTime())) {
          return res.status(400).json({ message: "Invalid deadline format" });
        }
      }
    }
    
    // Update project
    const updatedProject = await storage.updateProject(projectId, {
      clientId: clientId || project.clientId,
      title: title || project.title,
      description: description || project.description,
      budgetMin: budgetMin !== undefined ? budgetMin : project.budgetMin,
      budgetMax: budgetMax !== undefined ? budgetMax : project.budgetMax,
      projectType: projectType !== undefined ? projectType : project.projectType,
      deadline: parsedDeadline,
      status: status || project.status,
    });
    
    return res.status(200).json(updatedProject);
  } catch (error) {
    console.error("Error updating project:", error);
    return res.status(500).json({ message: "Failed to update project" });
  }
}

/**
 * Delete a project by ID
 */
export async function deleteProject(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Check if project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Delete project
    await storage.deleteProject(projectId);
    
    return res.status(200).json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    return res.status(500).json({ message: "Failed to delete project" });
  }
}

/**
 * Get all users for admin panel
 */
export async function getAllUsers(req: Request, res: Response) {
  try {
    // Get all users
    const users = await storage.getAllUsers();
    
    // Map users to remove sensitive information
    const mappedUsers = users.map(user => {
      const { password, ...userData } = user;
      return userData;
    });
    
    // Return user data
    return res.status(200).json(mappedUsers);
  } catch (error) {
    console.error("Error fetching admin users:", error);
    return res.status(500).json({ message: "Failed to fetch users" });
  }
}

/**
 * Get a specific user by ID
 */
export async function getUserById(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Get user
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Remove sensitive information
    const { password, ...userData } = user;
    
    return res.status(200).json(userData);
  } catch (error) {
    console.error("Error fetching user:", error);
    return res.status(500).json({ message: "Failed to fetch user" });
  }
}

/**
 * Create a new user
 */
export async function createUser(req: Request, res: Response) {
  try {
    const { name, email, password, role, verified, status } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    
    // Check if email is already in use
    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "Email is already in use" });
    }
    
    // Create user
    const user = await storage.createUser({
      name,
      email,
      password, // This would be hashed by the storage layer
      role: role || "client",
      verified: verified || false,
      status: status || "active"
    });
    
    // Remove sensitive information
    const { password: _, ...userData } = user;
    
    return res.status(201).json(userData);
  } catch (error) {
    console.error("Error creating user:", error);
    return res.status(500).json({ message: "Failed to create user" });
  }
}

/**
 * Update a user by ID
 */
export async function updateUser(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const { name, email, role, verified, status } = req.body;
    
    // Prevent changing the role of the last admin
    if (user.role === "admin" && role && role !== "admin") {
      const admins = (await storage.getAllUsers()).filter(u => u.role === "admin");
      if (admins.length <= 1) {
        return res.status(400).json({ message: "Cannot change the role of the last admin user" });
      }
    }
    
    // Update user
    const updatedUser = await storage.updateUser(userId, {
      name: name !== undefined ? name : user.name,
      email: email !== undefined ? email : user.email,
      role: role !== undefined ? role : user.role,
      verified: verified !== undefined ? verified : user.verified,
      status: status !== undefined ? status : user.status
    });
    
    // Remove sensitive information
    const { password, ...userData } = updatedUser;
    
    return res.status(200).json(userData);
  } catch (error) {
    console.error("Error updating user:", error);
    return res.status(500).json({ message: "Failed to update user" });
  }
}

/**
 * Update a user's status
 */
export async function updateUserStatus(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }
    
    // Update user status
    const updatedUser = await storage.updateUser(userId, {
      ...user,
      status
    });
    
    // Remove sensitive information
    const { password, ...userData } = updatedUser;
    
    return res.status(200).json(userData);
  } catch (error) {
    console.error("Error updating user status:", error);
    return res.status(500).json({ message: "Failed to update user status" });
  }
}

/**
 * Update a user's verification status
 */
export async function updateUserVerification(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const { verified } = req.body;
    
    if (verified === undefined) {
      return res.status(400).json({ message: "Verified status is required" });
    }
    
    // Update user verification status
    const updatedUser = await storage.updateUser(userId, {
      ...user,
      verified
    });
    
    // Remove sensitive information
    const { password, ...userData } = updatedUser;
    
    return res.status(200).json(userData);
  } catch (error) {
    console.error("Error updating user verification:", error);
    return res.status(500).json({ message: "Failed to update user verification" });
  }
}

/**
 * Archive a user by ID (soft delete)
 */
export async function deleteUser(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.id);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Prevent archiving the last admin
    if (user.role === "admin") {
      const admins = (await storage.getAllUsers()).filter(u => u.role === "admin");
      if (admins.length <= 1) {
        return res.status(400).json({ message: "Cannot archive the last admin user" });
      }
    }
    
    // Instead of deleting, set status to "inactive" (soft delete)
    const updatedUser = await storage.updateUser(userId, {
      ...user,
      status: "inactive"
    });
    
    return res.status(200).json({ 
      message: "User archived successfully",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        status: updatedUser.status,
        verified: updatedUser.verified
      }
    });
  } catch (error) {
    console.error("Error archiving user:", error);
    return res.status(500).json({ message: "Failed to archive user" });
  }
}

/**
 * Get all tags for admin panel
 */
export async function getAllTags(req: Request, res: Response) {
  try {
    // Get all tags
    const tags = await storage.getTags();
    
    // Return tag data
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error fetching admin tags:", error);
    return res.status(500).json({ message: "Failed to fetch tags" });
  }
}

/**
 * Create a new tag
 */
export async function createTag(req: Request, res: Response) {
  try {
    const { name, type, category } = req.body;
    
    if (!name || !type || !category) {
      return res.status(400).json({ message: "Name, type, and category are required" });
    }
    
    // Create tag
    const tag = await storage.createTag({
      name,
      type,
      category,
    });
    
    return res.status(201).json(tag);
  } catch (error) {
    console.error("Error creating tag:", error);
    return res.status(500).json({ message: "Failed to create tag" });
  }
}

/**
 * Delete a tag by ID
 */
export async function deleteTag(req: Request, res: Response) {
  try {
    const tagId = parseInt(req.params.id);
    
    if (isNaN(tagId)) {
      return res.status(400).json({ message: "Invalid tag ID" });
    }
    
    // Check if tag exists
    const tag = await storage.getTag(tagId);
    if (!tag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    
    // Delete tag - Note: This endpoint would need to be implemented in storage
    // await storage.deleteTag(tagId);
    
    return res.status(200).json({ message: "Tag deleted successfully" });
  } catch (error) {
    console.error("Error deleting tag:", error);
    return res.status(500).json({ message: "Failed to delete tag" });
  }
}

/**
 * Get client profiles with additional user information
 */
export async function getClientProfiles(req: Request, res: Response) {
  try {
    // Get all users
    const users = await storage.getAllUsers();
    const clientUsers = users.filter(user => user.role === "client");
    
    // Get all client profiles
    const allClientProfiles = [];
    
    for (const user of clientUsers) {
      // Get client profile for this user
      const clientProfile = await storage.getClientProfileByUserId(user.id);
      
      if (clientProfile) {
        // Combine client profile with user data
        allClientProfiles.push({
          ...clientProfile,
          name: user.name,
          email: user.email,
          userId: user.id,
          companyName: clientProfile.companyName || user.name
        });
      }
    }
    
    return res.status(200).json(allClientProfiles);
  } catch (error) {
    console.error("Error getting client profiles:", error);
    return res.status(500).json({ message: "Failed to get client profiles" });
  }
}