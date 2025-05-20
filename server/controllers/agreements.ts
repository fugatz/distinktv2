import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'public', 'agreements');
    // Ensure the directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

export const upload = multer({ storage: storage });

// Export individual methods for compatibility with existing routes
export const getCurrentClientAgreement = async (req: Request, res: Response) => {
  try {
    // Path to the client agreement file
    const agreementPath = path.join(process.cwd(), 'public', 'agreements', 'client', 'agreement-v1.0.md');
    
    // Check if the file exists
    if (!fs.existsSync(agreementPath)) {
      return res.status(404).json({ 
        message: 'No current client agreement is available.' 
      });
    }
    
    // Read the file
    const content = fs.readFileSync(agreementPath, 'utf8');
    
    // Return the agreement content
    return res.status(200).json({ 
      content, 
      version: '1.0', 
      format: 'md' 
    });
  } catch (error) {
    console.error('Error fetching client agreement:', error);
    return res.status(500).json({ 
      message: 'Failed to fetch client agreement' 
    });
  }
};

// Download a specific version of the client agreement
export const downloadClientAgreement = async (req: Request, res: Response) => {
  try {
    const { version } = req.params;
    
    // Path to the client agreement file
    const agreementPath = path.join(process.cwd(), 'public', 'agreements', 'client', `agreement-v${version}.md`);
    
    // Check if the file exists
    if (!fs.existsSync(agreementPath)) {
      return res.status(404).json({ 
        message: `Client agreement version ${version} not found` 
      });
    }
    
    // Set the appropriate headers for downloading
    res.setHeader('Content-Disposition', `attachment; filename=client_agreement_v${version}.md`);
    res.setHeader('Content-Type', 'text/markdown');
    
    // Send the file
    return res.sendFile(agreementPath);
  } catch (error) {
    console.error('Error downloading client agreement:', error);
    return res.status(500).json({ 
      message: 'Failed to download client agreement' 
    });
  }
};

// Accept client agreement
export const acceptClientAgreement = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to accept the agreement' });
    }
    
    // In a real implementation, we would update the user's record to mark the agreement as accepted
    // For this temporary implementation, we just return success
    return res.status(200).json({ 
      success: true,
      message: 'Agreement accepted successfully',
      timestamp: new Date().toISOString(),
      userId: req.user.id,
      version: '1.0'
    });
  } catch (error) {
    console.error('Error accepting client agreement:', error);
    return res.status(500).json({ 
      message: 'Failed to accept client agreement' 
    });
  }
};

// Create a new client agreement (admin only)
export const createClientAgreement = async (req: Request, res: Response) => {
  try {
    const { version, content, format = 'md' } = req.body;
    
    if (!version || !content) {
      return res.status(400).json({ 
        message: 'Version and content are required' 
      });
    }
    
    // Path to save the new agreement
    const agreementDir = path.join(process.cwd(), 'public', 'agreements', 'client');
    
    // Ensure the directory exists
    if (!fs.existsSync(agreementDir)) {
      fs.mkdirSync(agreementDir, { recursive: true });
    }
    
    const filePath = path.join(agreementDir, `agreement-v${version}.${format}`);
    
    // Write the content to the file
    fs.writeFileSync(filePath, content);
    
    return res.status(201).json({ 
      message: 'Client agreement created successfully', 
      version, 
      format 
    });
  } catch (error) {
    console.error('Error creating client agreement:', error);
    return res.status(500).json({ 
      message: 'Failed to create client agreement' 
    });
  }
};