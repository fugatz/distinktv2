import { Request, Response } from 'express';
import { storage } from '../storage.js';

export async function processUploadedDocuments(req: Request, res: Response) {
  try {
    const { projectId, uploadedFiles } = req.body;
    
    console.log('🔍 PROCESS DOCS - Called with:', {
      projectId,
      uploadedFilesCount: uploadedFiles?.length || 0,
      uploadedFiles: uploadedFiles?.map((f: any) => ({
        name: f.fileName || f.originalname,
        path: f.filePath || f.path,
        size: f.fileSize || f.size
      })) || []
    });
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }
    
    if (!uploadedFiles || !Array.isArray(uploadedFiles) || uploadedFiles.length === 0) {
      console.log('🔍 PROCESS DOCS - No files to process, returning success');
      return res.json({ 
        success: true, 
        message: 'No documents to process',
        documentsProcessed: 0 
      });
    }
    
    const processedDocuments = [];
    
    for (const fileInfo of uploadedFiles) {
      try {
        console.log('🔍 PROCESS DOCS - Processing file:', fileInfo);
        
        // Check if document already exists in database
        const existingDoc = await storage.getProjectDocuments(projectId);
        const alreadyExists = existingDoc.some(doc => 
          doc.fileName === (fileInfo.fileName || fileInfo.originalname) ||
          doc.filePath === (fileInfo.filePath || fileInfo.path)
        );
        
        if (alreadyExists) {
          console.log('🔍 PROCESS DOCS - Document already exists, skipping:', fileInfo.fileName || fileInfo.originalname);
          continue;
        }
        
        // Create document record in database
        const documentData = {
          projectId: parseInt(projectId, 10),
          fileName: fileInfo.fileName || fileInfo.originalname || 'Unknown file',
          filePath: fileInfo.filePath || fileInfo.path || '',
          fileSize: fileInfo.fileSize || fileInfo.size || 0,
          fileType: fileInfo.fileType || fileInfo.mimetype || 'application/octet-stream',
          documentType: fileInfo.documentType || 'reference',
          description: fileInfo.description || `Uploaded via AI Brief Analysis`,
          uploadedBy: req.user?.id || 160,
          textContent: fileInfo.textContent || null,
        };
        
        console.log('🔍 PROCESS DOCS - Creating document record:', documentData);
        
        const createdDoc = await storage.createProjectDocument(documentData);
        processedDocuments.push(createdDoc);
        
        console.log('✅ PROCESS DOCS - Document saved to database:', createdDoc.id);
        
      } catch (error) {
        console.error('❌ PROCESS DOCS - Error processing file:', fileInfo, error);
        // Continue processing other files even if one fails
      }
    }
    
    console.log(`✅ PROCESS DOCS - Successfully processed ${processedDocuments.length} documents for project ${projectId}`);
    
    return res.json({
      success: true,
      message: `Successfully processed ${processedDocuments.length} documents`,
      documentsProcessed: processedDocuments.length,
      documents: processedDocuments
    });
    
  } catch (error) {
    console.error('❌ PROCESS DOCS - Controller error:', error);
    return res.status(500).json({
      error: 'Failed to process uploaded documents',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}