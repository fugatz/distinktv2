import { Request, Response } from "express";
import { storage } from "../storage";
import { insertCompanySchema, insertCompanyMemberSchema } from "@shared/schema";
import { z } from "zod";

// Get all companies
export const getAllCompanies = async (req: Request, res: Response) => {
  try {
    const companies = await storage.getAllCompanies();
    res.status(200).json(companies);
  } catch (error) {
    console.error("Error fetching companies:", error);
    res.status(500).json({ message: "Error fetching companies" });
  }
};

// Get company by ID
export const getCompanyById = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ message: "Invalid company ID" });
    }

    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    res.status(200).json(company);
  } catch (error) {
    console.error("Error fetching company:", error);
    res.status(500).json({ message: "Error fetching company" });
  }
};

// Create a new company
export const createCompany = async (req: Request, res: Response) => {
  try {
    // Ensure user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const userId = req.user.id;

    // Validate request body
    const validatedData = insertCompanySchema.parse({
      ...req.body,
      createdBy: userId
    });

    const company = await storage.createCompany(validatedData);
    
    // Add the creating user as an admin member of the company
    await storage.createCompanyMember({
      userId,
      companyId: company.id,
      role: "admin",
      invitedBy: userId
    });

    res.status(201).json(company);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid company data", errors: error.errors });
    }
    console.error("Error creating company:", error);
    res.status(500).json({ message: "Error creating company" });
  }
};

// Update company
export const updateCompany = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ message: "Invalid company ID" });
    }

    // Check if the company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    // Ensure user is authenticated and has permission
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Check if user is a company admin (would need to implement this check)
    const userMemberships = await storage.getUserCompanyMemberships(req.user.id);
    const isMemberWithAdminRole = userMemberships.some(
      membership => membership.companyId === companyId && membership.role === "admin"
    );

    if (!isMemberWithAdminRole && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized to update this company" });
    }

    // Update the company
    const updatedCompany = await storage.updateCompany(companyId, {
      ...req.body,
      updatedAt: new Date()
    });

    res.status(200).json(updatedCompany);
  } catch (error) {
    console.error("Error updating company:", error);
    res.status(500).json({ message: "Error updating company" });
  }
};

// Get company members
export const getCompanyMembers = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ message: "Invalid company ID" });
    }

    // Check if the company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    const members = await storage.getCompanyMembers(companyId);
    res.status(200).json(members);
  } catch (error) {
    console.error("Error fetching company members:", error);
    res.status(500).json({ message: "Error fetching company members" });
  }
};

// Add member to company
export const addCompanyMember = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return res.status(400).json({ message: "Invalid company ID" });
    }

    // Check if the company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    // Ensure user is authenticated and has permission
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Check if user is a company admin
    const userMemberships = await storage.getUserCompanyMemberships(req.user.id);
    const isMemberWithAdminRole = userMemberships.some(
      membership => membership.companyId === companyId && membership.role === "admin"
    );

    if (!isMemberWithAdminRole && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized to add members to this company" });
    }

    // Validate request body
    const validatedData = insertCompanyMemberSchema.parse({
      ...req.body,
      companyId,
      invitedBy: req.user.id
    });

    // Check if user exists
    const user = await storage.getUser(validatedData.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Add the member
    const member = await storage.createCompanyMember(validatedData);
    res.status(201).json(member);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid member data", errors: error.errors });
    }
    console.error("Error adding company member:", error);
    res.status(500).json({ message: "Error adding company member" });
  }
};

// Remove member from company
export const removeCompanyMember = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    
    if (isNaN(companyId) || isNaN(memberId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    // Check if the company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    // Ensure user is authenticated and has permission
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Check if user is a company admin
    const userMemberships = await storage.getUserCompanyMemberships(req.user.id);
    const isMemberWithAdminRole = userMemberships.some(
      membership => membership.companyId === companyId && membership.role === "admin"
    );

    if (!isMemberWithAdminRole && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized to remove members from this company" });
    }

    // Get the membership to check if it exists
    const member = await storage.getCompanyMember(memberId);
    if (!member) {
      return res.status(404).json({ message: "Company member not found" });
    }

    // Make sure the member belongs to the specified company
    if (member.companyId !== companyId) {
      return res.status(400).json({ message: "Member does not belong to this company" });
    }

    // Remove the member
    await storage.removeCompanyMember(memberId);
    res.status(200).json({ message: "Member removed successfully" });
  } catch (error) {
    console.error("Error removing company member:", error);
    res.status(500).json({ message: "Error removing company member" });
  }
};

// Get companies for the current user
export const getUserCompanies = async (req: Request, res: Response) => {
  try {
    // Ensure user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const userId = req.user.id;
    const companies = await storage.getUserCompanies(userId);
    res.status(200).json(companies);
  } catch (error) {
    console.error("Error fetching user companies:", error);
    res.status(500).json({ message: "Error fetching user companies" });
  }
};

// Update company member role
export const updateCompanyMemberRole = async (req: Request, res: Response) => {
  try {
    const companyId = parseInt(req.params.id);
    const memberId = parseInt(req.params.memberId);
    
    if (isNaN(companyId) || isNaN(memberId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    // Check if the company exists
    const company = await storage.getCompany(companyId);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    // Ensure user is authenticated and has permission
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Check if user is a company admin
    const userMemberships = await storage.getUserCompanyMemberships(req.user.id);
    const isMemberWithAdminRole = userMemberships.some(
      membership => membership.companyId === companyId && membership.role === "admin"
    );

    if (!isMemberWithAdminRole && req.user.role !== "admin") {
      return res.status(403).json({ message: "Unauthorized to update member roles" });
    }

    // Get the membership to check if it exists
    const member = await storage.getCompanyMember(memberId);
    if (!member) {
      return res.status(404).json({ message: "Company member not found" });
    }

    // Make sure the member belongs to the specified company
    if (member.companyId !== companyId) {
      return res.status(400).json({ message: "Member does not belong to this company" });
    }

    // Update the role
    const { role } = req.body;
    if (!role || (role !== "admin" && role !== "member")) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const updatedMember = await storage.updateCompanyMember(memberId, { role });
    res.status(200).json(updatedMember);
  } catch (error) {
    console.error("Error updating company member role:", error);
    res.status(500).json({ message: "Error updating company member role" });
  }
};