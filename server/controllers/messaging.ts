import { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { insertMessageSchema } from "@shared/schema";

// User authentication check middleware - no longer needed, using from auth.ts

// Send a message
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const messageData = insertMessageSchema.parse(req.body);
    
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Check permissions - should be from the authenticated user
    if (userId !== messageData.fromUserId) {
      return res.status(403).json({ 
        message: "Cannot send messages on behalf of other users" 
      });
    }
    
    const message = await storage.createMessage(messageData);
    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(400).json({ message: "Invalid message data", error });
  }
};

// Get messages for current user
export const getMyMessages = async (req: Request, res: Response) => {
  try {
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const messages = await storage.getMessages(userId);
    res.json(messages);
  } catch (error) {
    console.error("Error getting messages:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get conversation between two users
export const getConversation = async (req: Request, res: Response) => {
  try {
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const otherUserId = parseInt(req.params.userId);
    const projectId = req.query.projectId ? parseInt(req.query.projectId as string) : undefined;
    
    const messages = await storage.getConversation(userId, otherUserId, projectId);
    res.json(messages);
  } catch (error) {
    console.error("Error getting conversation:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Mark message as read
export const markMessageAsRead = async (req: Request, res: Response) => {
  try {
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const messageId = parseInt(req.params.messageId);
    
    // Get the message first to verify the user has access to it
    const messages = await storage.getMessages(userId);
    const message = messages.find(m => m.id === messageId);
    
    if (!message) {
      return res.status(404).json({ message: "Message not found or you don't have access" });
    }
    
    // Only the recipient can mark a message as read
    if (message.toUserId !== userId) {
      return res.status(403).json({ message: "You can only mark messages sent to you as read" });
    }
    
    const updatedMessage = await storage.markMessageAsRead(messageId);
    res.json(updatedMessage);
  } catch (error) {
    console.error("Error marking message as read:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin-only endpoints
// Flag message (admin or recipient can flag)
export const flagMessage = async (req: Request, res: Response) => {
  try {
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const messageId = parseInt(req.params.messageId);
    const { flagged } = req.body;
    
    // Get the message first to verify the user has access to it
    const messages = await storage.getMessages(userId);
    const message = messages.find(m => m.id === messageId);
    
    if (!message) {
      return res.status(404).json({ message: "Message not found or you don't have access" });
    }
    
    // Get user role from storage
    const user = await storage.getUser(userId);
    
    // Only the recipient or an admin can flag a message
    if (message.toUserId !== userId && user?.role !== "admin") {
      return res.status(403).json({ message: "Permission denied" });
    }
    
    await storage.flagMessage(messageId);
    res.json({ success: true, flagged: true });
  } catch (error) {
    console.error("Error flagging message:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Moderate message (admin only)
export const moderateMessage = async (req: Request, res: Response) => {
  try {
    // Get user from session instead of req.user
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Get user role from storage
    const user = await storage.getUser(userId);
    
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const messageId = parseInt(req.params.messageId);
    const { moderated } = req.body;
    
    const updatedMessage = await storage.moderateMessage(messageId, moderated);
    res.json(updatedMessage);
  } catch (error) {
    console.error("Error moderating message:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Helper function to get project participants (client + assigned talent)
const getProjectParticipants = async (projectId: number): Promise<number[]> => {
  try {
    const participants: number[] = [];
    
    // Get the project to find the client
    const project = await storage.getProject(projectId);
    if (!project) return participants;
    
    // Get client profile and user ID
    const clientProfile = await storage.getClientProfile(project.clientId);
    if (clientProfile) {
      participants.push(clientProfile.userId);
    }
    
    // Get all talent matches for this project with 'selected' or 'contracted' status
    const directorMatches = await storage.getDirectorProjectMatches(projectId);
    const photographerMatches = await storage.getPhotographerProjectMatches(projectId);
    const editorMatches = await storage.getEditorProjectMatches(projectId);
    const creatorMatches = await storage.getCreatorProjectMatches(projectId);
    
    // Filter for assigned talent (selected or contracted status) and get their user IDs
    const assignedDirectors = directorMatches
      .filter(match => match.matchStatus === 'selected' || match.matchStatus === 'contracted')
      .map(match => match.directorId);
    
    const assignedPhotographers = photographerMatches
      .filter(match => match.matchStatus === 'selected' || match.matchStatus === 'contracted')
      .map(match => match.photographerId);
    
    const assignedEditors = editorMatches
      .filter(match => match.matchStatus === 'selected' || match.matchStatus === 'contracted')
      .map(match => match.editorId);
    
    const assignedCreators = creatorMatches
      .filter(match => match.matchStatus === 'selected' || match.matchStatus === 'contracted')
      .map(match => match.creatorId);
    
    // Get user IDs from talent profile IDs
    for (const directorId of assignedDirectors) {
      const directorProfile = await storage.getDirectorProfile(directorId);
      if (directorProfile) participants.push(directorProfile.userId);
    }
    
    for (const photographerId of assignedPhotographers) {
      const photographerProfile = await storage.getPhotographerProfile(photographerId);
      if (photographerProfile) participants.push(photographerProfile.userId);
    }
    
    for (const editorId of assignedEditors) {
      const editorProfile = await storage.getEditorProfile(editorId);
      if (editorProfile) participants.push(editorProfile.userId);
    }
    
    for (const creatorId of assignedCreators) {
      const creatorProfile = await storage.getCreatorProfile(creatorId);
      if (creatorProfile) participants.push(creatorProfile.userId);
    }
    
    // Remove duplicates
    return [...new Set(participants)];
  } catch (error) {
    console.error("Error getting project participants:", error);
    return [];
  }
};

// Get potential message recipients with project-based restrictions
export const getMessageRecipients = async (req: Request, res: Response) => {
  try {
    // Get user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Get current user details
    const currentUser = await storage.getUser(userId);
    if (!currentUser) {
      return res.status(401).json({ message: "User not found" });
    }
    
    let allowedUserIds: number[] = [];
    
    // Admins can message anyone
    if (currentUser.role === 'admin') {
      const allUsers = await storage.getAllUsers();
      allowedUserIds = allUsers.filter(user => user.id !== userId).map(user => user.id);
    } else {
      // Get user's project assignments based on role
      const userProjects: number[] = [];
      
      if (currentUser.role === 'client') {
        // Clients can message talent assigned to their projects
        const clientProfile = await storage.getClientProfileByUserId(userId);
        if (clientProfile) {
          const projects = await storage.getProjectsByClient(clientProfile.id);
          userProjects.push(...projects.map(p => p.id));
        }
      } else {
        // For talent roles, find projects where they are assigned (selected/contracted)
        // This is more efficient than checking all projects individually
        
        // Get talent profile based on role
        let talentProfileId = null;
        
        if (currentUser.role === 'director') {
          const profile = await storage.getDirectorProfileByUserId(userId);
          if (profile) talentProfileId = profile.id;
        } else if (currentUser.role === 'photographer') {
          const profile = await storage.getPhotographerProfileByUserId(userId);
          if (profile) talentProfileId = profile.id;
        } else if (currentUser.role === 'editor') {
          const profile = await storage.getEditorProfileByUserId(userId);
          if (profile) talentProfileId = profile.id;
        } else if (currentUser.role === 'creator') {
          const profile = await storage.getCreatorProfileByUserId(userId);
          if (profile) talentProfileId = profile.id;
        }
        
        // If we have a talent profile, find their assigned projects more efficiently
        if (talentProfileId) {
          // Check all projects - this could be optimized further with direct match table queries
          const allProjects = await storage.getProjects();
          
          for (const project of allProjects) {
            let isAssigned = false;
            
            // Check if this talent is assigned to this project
            if (currentUser.role === 'director') {
              const matches = await storage.getDirectorProjectMatches(project.id);
              isAssigned = matches.some(match => 
                match.directorId === talentProfileId && 
                (match.matchStatus === 'selected' || match.matchStatus === 'contracted')
              );
            } else if (currentUser.role === 'photographer') {
              const matches = await storage.getPhotographerProjectMatches(project.id);
              isAssigned = matches.some(match => 
                match.photographerId === talentProfileId && 
                (match.matchStatus === 'selected' || match.matchStatus === 'contracted')
              );
            } else if (currentUser.role === 'editor') {
              const matches = await storage.getEditorProjectMatches(project.id);
              isAssigned = matches.some(match => 
                match.editorId === talentProfileId && 
                (match.matchStatus === 'selected' || match.matchStatus === 'contracted')
              );
            } else if (currentUser.role === 'creator') {
              const matches = await storage.getCreatorProjectMatches(project.id);
              isAssigned = matches.some(match => 
                match.creatorId === talentProfileId && 
                (match.matchStatus === 'selected' || match.matchStatus === 'contracted')
              );
            }
            
            if (isAssigned) {
              userProjects.push(project.id);
            }
          }
        }
      }
      
      // Collect all allowed user IDs from user's projects
      const allowedUserIdsSet = new Set<number>();
      
      for (const projectId of userProjects) {
        const participants = await getProjectParticipants(projectId);
        participants.forEach(id => allowedUserIdsSet.add(id));
      }
      
      // Remove current user from allowed recipients
      allowedUserIdsSet.delete(userId);
      allowedUserIds = Array.from(allowedUserIdsSet);
    }
    
    // Get user details for allowed recipients
    const allUsers = await storage.getAllUsers();
    const recipients = allUsers
      .filter(user => allowedUserIds.includes(user.id))
      .map(user => ({
        id: user.id, 
        name: user.name || user.email,
        role: user.role,
        profileImageUrl: user.profileImageUrl
      }));
    
    console.log(`Found ${recipients.length} potential message recipients for user ${userId} (role: ${currentUser.role})`);
    return res.json(recipients);
  } catch (error) {
    console.error("Error fetching potential message recipients:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// Get all conversations (admin only)
export const getAllConversations = async (req: Request, res: Response) => {
  try {
    console.log("🔍 getAllConversations called - method:", req.method, "url:", req.url);
    console.log("🔍 Request headers:", req.headers);
    console.log("🔍 Session data:", req.session);
    console.log("🔍 User object:", req.user);
    
    // Get user from session instead of relying on req.user
    const userId = req.session.userId;
    console.log("🔍 Auth check - userId in session:", userId);
    
    if (!userId) {
      console.log("🔍 No userId in session");
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const user = await storage.getUser(userId);
    console.log("🔍 Auth check - user from storage:", user);
    
    if (!user || user.role !== "admin") {
      console.log("🔍 User is not admin");
      return res.status(403).json({ message: "Admin access required" });
    }
    
    console.log("🔍 Admin check passed, getting conversations");
    const conversations = await storage.getAllConversations();
    console.log("🔍 Raw conversations:", conversations);
    
    // Enhance data with user details
    const enhancedConversations = await Promise.all(
      conversations.map(async (convo) => {
        const [user1, user2] = await Promise.all([
          storage.getUser(convo.participants[0]),
          storage.getUser(convo.participants[1])
        ]);
        
        return {
          ...convo,
          user1: user1 ? { id: user1.id, name: user1.name, role: user1.role } : null,
          user2: user2 ? { id: user2.id, name: user2.name, role: user2.role } : null,
        };
      })
    );
    
    console.log("🔍 Enhanced conversations:", enhancedConversations);
    console.log("🔍 About to send JSON response");
    res.json(enhancedConversations);
  } catch (error) {
    console.error("🔍 Error getting conversations:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Send admin message
export const sendAdminMessage = async (req: Request, res: Response) => {
  try {
    console.log("🔍 sendAdminMessage called - request body:", req.body);
    
    // Get user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const user = await storage.getUser(userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    const { toUserId, content, projectId, messageType } = req.body;
    
    // Validate required fields
    if (!toUserId || !content) {
      return res.status(400).json({ message: "toUserId and content are required" });
    }
    
    // Create message data
    const messageData = {
      fromUserId: userId,
      toUserId: parseInt(toUserId),
      content: content.trim(),
      projectId: projectId ? parseInt(projectId) : null,
      messageType: messageType || "direct",
      read: false,
      flagged: false,
      moderated: false
    };
    
    console.log("🔍 Creating message with data:", messageData);
    
    const message = await storage.createMessage(messageData);
    console.log("🔍 Message created successfully:", message);
    
    res.status(201).json(message);
  } catch (error) {
    console.error("🔍 Error sending admin message:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};