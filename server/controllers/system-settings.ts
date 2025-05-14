import { Request, Response } from "express";
import { storage } from "../storage";
import { SystemSettingsData } from "@shared/schema";

/**
 * Get all system settings
 */
export async function getSystemSettings(req: Request, res: Response) {
  try {
    const settings = await storage.getSystemSettings();
    return res.status(200).json(settings || {});
  } catch (error) {
    console.error("Error retrieving system settings:", error);
    return res.status(500).json({ error: "Failed to retrieve system settings" });
  }
}

/**
 * Get a specific system setting by key
 */
export async function getSystemSettingByKey(req: Request, res: Response) {
  try {
    const { key } = req.params;
    
    if (!key) {
      return res.status(400).json({ error: "Setting key is required" });
    }
    
    const value = await storage.getSystemSettingByKey(key);
    
    if (value === null) {
      return res.status(404).json({ error: `Setting with key '${key}' not found` });
    }
    
    return res.status(200).json({ key, value });
  } catch (error) {
    console.error(`Error retrieving system setting:`, error);
    return res.status(500).json({ error: "Failed to retrieve system setting" });
  }
}

/**
 * Update multiple system settings
 */
export async function updateSystemSettings(req: Request, res: Response) {
  try {
    const settings: Partial<SystemSettingsData> = req.body;
    
    if (!settings || Object.keys(settings).length === 0) {
      return res.status(400).json({ error: "No settings provided for update" });
    }
    
    const updatedSettings = await storage.updateSystemSettings(settings);
    return res.status(200).json(updatedSettings);
  } catch (error) {
    console.error("Error updating system settings:", error);
    return res.status(500).json({ error: "Failed to update system settings" });
  }
}

/**
 * Update a single system setting
 */
export async function updateSystemSetting(req: Request, res: Response) {
  try {
    const { key } = req.params;
    const { value } = req.body;
    
    if (!key) {
      return res.status(400).json({ error: "Setting key is required" });
    }
    
    if (value === undefined) {
      return res.status(400).json({ error: "Setting value is required" });
    }
    
    await storage.setSystemSetting(key, value);
    
    return res.status(200).json({ key, value, message: "Setting updated successfully" });
  } catch (error) {
    console.error(`Error updating system setting:`, error);
    return res.status(500).json({ error: "Failed to update system setting" });
  }
}

/**
 * Initialize default system settings if they don't exist
 */
export async function initializeSystemSettings() {
  try {
    const currentSettings = await storage.getSystemSettings();
    
    // Default settings to initialize if they don't exist
    const defaultSettings: SystemSettingsData = {
      directorAgreementVersion: "1.0",
      clientAgreementVersion: "1.0",
      platformFeatures: {
        enableMusicMatching: true,
        enableAIMatching: true,
        enablePortfolio: true
      },
      aiMatchingSettings: {
        defaultThreshold: 0.7,
        maxResults: 10
      }
    };
    
    // Initialize settings that don't exist
    const settingsToUpdate: Partial<SystemSettingsData> = {};
    
    // Check which settings need to be initialized
    if (!currentSettings?.directorAgreementVersion) {
      settingsToUpdate.directorAgreementVersion = defaultSettings.directorAgreementVersion;
    }
    
    if (!currentSettings?.clientAgreementVersion) {
      settingsToUpdate.clientAgreementVersion = defaultSettings.clientAgreementVersion;
    }
    
    if (!currentSettings?.platformFeatures) {
      settingsToUpdate.platformFeatures = defaultSettings.platformFeatures;
    }
    
    if (!currentSettings?.aiMatchingSettings) {
      settingsToUpdate.aiMatchingSettings = defaultSettings.aiMatchingSettings;
    }
    
    // Only update if there are settings to initialize
    if (Object.keys(settingsToUpdate).length > 0) {
      await storage.updateSystemSettings(settingsToUpdate);
      console.log("System settings initialized");
    }
  } catch (error) {
    console.error("Error initializing system settings:", error);
  }
}