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
        // Require authentication for document uploads
        if (!req.user?.id) {
          throw new Error('Authentication required for document upload');
        }
        
        const documentData = {
          projectId: parseInt(projectId, 10),
          fileName: fileInfo.fileName || fileInfo.originalname || 'Unknown file',
          filePath: fileInfo.filePath || fileInfo.path || '',
          fileSize: fileInfo.fileSize || fileInfo.size || 0,
          fileType: fileInfo.fileType || fileInfo.mimetype || 'application/octet-stream',
          documentType: fileInfo.documentType || 'reference',
          description: fileInfo.description || `Uploaded via AI Brief Analysis`,
          uploadedBy: req.user.id,
          textContent: fileInfo.textContent || null,
        };
        
        console.log('🔍 PROCESS DOCS - Creating document record:', documentData);
        
        const createdDoc = await storage.createProjectDocument(documentData);
        processedDocuments.push(createdDoc);
        
        console.log('✅ PROCESS DOCS - Document saved to database:', createdDoc.id);
        
        // Generate thumbnails for PDF files - same logic as document upload route
        const isPDF = documentData.fileType === 'application/pdf' || 
                     (fileInfo.fileName || fileInfo.originalname || '').toLowerCase().endsWith('.pdf');
        
        if (isPDF) {
          console.log(`🎨 PROCESS DOCS - Starting thumbnail generation for PDF: ${fileInfo.fileName || fileInfo.originalname} (projectId: ${projectId})`);
          
          try {
            const { generateThumbnails } = await import('../services/brief/assetWorker');
            
            // Use the file path from the uploaded file info
            const pdfPath = fileInfo.filePath || fileInfo.path;
            
            if (pdfPath && !pdfPath.startsWith('http')) {
              // Local file path - can generate thumbnails directly
              const result = await generateThumbnails({ 
                filePath: pdfPath, 
                fileName: fileInfo.fileName || fileInfo.originalname || 'unknown.pdf', 
                outputDir: 'public/uploads' 
              });
              
              console.log(`🎨 PROCESS DOCS - Thumbnail generation completed:`, result);
              
              if (result.thumbnailImageUrl && result.posterImageUrl) {
                // Update project with thumbnail URLs
                await storage.updateProject(parseInt(projectId, 10), {
                  thumbnailImageUrl: result.thumbnailImageUrl,
                  posterImageUrl: result.posterImageUrl
                });
                console.log(`✅ PROCESS DOCS - Project ${projectId} updated with document thumbnails:`, { 
                  thumbnailImageUrl: result.thumbnailImageUrl, 
                  posterImageUrl: result.posterImageUrl
                });
              } else {
                console.error(`❌ PROCESS DOCS - Document thumbnail generation returned null URLs for project ${projectId}`);
              }
            } else {
              console.log(`🔍 PROCESS DOCS - Skipping thumbnail generation for HTTP/Object Storage path: ${pdfPath}`);
            }
          } catch (thumbnailError) {
            console.error(`❌ PROCESS DOCS - [THUMBNAIL ERROR] Failed to generate thumbnails for uploaded document in project ${projectId}:`, thumbnailError);
          }
        }
        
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