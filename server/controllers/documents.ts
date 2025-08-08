import { Request, Response, NextFunction } from 'express';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '../storage';
import { DocumentType, documentTypes, insertProjectDocumentSchema } from '@shared/schema';
import { generateThumbnails } from '../services/brief/assetWorker';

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

// Define file filter to allow PDFs, Word docs, PPT, and text files
const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const allowedMimeTypes = [
    'application/pdf',                     // PDF
    'application/msword',                  // DOC
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
    'application/vnd.ms-powerpoint',       // PPT
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', // PPTX
    'text/plain',                          // TXT
    'image/jpeg',                          // JPEG, JPG
    'image/png',                           // PNG
    'application/zip'                      // ZIP
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, Word, PowerPoint, text, image, and ZIP files are allowed'));
  }
};

// Setup multer upload configuration
const upload = multer({
  storage: fileStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024  // 50MB limit to match frontend
  }
});

// Middleware to handle file upload with multer and better error handling
export const uploadDocumentMiddleware = (req: Request, res: Response, next: NextFunction) => {
  upload.single('document')(req, res, (err: any) => {
    if (err) {
      console.error('Multer upload error:', err);
      
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ 
          error: 'File too large. Maximum size is 50MB.' 
        });
      }
      
      if (err.message.includes('Only PDF, Word, PowerPoint')) {
        return res.status(400).json({ 
          error: 'Invalid file type. Only PDF, Word, PowerPoint, text, image, and ZIP files are allowed.' 
        });
      }
      
      return res.status(400).json({ 
        error: err.message || 'File upload failed' 
      });
    }
    
    next();
  });
};

// Extract text from document for AI processing based on file type
async function extractTextFromDocument(filePath: string, mimeType: string): Promise<string> {
  try {
    // In a production environment, we would use different libraries for each file type:
    // - pdf-parse for PDFs
    // - mammoth for DOCX
    // - textract for various document types
    // - simple fs.readFile for TXT files
    
    // For now, return a placeholder message with the document type
    const fileTypeMap: Record<string, string> = {
      'application/pdf': 'PDF',
      'application/msword': 'DOC',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
      'application/vnd.ms-powerpoint': 'PPT',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
      'text/plain': 'TXT',
      'image/jpeg': 'JPEG/JPG',
      'image/png': 'PNG',
      'application/zip': 'ZIP'
    };

    const fileType = fileTypeMap[mimeType] || 'Unknown';
    
    if (mimeType === 'text/plain') {
      // For text files, we can directly read the content
      try {
        return fs.readFileSync(filePath, 'utf8');
      } catch (err) {
        console.error('Error reading text file:', err);
        return `Text extraction will be implemented for ${fileType} files in production`;
      }
    }
    
    return `Text extraction will be implemented for ${fileType} files in production`;
  } catch (error) {
    console.error("Failed to extract text from document:", error);
    return "";
  }
}

// Controller for handling document upload
export const uploadProjectDocument = async (req: Request, res: Response) => {
  try {
    // Validate that multer processed the file completely
    if (!req.file) {
      return res.status(400).json({ error: 'No document file uploaded' });
    }

    // Validate file data integrity after multer processing
    if (!req.file.size || req.file.size === 0) {
      console.error('Upload failed: file size missing or zero', {
        file: req.file,
        originalname: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      });
      return res.status(400).json({ error: 'Upload did not complete properly. File size is missing.' });
    }

    if (!req.file.mimetype || req.file.mimetype === 'application/json') {
      console.error('Upload failed: invalid mimetype', {
        file: req.file,
        mimetype: req.file.mimetype
      });
      return res.status(400).json({ error: 'Upload did not complete properly. Invalid file type detected.' });
    }

    console.log('📤 Upload completed successfully:', {
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      filePath: req.file.path
    });

    const { projectId, documentType, description } = req.body;
    
    console.log('📋 Upload request body:', {
      projectId,
      documentType,
      description,
      allBodyKeys: Object.keys(req.body),
      bodyValues: req.body
    });
    
    if (!projectId || !documentType) {
      console.error('Missing required fields:', { projectId, documentType });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Import document types from the schema
    const { documentTypes } = await import('@shared/schema');
    
    // Check if document type is valid
    if (!documentTypes.includes(documentType as any)) {
      return res.status(400).json({ 
        error: 'Invalid document type', 
        validTypes: documentTypes 
      });
    }

    // Extract text content from the document for AI processing
    const textContent = await extractTextFromDocument(req.file.path, req.file.mimetype);

    // Create document record in database with validated file data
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

    console.log('📁 Document created successfully:', {
      id: document.id,
      fileName: document.fileName,
      fileSize: document.fileSize,
      fileType: document.fileType,
      requestFileSize: req.file.size,
      requestMimeType: req.file.mimetype
    });

    // Generate thumbnails for PDF documents and update project thumbnail
    if (req.file.mimetype === 'application/pdf' && documentType === 'creative_deck') {
      try {
        console.log('🎨 Generating thumbnails for uploaded creative deck:', req.file.originalname);
        
        const thumbnailResult = await generateThumbnails({
          filePath: req.file.path,
          fileName: req.file.originalname,
          outputDir: path.resolve(process.cwd(), 'public/uploads')
        });

        console.log('✅ Thumbnails generated:', thumbnailResult.thumbnailImageUrl);

        // Update the project with the generated thumbnail
        await storage.updateProject(parseInt(projectId), {
          thumbnailImageUrl: thumbnailResult.thumbnailImageUrl
        });

        console.log('✅ Project thumbnail updated for project:', projectId);
      } catch (error) {
        console.warn('⚠️ Thumbnail generation failed, continuing without:', error instanceof Error ? error.message : 'Unknown error');
        // Don't fail the whole upload if thumbnail generation fails
      }
    }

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

// Get a single document by ID and serve the file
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

    // Check if file exists on disk
    if (!fs.existsSync(document.filePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    // Set appropriate headers for file download
    res.setHeader('Content-Type', document.fileType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
    res.setHeader('Content-Length', document.fileSize?.toString() || '0');

    // Stream the file
    const fileStream = fs.createReadStream(document.filePath);
    fileStream.pipe(res);

    fileStream.on('error', (error) => {
      console.error('Error streaming file:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream file' });
      }
    });

  } catch (error) {
    console.error('Error retrieving document:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to retrieve document' });
    }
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

// AI Document Processing Endpoints

// Process document with AI extraction
export const processDocument = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    const document = await storage.getProjectDocument(parseInt(id));
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check if document already has extraction data
    if (document.aiExtractedData && document.processingStatus === 'completed') {
      return res.status(200).json({
        message: 'Document already processed',
        extractedData: document.aiExtractedData,
        status: document.processingStatus
      });
    }

    // Update processing status to processing
    await storage.updateProjectDocument(parseInt(id), {
      processingStatus: 'processing',
      processingStartedAt: new Date()
    });

    // Import the DocumentProcessor
    const { DocumentProcessor } = await import('../services/documentProcessor');

    // Process the document
    const result = await DocumentProcessor.processDocument(document.filePath, document.fileType);

    // Update document with extracted data
    await storage.updateProjectDocument(parseInt(id), {
      aiExtractedData: result.extractedData,
      extractionConfidence: result.extractedData.metadata.extractionQuality,
      processingStatus: 'completed',
      processingCompletedAt: new Date(),
      extractedImages: result.extractedImages || []
    });

    // Store analytics
    await storage.createAiExtractionAnalytics({
      projectId: document.projectId,
      extractionTimeMs: result.processingTimeMs,
      fieldsExtracted: Object.keys(result.extractedData.fields).length,
      confidenceScores: Object.fromEntries(
        Object.entries(result.extractedData.fields).map(([key, field]) => [key, field.confidenceScore])
      )
    });

    res.status(200).json({
      message: 'Document processed successfully',
      extractedData: result.extractedData,
      processingTime: result.processingTimeMs,
      status: 'completed'
    });

  } catch (error) {
    console.error('Error processing document:', error);
    
    // Update status to failed
    const { id } = req.params;
    if (id) {
      await storage.updateProjectDocument(parseInt(id), {
        processingStatus: 'failed',
        processingCompletedAt: new Date()
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to process document',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Get extraction results for a document
export const getExtractionResults = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    const document = await storage.getProjectDocument(parseInt(id));
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.status(200).json({
      documentId: document.id,
      processingStatus: document.processingStatus,
      extractedData: document.aiExtractedData,
      extractionConfidence: document.extractionConfidence,
      benchmarkData: document.benchmarkData,
      extractedImages: document.extractedImages,
      processingStartedAt: document.processingStartedAt,
      processingCompletedAt: document.processingCompletedAt
    });

  } catch (error) {
    console.error('Error getting extraction results:', error);
    res.status(500).json({ error: 'Failed to get extraction results' });
  }
};

// Submit feedback on extraction results
export const submitExtractionFeedback = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { acceptedFields, modifiedFields } = req.body;
    
    if (!id) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    const document = await storage.getProjectDocument(parseInt(id));
    
    if (!document || !document.aiExtractedData) {
      return res.status(404).json({ error: 'Document or extraction data not found' });
    }

    // Update the extracted data with user feedback
    const updatedExtractedData = {
      ...document.aiExtractedData,
      userFeedback: {
        acceptedFields: acceptedFields || [],
        modifiedFields: modifiedFields || []
      }
    };

    await storage.updateProjectDocument(parseInt(id), {
      aiExtractedData: updatedExtractedData
    });

    // Store feedback analytics
    await storage.createAiExtractionAnalytics({
      projectId: document.projectId,
      extractionTimeMs: 0, // No processing time for feedback
      fieldsExtracted: Object.keys(document.aiExtractedData.fields).length,
      userModifications: modifiedFields || []
    });

    res.status(200).json({
      message: 'Feedback submitted successfully',
      updatedData: updatedExtractedData
    });

  } catch (error) {
    console.error('Error submitting extraction feedback:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
};