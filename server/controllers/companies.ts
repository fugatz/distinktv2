import { Request, Response } from "express";
import { storage } from "../storage";
import { insertCompanySchema, insertCompanyMemberSchema } from "@shared/schema";
import { ZodError } from "zod";

// Get all companies
export async function getAllCompanies(req: Request, res: Response) {
  try {
    const companies = await storage.getAllCompanies();
    res.status(200).json(companies);
  } catch (error) {
    console.error("Error getting all companies:", error);
    res.status(500).json({ error: "Failed to get companies" });
  }
}

// Get company by ID
export async function getCompanyById(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ error: "Invalid company ID" });
    }

    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }

    res.status(200).json(company);
  } catch (error) {
    console.error("Error getting company by ID:", error);
    res.status(500).json({ error: "Failed to get company" });
  }
}

// Create a new company
export async function createCompany(req: Request, res: Response) {
  try {
    const userData = req.body;
    
    // Validate company data
    const validatedData = insertCompanySchema.parse(userData);
    
    // Check if a company with the same name already exists
    const existingCompany = await storage.getCompanyByName(validatedData.name);
    if (existingCompany) {
      return res.status(409).json({ error: "A company with this name already exists" });
    }
    
    // Create the company
    const company = await storage.createCompany(validatedData);
    
    // Add the current user as an owner
    if (req.user && req.user.id) {
      await storage.createCompanyMember({
        companyId: company.id,
        userId: req.user.id,
        role: 'owner',
        invitedBy: req.user.id,
        invitedAt: new Date()
      });
    }
    
    res.status(201).json(company);
  } catch (error) {
    console.error("Error creating company:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({ error: "Invalid company data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to create company" });
  }
}

// Update a company
export async function updateCompany(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ error: "Invalid company ID" });
    }
    
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }
    
    // Check if user is a member of the company
    if (req.user && req.user.id) {
      const memberships = await storage.getUserCompanyMemberships(req.user.id);
      const isMember = memberships.some(m => m.companyId === companyId);
      
      if (!isMember && req.user.role !== 'admin') {
        return res.status(403).json({ error: "You don't have permission to update this company" });
      }
    }
    
    // Update the company
    const updatedCompany = await storage.updateCompany(companyId, req.body);
    res.status(200).json(updatedCompany);
  } catch (error) {
    console.error("Error updating company:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({ error: "Invalid company data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to update company" });
  }
}

// Get company members
export async function getCompanyMembers(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ error: "Invalid company ID" });
    }
    
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }
    
    // Check if user is a member of the company
    if (req.user && req.user.id) {
      const memberships = await storage.getUserCompanyMemberships(req.user.id);
      const isMember = memberships.some(m => m.companyId === companyId);
      
      if (!isMember && req.user.role !== 'admin') {
        return res.status(403).json({ error: "You don't have permission to view company members" });
      }
    }
    
    const members = await storage.getCompanyMembers(companyId);
    res.status(200).json(members);
  } catch (error) {
    console.error("Error getting company members:", error);
    res.status(500).json({ error: "Failed to get company members" });
  }
}

// Add company member
export async function addCompanyMember(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ error: "Invalid company ID" });
    }
    
    // Check if company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }
    
    // Check if current user is a member of the company
    if (req.user && req.user.id) {
      const memberships = await storage.getUserCompanyMemberships(req.user.id);
      const isMember = memberships.some(m => m.companyId === companyId && (m.role === 'owner' || m.role === 'admin'));
      
      if (!isMember && req.user.role !== 'admin') {
        return res.status(403).json({ error: "You don't have permission to add members to this company" });
      }
    }
    
    // Validate data
    const memberData = {
      ...req.body,
      companyId,
      invitedBy: req.user?.id,
      invitedAt: new Date()
    };
    
    const validatedData = insertCompanyMemberSchema.parse(memberData);
    
    // Create company member
    const member = await storage.createCompanyMember(validatedData);
    res.status(201).json(member);
  } catch (error) {
    console.error("Error adding company member:", error);
    if (error instanceof ZodError) {
      return res.status(400).json({ error: "Invalid member data", details: error.errors });
    }
    res.status(500).json({ error: "Failed to add company member" });
  }
}

// Remove company member
export async function removeCompanyMember(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    
    if (isNaN(companyId) || isNaN(memberId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }
    
    // Check if company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }
    
    // Get the member to be removed
    const member = await storage.getCompanyMember(memberId);
    if (!member || member.companyId !== companyId) {
      return res.status(404).json({ error: "Member not found in this company" });
    }
    
    // Check if current user is a member of the company
    if (req.user && req.user.id) {
      const memberships = await storage.getUserCompanyMemberships(req.user.id);
      const currentUserRole = memberships.find(m => m.companyId === companyId)?.role;
      
      // Only allow admins, owners, or the member themselves to remove
      const isSelf = member.userId === req.user.id;
      const hasPermission = currentUserRole === 'owner' || currentUserRole === 'admin';
      
      if (!isSelf && !hasPermission && req.user.role !== 'admin') {
        return res.status(403).json({ error: "You don't have permission to remove this member" });
      }
      
      // Don't allow removing the last owner
      if (member.role === 'owner') {
        const owners = await storage.getCompanyMembers(companyId);
        const ownerCount = owners.filter(m => m.role === 'owner').length;
        
        if (ownerCount <= 1) {
          return res.status(400).json({ error: "Cannot remove the last owner of a company" });
        }
      }
    }
    
    // Remove the member
    await storage.removeCompanyMember(memberId);
    res.status(200).json({ success: true, message: "Company member removed successfully" });
  } catch (error) {
    console.error("Error removing company member:", error);
    res.status(500).json({ error: "Failed to remove company member" });
  }
}

// Update company member role
export async function updateCompanyMemberRole(req: Request, res: Response) {
  try {
    const companyId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    
    if (isNaN(companyId) || isNaN(memberId)) {
      return res.status(400).json({ error: "Invalid ID" });
    }
    
    // Check if company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ error: "Company not found" });
    }
    
    // Get the member to be updated
    const member = await storage.getCompanyMember(memberId);
    if (!member || member.companyId !== companyId) {
      return res.status(404).json({ error: "Member not found in this company" });
    }
    
    // Check if current user is a member of the company
    if (req.user && req.user.id) {
      const memberships = await storage.getUserCompanyMemberships(req.user.id);
      const currentUserRole = memberships.find(m => m.companyId === companyId)?.role;
      
      // Only allow owners to update roles
      if (currentUserRole !== 'owner' && req.user.role !== 'admin') {
        return res.status(403).json({ error: "You don't have permission to update member roles" });
      }
      
      // Don't allow removing the last owner
      if (member.role === 'owner' && req.body.role !== 'owner') {
        const owners = await storage.getCompanyMembers(companyId);
        const ownerCount = owners.filter(m => m.role === 'owner').length;
        
        if (ownerCount <= 1) {
          return res.status(400).json({ error: "Cannot change role of the last owner" });
        }
      }
    }
    
    // Update the member's role
    const updatedMember = await storage.updateCompanyMember(memberId, {
      role: req.body.role
    });
    
    res.status(200).json(updatedMember);
  } catch (error) {
    console.error("Error updating company member role:", error);
    res.status(500).json({ error: "Failed to update company member role" });
  }
}

// Get companies the current user is a member of
export async function getUserCompanies(req: Request, res: Response) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    const companies = await storage.getUserCompanies(req.user.id);
    res.status(200).json(companies);
  } catch (error) {
    console.error("Error getting user companies:", error);
    res.status(500).json({ error: "Failed to get user companies" });
  }
}

export default {
  getAllCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  getCompanyMembers,
  addCompanyMember,
  removeCompanyMember,
  updateCompanyMemberRole,
  getUserCompanies
};