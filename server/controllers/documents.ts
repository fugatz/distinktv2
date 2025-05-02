import { Request, Response } from 'express';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '../storage';
import { DocumentType, insertProjectDocumentSchema } from '@shared/schema';

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(process.cwd(), 'uploads');
const projectDocumentsDir = path.join(uploadsDir, 'project-documents');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

if (!fs.existsSync(projectDocumentsDir)) {
  fs.mkdirSync(projectDocumentsDir);
}

// Configure storage for uploaded files
const fileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, projectDocumentsDir);
  },
  filename: (_req, file, cb) => {
    // Generate a unique filename to prevent collisions
    const uniqueFileName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueFileName);
  }
});

// Define file filter to only allow PDFs
const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'));
  }
};

// Setup multer upload configuration
const upload = multer({
  storage: fileStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024  // 10MB limit
  }
});

// Middleware to handle file upload with multer
export const uploadDocumentMiddleware = upload.single('document');

// Extract text from PDF for AI processing
// For now, we'll return a simple placeholder until pdf-parse is properly configured
async function extractTextFromPdf(filePath: string): Promise<string> {
  try {
    // We'll implement actual PDF parsing later after fixing pdf-parse dependencies
    return "Text content will be extracted in production environment";
  } catch (error) {
    console.error("Failed to extract text from PDF:", error);
    return "";
  }
}

// Controller for handling document upload
export const uploadProjectDocument = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No document file uploaded' });
    }

    const { projectId, documentType, description } = req.body;
    
    if (!projectId || !documentType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if document type is valid
    if (!Object.values(documentType).includes(documentType)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    // Extract text content from the PDF for AI processing
    const textContent = await extractTextFromPdf(req.file.path);

    // Create document record in database
    const document = await storage.createProjectDocument({
      projectId: parseInt(projectId),
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      fileType: req.file.mimetype,
      documentType: documentType as DocumentType,
      description: description || null,
      uploadedBy: req.user?.id || 0,
      textContent: textContent || null
    });

    res.status(201).json(document);
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
};

// Get all documents for a project
export const getProjectDocuments = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const documents = await storage.getProjectDocuments(parseInt(projectId));
    res.status(200).json(documents);
  } catch (error) {
    console.error('Error retrieving project documents:', error);
    res.status(500).json({ error: 'Failed to retrieve project documents' });
  }
};

// Get a single document by ID
export const getProjectDocument = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    const document = await storage.getProjectDocument(parseInt(id));
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.status(200).json(document);
  } catch (error) {
    console.error('Error retrieving document:', error);
    res.status(500).json({ error: 'Failed to retrieve document' });
  }
};

// Delete a document
export const deleteProjectDocument = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    const document = await storage.getProjectDocument(parseInt(id));
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete the file from disk
    try {
      fs.unlinkSync(document.filePath);
    } catch (error) {
      console.error('Error deleting file from disk:', error);
      // Continue with deletion from database even if file deletion fails
    }

    // Delete the document record from the database
    await storage.deleteProjectDocument(parseInt(id));
    
    res.status(200).json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
};