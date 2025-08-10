import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { generateThumbnails } from '../services/brief/assetWorker.js';
import path from 'path';
import fs from 'fs/promises';

/**
 * Process documents that were uploaded during brief extraction
 * but couldn't be saved because project didn't exist yet
 */
export async function processUploadedDocuments(req: Request, res: Response) {
  try {
    const { projectId, uploadedFiles } = req.body;
    
    if (!projectId || !uploadedFiles || !Array.isArray(uploadedFiles)) {
      return res.status(400).json({ 
        error: 'Missing required fields: projectId and uploadedFiles array' 
      });
    }
    
    console.log(`📦 Processing ${uploadedFiles.length} uploaded files for project ${projectId}`);
    
    const processedDocuments = [];
    let thumbnailGenerated = false;
    
    for (const fileInfo of uploadedFiles) {
      try {
        const { originalName, tempUrl, size, type, uniqueFileName } = fileInfo;
        
        console.log(`📄 Processing document: ${originalName}`);
        
        // Classify document type
        const classifyDocument = (filename: string) => {
          const lower = filename.toLowerCase();
          if (lower.includes('brief') || lower.includes('briefing')) return 'brief';
          if (lower.includes('creative') || lower.includes('deck') || lower.includes('presentation')) return 'creative_deck';
          if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('timeline')) return 'schedule';
          if (lower.includes('budget') || lower.includes('cost')) return 'budget';
          if (lower.includes('contract') || lower.includes('agreement')) return 'contract';
          return 'reference';
        };
        
        // Save document to database with the existing URL
        const savedDoc = await storage.createProjectDocument({
          projectId: projectId,
          fileName: originalName,
          filePath: tempUrl, // Use the already uploaded URL
          fileSize: size,
          fileType: type,
          documentType: classifyDocument(originalName),
          description: `Uploaded via AI Brief Analysis - ${classifyDocument(originalName)}`,
          uploadedBy: req.user?.id || 160, // Use authenticated user or default to site help
          textContent: null,
        });
        
        console.log(`💾 Saved document to database: ${originalName} -> ${tempUrl}`);
        processedDocuments.push(savedDoc);
        
        // Generate thumbnails for the first PDF file
        if (!thumbnailGenerated && type === 'application/pdf' && uniqueFileName) {
          console.log(`🎨 Generating thumbnails for PDF: ${uniqueFileName}`);
          
          // Check if local file exists for thumbnail generation
          const localPath = path.join('uploads', uniqueFileName);
          
          try {
            await fs.access(localPath);
            
            const { thumbnailImageUrl, posterImageUrl } = await generateThumbnails({ 
              filePath: localPath, 
              fileName: uniqueFileName, 
              outputDir: 'public/uploads' 
            });
            
            // Update project with thumbnail URLs
            await storage.updateProject(projectId, {
              thumbnailImageUrl,
              posterImageUrl
            });
            
            console.log(`📷 Thumbnails generated and saved for project ${projectId}`);
            thumbnailGenerated = true;
            
          } catch (err) {
            console.log(`⚠️ Local file not found for thumbnail generation: ${localPath}`);
            // File might only exist in Object Storage, which is fine
          }
        }
        
      } catch (docError) {
        console.error(`Error processing document ${fileInfo.originalName}:`, docError);
      }
    }
    
    res.json({
      success: true,
      processedCount: processedDocuments.length,
      documents: processedDocuments,
      thumbnailGenerated
    });
    
  } catch (error) {
    console.error('Error processing uploaded documents:', error);
    res.status(500).json({ 
      error: 'Failed to process uploaded documents',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}