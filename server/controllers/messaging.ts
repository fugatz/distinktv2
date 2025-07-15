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
    
    const updatedMessage = await storage.flagMessage(messageId, flagged);
    res.json(updatedMessage);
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

// Get potential message recipients
export const getMessageRecipients = async (req: Request, res: Response) => {
  try {
    // Get user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Get all users except the current user
    const allUsers = await storage.getAllUsers();
    
    // Filter out the current user and return limited data
    const recipients = allUsers
      .filter(user => user.id !== userId)
      .map(user => ({
        id: user.id, 
        name: user.name || user.email,
        role: user.role,
        profileImageUrl: user.profileImageUrl
      }));
    
    console.log(`Found ${recipients.length} potential message recipients for user ${userId}`);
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