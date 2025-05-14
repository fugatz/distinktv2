import { Request, Response } from "express";
import { promises as fs } from "fs";
import path from "path";
import multer from "multer";
import { storage } from "../storage";

// Configure multer
const agreementStorage = multer.memoryStorage();
export const agreementUpload = multer({ 
  storage: agreementStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

/**
 * Upload an agreement file
 */
export async function uploadAgreementFile(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    
    const { type, version } = req.body;
    
    if (!type || !version) {
      return res.status(400).json({ error: "Agreement type and version are required" });
    }
    
    if (type !== 'director' && type !== 'client') {
      return res.status(400).json({ error: "Invalid agreement type" });
    }
    
    // Ensure the public/agreements directory exists
    const agreementsDir = path.join(process.cwd(), 'public', 'agreements');
    try {
      await fs.mkdir(agreementsDir, { recursive: true });
    } catch (err) {
      console.error("Error creating agreements directory:", err);
      return res.status(500).json({ error: "Failed to create agreements directory" });
    }
    
    // Determine file extension based on content type
    let fileExtension = '.txt';
    if (req.file.mimetype === 'application/pdf') {
      fileExtension = '.pdf';
    } else if (req.file.mimetype === 'text/html') {
      fileExtension = '.html';
    }
    
    // Create filename
    const filename = `agreement-${type}-v${version}${fileExtension}`;
    const filePath = path.join(agreementsDir, filename);
    
    // Write the file
    await fs.writeFile(filePath, req.file.buffer);
    
    // Update the system setting with the new version if it's the current version
    if (type === 'director') {
      await storage.setSystemSetting('directorAgreementVersion', version);
    } else if (type === 'client') {
      await storage.setSystemSetting('clientAgreementVersion', version);
    }
    
    return res.status(200).json({ 
      message: "Agreement file uploaded successfully",
      filename,
      path: `/agreements/${filename}`,
      version,
      type
    });
  } catch (error) {
    console.error("Error uploading agreement file:", error);
    return res.status(500).json({ error: "Failed to upload agreement file" });
  }
}

/**
 * Get a list of available agreement versions
 */
export async function getAgreementVersions(req: Request, res: Response) {
  try {
    const { type } = req.params;
    
    if (!type || (type !== 'director' && type !== 'client')) {
      return res.status(400).json({ error: "Invalid agreement type" });
    }
    
    const agreementsDir = path.join(process.cwd(), 'public', 'agreements');
    
    try {
      // Read the directory
      const files = await fs.readdir(agreementsDir);
      
      // Filter for the requested agreement type
      const agreementFiles = files.filter(file => 
        file.startsWith(`agreement-${type}`) && 
        (file.endsWith('.txt') || file.endsWith('.html') || file.endsWith('.pdf'))
      );
      
      // Extract versions from filenames
      const versions = agreementFiles.map(file => {
        const match = file.match(/v([0-9.]+)/);
        if (match && match[1]) {
          const extension = path.extname(file);
          return {
            version: match[1],
            filename: file,
            path: `/agreements/${file}`,
            format: extension.replace('.', '')
          };
        }
        return null;
      }).filter(Boolean);
      
      // Sort versions by semver
      versions.sort((a, b) => {
        if (!a || !b) return 0;
        
        const partsA = a.version.split('.').map(Number);
        const partsB = b.version.split('.').map(Number);
        
        for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
          const partA = partsA[i] || 0;
          const partB = partsB[i] || 0;
          if (partA !== partB) {
            return partB - partA; // Descending order (newest first)
          }
        }
        return 0;
      });
      
      // Get the current active version from system settings
      const currentVersion = await storage.getSystemSettingByKey(
        type === 'director' ? 'directorAgreementVersion' : 'clientAgreementVersion'
      );
      
      const firstVersion = versions.length > 0 && versions[0] ? versions[0].version : null;
      
      return res.status(200).json({
        versions,
        currentVersion: currentVersion || firstVersion
      });
    } catch (err) {
      // Directory doesn't exist or can't be read
      return res.status(200).json({
        versions: [],
        currentVersion: null
      });
    }
  } catch (error) {
    console.error("Error getting agreement versions:", error);
    return res.status(500).json({ error: "Failed to get agreement versions" });
  }
}

/**
 * Get a specific agreement version
 */
export async function getAgreementFile(req: Request, res: Response) {
  try {
    const { type, version } = req.params;
    
    if (!type || (type !== 'director' && type !== 'client')) {
      return res.status(400).json({ error: "Invalid agreement type" });
    }
    
    if (!version) {
      return res.status(400).json({ error: "Agreement version is required" });
    }
    
    const agreementsDir = path.join(process.cwd(), 'public', 'agreements');
    
    // Try to find the file with any extension
    const extensions = ['.txt', '.html', '.pdf'];
    let filePath = null;
    let fileExtension = null;
    
    for (const ext of extensions) {
      const testPath = path.join(agreementsDir, `agreement-${type}-v${version}${ext}`);
      try {
        await fs.access(testPath);
        filePath = testPath;
        fileExtension = ext;
        break;
      } catch (err) {
        // File doesn't exist with this extension, try the next one
        continue;
      }
    }
    
    if (!filePath) {
      return res.status(404).json({ error: "Agreement file not found" });
    }
    
    // Read the file content
    const content = await fs.readFile(filePath, 'utf8');
    
    return res.status(200).json({
      version,
      type,
      content,
      format: fileExtension?.replace('.', '') || 'txt',
      path: `/agreements/agreement-${type}-v${version}${fileExtension}`
    });
  } catch (error) {
    console.error("Error getting agreement file:", error);
    return res.status(500).json({ error: "Failed to get agreement file" });
  }
}