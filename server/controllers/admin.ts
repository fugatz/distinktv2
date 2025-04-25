import { Request, Response } from "express";
import { storage } from "../storage";

// Get admin dashboard stats
export async function getDashboardStats(req: Request, res: Response) {
  try {
    // Get all users 
    const users = await storage.getAllUsers();
    
    // Get all projects
    const projects = await storage.getAllProjects();
    
    // Get all tags
    const tags = await storage.getTags();
    
    // Count user types
    const directors = users.filter(user => user.role === "director").length;
    const clients = users.filter(user => user.role === "client").length;
    const totalUsers = users.length;
    
    // Count projects by status
    const projectsByStatus: Record<string, number> = {};
    projects.forEach(project => {
      const status = project.status;
      projectsByStatus[status] = (projectsByStatus[status] || 0) + 1;
    });
    
    // Count tags by category
    const tagsByCategory: Record<string, number> = {};
    tags.forEach(tag => {
      const category = tag.category;
      tagsByCategory[category] = (tagsByCategory[category] || 0) + 1;
    });
    
    // Count tags by type
    const tagsByType: Record<string, number> = {};
    tags.forEach(tag => {
      const type = tag.type;
      tagsByType[type] = (tagsByType[type] || 0) + 1;
    });
    
    // Get recent activity
    const recentUsers = users
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
    
    const recentProjects = projects
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
    
    // Calculate monthly stats (simplified)
    const currentYear = new Date().getFullYear();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    const monthlyUsers = Array(6).fill(0).map((_, i) => {
      const month = new Date().getMonth() - 5 + i;
      const adjustedMonth = month < 0 ? month + 12 : month;
      const adjustedYear = month < 0 ? currentYear - 1 : currentYear;
      
      const count = users.filter(user => {
        const userDate = new Date(user.createdAt);
        return userDate.getMonth() === adjustedMonth && userDate.getFullYear() === adjustedYear;
      }).length;
      
      return {
        name: monthNames[adjustedMonth],
        users: count
      };
    });
    
    const monthlyProjects = Array(6).fill(0).map((_, i) => {
      const month = new Date().getMonth() - 5 + i;
      const adjustedMonth = month < 0 ? month + 12 : month;
      const adjustedYear = month < 0 ? currentYear - 1 : currentYear;
      
      const count = projects.filter(project => {
        const projectDate = new Date(project.createdAt);
        return projectDate.getMonth() === adjustedMonth && projectDate.getFullYear() === adjustedYear;
      }).length;
      
      return {
        name: monthNames[adjustedMonth],
        projects: count
      };
    });
    
    // Combine monthly stats
    const monthlyStats = monthlyUsers.map((item, index) => ({
      ...item,
      projects: monthlyProjects[index].projects
    }));
    
    const dashboardStats = {
      userStats: {
        directors,
        clients,
        totalUsers,
        totalTags: tags.length
      },
      projectsByStatus,
      tagsByCategory,
      tagsByType,
      recentUsers,
      recentProjects,
      monthlyStats
    };
    
    res.status(200).json(dashboardStats);
  } catch (error) {
    console.error("Error fetching admin dashboard stats:", error);
    res.status(500).json({ message: "Failed to fetch admin dashboard statistics" });
  }
}

// Get all users for admin panel
export async function getAllUsers(req: Request, res: Response) {
  try {
    const users = await storage.getAllUsers();
    res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
}

// Get all projects for admin panel
export async function getAllProjects(req: Request, res: Response) {
  try {
    const projects = await storage.getAllProjects();
    res.status(200).json(projects);
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
}

// Get all tags for admin panel
export async function getAllTags(req: Request, res: Response) {
  try {
    const tags = await storage.getTags();
    res.status(200).json(tags);
  } catch (error) {
    console.error("Error fetching tags:", error);
    res.status(500).json({ message: "Failed to fetch tags" });
  }
}