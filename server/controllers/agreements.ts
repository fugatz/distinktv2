import { Request, Response } from 'express';
import { promises as fs } from 'fs';
import * as path from 'path';
import { z } from 'zod';
import multer from 'multer';
import { db } from '../db';
import { systemSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Simple inline service for system settings
const systemSettingsService = {
  async updateSetting(key: string, value: any) {
    // Check if the setting exists
    const [existing] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    
    if (existing) {
      // Update existing setting
      return db
        .update(systemSettings)
        .set({ value: JSON.stringify(value), updatedAt: new Date() })
        .where(eq(systemSettings.key, key))
        .returning();
    } else {
      // Create new setting
      return db
        .insert(systemSettings)
        .values({
          key,
          value: JSON.stringify(value),
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
    }
  }
};

// Define the agreements directory
const AGREEMENTS_DIR = path.join(process.cwd(), 'public', 'agreements');

// Make sure the agreement directories exist
async function ensureDirectoriesExist() {
  try {
    await fs.mkdir(path.join(AGREEMENTS_DIR, 'director'), { recursive: true });
    await fs.mkdir(path.join(AGREEMENTS_DIR, 'client'), { recursive: true });
  } catch (err) {
    console.error('Error creating agreement directories:', err);
  }
}

// Initialize directories
ensureDirectoriesExist();

// Set up multer storage for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const type = req.body.type || 'director';
    const dir = path.join(AGREEMENTS_DIR, type);
    await fs.mkdir(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const version = req.body.version || '1.0';
    const ext = path.extname(file.originalname) || '.txt';
    cb(null, `agreement-v${version}${ext}`);
  }
});

export const upload = multer({ storage });

// Controller methods
export const agreementsController = {
  /**
   * Upload a new agreement file
   */
  async uploadAgreement(req: Request, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { version, type } = req.body;
      
      if (!version) {
        return res.status(400).json({ error: 'Version is required' });
      }
      
      if (!type || !['director', 'client'].includes(type)) {
        return res.status(400).json({ error: 'Valid type (director or client) is required' });
      }
      
      // Get the file extension
      const ext = path.extname(req.file.originalname).toLowerCase() || '.txt';
      const format = ext.replace('.', '');
      
      // Success response
      res.status(200).json({
        success: true,
        version,
        type,
        format,
        filename: req.file.filename,
        path: req.file.path
      });
    } catch (error) {
      console.error('Error uploading agreement:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },

  /**
   * Get a list of all available agreement versions for a specific type
   */
  async getAgreementVersions(req: Request, res: Response) {
    try {
      const { type } = req.params;
      
      if (!type || !['director', 'client'].includes(type)) {
        return res.status(400).json({ error: 'Valid agreement type (director or client) is required' });
      }
      
      const dir = path.join(AGREEMENTS_DIR, type);
      
      // Ensure directory exists
      await fs.mkdir(dir, { recursive: true });
      
      // Get all files in the directory
      const files = await fs.readdir(dir);
      
      // Process file information
      const versions = files
        .filter(file => file.startsWith('agreement-v'))
        .map(file => {
          const versionMatch = file.match(/agreement-v([\d.]+)\.(\w+)/);
          if (versionMatch) {
            return {
              version: versionMatch[1],
              format: versionMatch[2],
              filename: file
            };
          }
          return null;
        })
        .filter(v => v !== null);
      
      res.status(200).json({ versions });
    } catch (error) {
      console.error(`Error getting ${req.params.type} agreement versions:`, error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },

  /**
   * Get a specific agreement version content
   */
  async getAgreementContent(req: Request, res: Response) {
    try {
      const { type, version } = req.params;
      
      if (!type || !['director', 'client'].includes(type)) {
        return res.status(400).json({ error: 'Valid agreement type (director or client) is required' });
      }
      
      if (!version) {
        return res.status(400).json({ error: 'Version is required' });
      }
      
      // Find the file by version
      const dir = path.join(AGREEMENTS_DIR, type);
      const files = await fs.readdir(dir);
      
      const agreementFile = files.find(file => file.startsWith(`agreement-v${version}.`));
      
      if (!agreementFile) {
        return res.status(404).json({ error: `Agreement version ${version} not found` });
      }
      
      // Read the file content
      const filePath = path.join(dir, agreementFile);
      const content = await fs.readFile(filePath, 'utf-8');
      const ext = path.extname(agreementFile).toLowerCase().replace('.', '');
      
      res.status(200).json({
        version,
        type,
        format: ext,
        content
      });
    } catch (error) {
      console.error(`Error getting agreement content:`, error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  },
  
  /**
   * Update system settings to set the current agreement version
   */
  async updateCurrentVersion(req: Request, res: Response) {
    try {
      const { type } = req.params;
      const { version } = req.body;
      
      if (!type || !['director', 'client'].includes(type)) {
        return res.status(400).json({ error: 'Valid agreement type (director or client) is required' });
      }
      
      if (!version) {
        return res.status(400).json({ error: 'Version is required' });
      }
      
      // Update the system setting for the appropriate agreement type
      const settingKey = type === 'director' ? 'directorAgreementVersion' : 'clientAgreementVersion';
      await systemSettingsService.updateSetting(settingKey, version);
      
      res.status(200).json({
        success: true,
        type,
        version
      });
    } catch (error) {
      console.error(`Error updating current agreement version:`, error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }
};