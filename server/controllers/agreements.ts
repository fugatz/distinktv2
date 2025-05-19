import { Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { storage } from '../storage';
import { systemSettings } from '../../shared/schema';
import { db } from '../db';
import { eq } from 'drizzle-orm';

// Get the current client agreement
export async function getCurrentClientAgreement(req: Request, res: Response) {
  try {
    // Get current client agreement version from settings
    const [versionSetting] = await db.select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'agreements.clientAgreementVersion'));
    
    if (!versionSetting || !versionSetting.value) {
      return res.status(404).json({ message: 'No current client agreement version set' });
    }
    
    // Parse the version from settings
    let version = '';
    try {
      version = JSON.parse(String(versionSetting.value));
    } catch (e) {
      version = String(versionSetting.value).replace(/"/g, '');
    }
    
    if (!version) {
      return res.status(404).json({ message: 'Invalid client agreement version' });
    }
    
    // Check for the agreement file
    const agreementPath = path.join(process.cwd(), `public/agreements/client/agreement-v${version}.txt`);
    const legacyPath = path.join(process.cwd(), `public/agreements/agreement-v${version}.txt`);
    
    let agreementContent = '';
    let format = 'txt';
    
    // Try to read from the client-specific path first
    if (fs.existsSync(agreementPath)) {
      agreementContent = fs.readFileSync(agreementPath, 'utf8');
    } 
    // Try legacy path next
    else if (fs.existsSync(legacyPath)) {
      agreementContent = fs.readFileSync(legacyPath, 'utf8');
    }
    // Check for other formats in client folder
    else {
      const formats = ['html', 'md', 'pdf'];
      let found = false;
      
      for (const fmt of formats) {
        const fmtPath = path.join(process.cwd(), `public/agreements/client/agreement-v${version}.${fmt}`);
        if (fs.existsSync(fmtPath)) {
          if (fmt === 'pdf') {
            // For PDF, we don't read the content, just indicate it's a PDF
            agreementContent = 'PDF document - use download endpoint';
            format = fmt;
          } else {
            agreementContent = fs.readFileSync(fmtPath, 'utf8');
            format = fmt;
          }
          found = true;
          break;
        }
      }
      
      if (!found) {
        // For demo purposes, provide a default agreement if none is found
        agreementContent = `# CLIENT AGREEMENT v${version}

This Client Agreement (the "Agreement") is entered into between Distinkt.co, a talent agency with its principal place of business in Los Angeles, California ("Agency"), and the undersigned Client ("Client").

## 1. SERVICES

The Agency agrees to provide commercial director matching and related services to the Client in accordance with the terms of this Agreement.

## 2. TERM

This Agreement shall commence on the date of acceptance and shall continue until terminated by either party upon written notice.

## 3. FEES

Client agrees to pay Agency the fees as described in the attached fee schedule or as agreed upon in writing for each project.

## 4. CONFIDENTIALITY

Both parties agree to maintain the confidentiality of all proprietary information shared during the course of this Agreement.

## 5. INTELLECTUAL PROPERTY

All intellectual property rights remain with their respective owners. Any creative work produced through the platform is subject to separate agreements between Client and the selected Director.

## 6. LIMITATION OF LIABILITY

Agency's liability shall be limited to the fees paid by Client for the specific project in question.

## 7. GOVERNING LAW

This Agreement shall be governed by the laws of the State of California.

## 8. ACCEPTANCE

By clicking "Accept Agreement," Client acknowledges they have read, understood, and agree to be bound by the terms of this Agreement.`;
        
        format = 'md';
      }
    }
    
    // Return the agreement content and metadata
    return res.status(200).json({
      content: agreementContent,
      version,
      format
    });
  } catch (error) {
    console.error('Error getting client agreement:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Download the client agreement
export async function downloadClientAgreement(req: Request, res: Response) {
  try {
    const { version } = req.params;
    
    if (!version) {
      return res.status(400).json({ message: 'Agreement version is required' });
    }
    
    // Check for the agreement file
    const agreementPath = path.join(process.cwd(), `public/agreements/client/agreement-v${version}.txt`);
    const legacyPath = path.join(process.cwd(), `public/agreements/agreement-v${version}.txt`);
    
    // Try to determine the file format
    let filePath = '';
    let format = 'txt';
    
    // Try client-specific path first
    if (fs.existsSync(agreementPath)) {
      filePath = agreementPath;
    } 
    // Try legacy path next
    else if (fs.existsSync(legacyPath)) {
      filePath = legacyPath;
    }
    // Check for other formats
    else {
      const formats = ['html', 'md', 'pdf'];
      let found = false;
      
      for (const fmt of formats) {
        const fmtPath = path.join(process.cwd(), `public/agreements/client/agreement-v${version}.${fmt}`);
        if (fs.existsSync(fmtPath)) {
          filePath = fmtPath;
          format = fmt;
          found = true;
          break;
        }
      }
      
      if (!found) {
        return res.status(404).json({ message: 'Agreement file not found' });
      }
    }
    
    // Set the appropriate content type
    const contentTypes: Record<string, string> = {
      'txt': 'text/plain',
      'html': 'text/html',
      'md': 'text/markdown',
      'pdf': 'application/pdf'
    };
    
    res.setHeader('Content-Type', contentTypes[format] || 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="client_agreement_v${version}.${format}"`);
    
    // Stream the file
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error('Error downloading client agreement:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Accept the client agreement
export async function acceptClientAgreement(req: Request, res: Response) {
  try {
    // Ensure user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const { version } = req.body;
    
    if (!version) {
      return res.status(400).json({ message: 'Agreement version is required' });
    }
    
    // Record the agreement acceptance in the database
    // This would typically update the user record with the acceptance timestamp
    // For demo purposes, we'll just return success
    
    console.log(`User ${req.user.id} accepted client agreement version ${version}`);
    
    return res.status(200).json({ 
      message: 'Agreement accepted successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error accepting client agreement:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Open the agreement in PandaDoc if available
export async function openPandaDocClientAgreement(req: Request, res: Response) {
  try {
    // Redirect to PandaDoc URL from settings
    // This would typically create a PandaDoc session or link and redirect to it
    // For demo purposes, we'll redirect to the PandaDoc homepage
    
    return res.redirect('https://app.pandadoc.com');
  } catch (error) {
    console.error('Error opening PandaDoc client agreement:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}