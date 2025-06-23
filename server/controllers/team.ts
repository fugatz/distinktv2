import { Request, Response } from "express";
import { storage } from "../storage";
import { insertTeamMemberSchema, insertReelFeedbackSchema, insertTreatmentFeedbackSchema } from "../../shared/schema";
import { z } from "zod";

// Team Member Management
export async function getTeamMembers(req: Request, res: Response) {
  try {
    const clientProfileId = parseInt(req.params.clientProfileId);
    if (isNaN(clientProfileId)) {
      return res.status(400).json({ message: "Invalid client profile ID" });
    }

    const teamMembers = await storage.getTeamMembers(clientProfileId);
    return res.status(200).json(teamMembers);
  } catch (error) {
    console.error("Error getting team members:", error);
    return res.status(500).json({ message: "Failed to get team members" });
  }
}

export async function getTeamMember(req: Request, res: Response) {
  try {
    const teamMemberId = parseInt(req.params.id);
    if (isNaN(teamMemberId)) {
      return res.status(400).json({ message: "Invalid team member ID" });
    }

    const teamMember = await storage.getTeamMember(teamMemberId);
    if (!teamMember) {
      return res.status(404).json({ message: "Team member not found" });
    }

    return res.status(200).json(teamMember);
  } catch (error) {
    console.error("Error getting team member:", error);
    return res.status(500).json({ message: "Failed to get team member" });
  }
}

export async function createTeamMember(req: Request, res: Response) {
  try {
    if (!req.user || (req.user.role !== "client" && req.user.role !== "admin")) {
      return res.status(403).json({ message: "Unauthorized to create team members" });
    }

    const validatedData = insertTeamMemberSchema.parse({
      ...req.body,
      invitedBy: req.user.id,
    });

    // Check if clientProfileId belongs to the user making the request (if they're a client)
    if (req.user.role === "client") {
      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile || clientProfile.id !== validatedData.clientProfileId) {
        return res.status(403).json({ 
          message: "You can only add team members to your own client profile" 
        });
      }
    }

    // Create the team member
    const teamMember = await storage.createTeamMember(validatedData);

    return res.status(201).json(teamMember);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid team member data", 
        errors: error.errors 
      });
    }
    console.error("Error creating team member:", error);
    return res.status(500).json({ message: "Failed to create team member" });
  }
}

export async function updateTeamMember(req: Request, res: Response) {
  try {
    if (!req.user || (req.user.role !== "client" && req.user.role !== "admin")) {
      return res.status(403).json({ message: "Unauthorized to update team members" });
    }

    const teamMemberId = parseInt(req.params.id);
    if (isNaN(teamMemberId)) {
      return res.status(400).json({ message: "Invalid team member ID" });
    }

    // Get existing team member
    const existingTeamMember = await storage.getTeamMember(teamMemberId);
    if (!existingTeamMember) {
      return res.status(404).json({ message: "Team member not found" });
    }

    // If user is a client, verify they are associated with this team member
    if (req.user.role === "client") {
      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile || clientProfile.id !== existingTeamMember.clientProfileId) {
        return res.status(403).json({ 
          message: "You can only update team members from your own client profile" 
        });
      }
    }

    // Update the team member (excluding some fields that shouldn't be updated)
    const updatedTeamMember = await storage.updateTeamMember(teamMemberId, {
      role: req.body.role,
      permissions: req.body.permissions,
    });

    return res.status(200).json(updatedTeamMember);
  } catch (error) {
    console.error("Error updating team member:", error);
    return res.status(500).json({ message: "Failed to update team member" });
  }
}

export async function deleteTeamMember(req: Request, res: Response) {
  try {
    if (!req.user || (req.user.role !== "client" && req.user.role !== "admin")) {
      return res.status(403).json({ message: "Unauthorized to delete team members" });
    }

    const teamMemberId = parseInt(req.params.id);
    if (isNaN(teamMemberId)) {
      return res.status(400).json({ message: "Invalid team member ID" });
    }

    // Get existing team member
    const existingTeamMember = await storage.getTeamMember(teamMemberId);
    if (!existingTeamMember) {
      return res.status(404).json({ message: "Team member not found" });
    }

    // If user is a client, verify they are associated with this team member
    if (req.user.role === "client") {
      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile || clientProfile.id !== existingTeamMember.clientProfileId) {
        return res.status(403).json({ 
          message: "You can only delete team members from your own client profile" 
        });
      }
    }

    // Delete the team member
    await storage.deleteTeamMember(teamMemberId);

    return res.status(200).json({ message: "Team member deleted successfully" });
  } catch (error) {
    console.error("Error deleting team member:", error);
    return res.status(500).json({ message: "Failed to delete team member" });
  }
}

// Team Member Dashboard
export async function getTeamMemberDashboard(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Team members can only view their own dashboard
    if (req.user.role === "team_member") {
      const teamMember = await storage.getTeamMemberByUserId(req.user.id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member profile not found" });
      }
      
      const projectsData = await storage.getTeamMemberProjectsData(teamMember.id);
      return res.status(200).json(projectsData);
    } 
    // Clients can view dashboards for all their team members
    else if (req.user.role === "client") {
      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile) {
        return res.status(404).json({ message: "Client profile not found" });
      }
      
      const teamMembers = await storage.getTeamMembers(clientProfile.id);
      const teamMemberId = parseInt(req.params.teamMemberId);
      
      // Verify the team member belongs to this client
      const teamMember = teamMembers.find(tm => tm.id === teamMemberId);
      if (!teamMember) {
        return res.status(403).json({ message: "Unauthorized to access this team member's dashboard" });
      }
      
      const projectsData = await storage.getTeamMemberProjectsData(teamMemberId);
      return res.status(200).json(projectsData);
    }
    // Admins can view any team member's dashboard
    else if (req.user.role === "admin") {
      const teamMemberId = parseInt(req.params.teamMemberId);
      if (isNaN(teamMemberId)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const projectsData = await storage.getTeamMemberProjectsData(teamMemberId);
      return res.status(200).json(projectsData);
    } else {
      return res.status(403).json({ message: "Unauthorized to view team member dashboards" });
    }
  } catch (error) {
    console.error("Error getting team member dashboard:", error);
    return res.status(500).json({ message: "Failed to get team member dashboard" });
  }
}

// Feedback Endpoints
export async function createReelFeedback(req: Request, res: Response) {
  try {
    if (!req.user || (req.user.role !== "client" && req.user.role !== "team_member" && req.user.role !== "admin")) {
      return res.status(403).json({ message: "Unauthorized to create reel feedback" });
    }

    const validatedData = insertReelFeedbackSchema.parse({
      ...req.body,
      userId: req.user.id,
    });

    // Create the feedback
    const feedback = await storage.createReelFeedback(validatedData);

    return res.status(201).json(feedback);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid feedback data", 
        errors: error.errors 
      });
    }
    console.error("Error creating reel feedback:", error);
    return res.status(500).json({ message: "Failed to create reel feedback" });
  }
}

export async function createTreatmentFeedback(req: Request, res: Response) {
  try {
    if (!req.user || (req.user.role !== "client" && req.user.role !== "team_member" && req.user.role !== "admin")) {
      return res.status(403).json({ message: "Unauthorized to create treatment feedback" });
    }

    const validatedData = insertTreatmentFeedbackSchema.parse({
      ...req.body,
      userId: req.user.id,
    });

    // Create the feedback
    const feedback = await storage.createTreatmentFeedback(validatedData);

    return res.status(201).json(feedback);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid feedback data", 
        errors: error.errors 
      });
    }
    console.error("Error creating treatment feedback:", error);
    return res.status(500).json({ message: "Failed to create treatment feedback" });
  }
}

export async function getReelFeedbackByDirector(req: Request, res: Response) {
  try {
    const directorProfileId = parseInt(req.params.directorProfileId);
    if (isNaN(directorProfileId)) {
      return res.status(400).json({ message: "Invalid director profile ID" });
    }

    const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
    
    const feedback = await storage.getReelFeedbackByDirector(directorProfileId, projectId);
    return res.status(200).json(feedback);
  } catch (error) {
    console.error("Error getting reel feedback:", error);
    return res.status(500).json({ message: "Failed to get reel feedback" });
  }
}

export async function getTreatmentFeedbackByTreatment(req: Request, res: Response) {
  try {
    const treatmentId = parseInt(req.params.treatmentId);
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    const feedback = await storage.getTreatmentFeedbackByTreatment(treatmentId);
    return res.status(200).json(feedback);
  } catch (error) {
    console.error("Error getting treatment feedback:", error);
    return res.status(500).json({ message: "Failed to get treatment feedback" });
  }
}