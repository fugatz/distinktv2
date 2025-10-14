import { Request, Response } from 'express';
import { db } from '../db';
import { systemSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Service for managing system settings
const systemSettingsService = {
  async getAllSettings() {
    const settings = await db.select().from(systemSettings);
    
    // Convert to a key-value object
    return settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, any>);
  },
  
  async getSetting(key: string) {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting?.value;
  },
  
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
  },
  
  async deleteSetting(key: string) {
    return db
      .delete(systemSettings)
      .where(eq(systemSettings.key, key))
      .returning();
  }
};

export const getSystemSettings = async (req: Request, res: Response) => {
  try {
    const settings = await systemSettingsService.getAllSettings();
    res.status(200).json(settings);
  } catch (error) {
    console.error('Error getting system settings:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getSystemSettingByKey = async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    if (!key) {
      return res.status(400).json({ error: 'Key is required' });
    }
    
    const value = await systemSettingsService.getSetting(key);
    
    if (value === undefined) {
      return res.status(404).json({ error: `Setting '${key}' not found` });
    }
    
    res.status(200).json({ key, value });
  } catch (error) {
    console.error(`Error getting system setting '${req.params.key}':`, error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const updateSystemSettings = async (req: Request, res: Response) => {
  try {
    const settings = req.body;
    
    console.log('📝 [SETTINGS] Received settings update request:');
    console.log('📝 [SETTINGS] Keys:', Object.keys(settings || {}));
    console.log('📝 [SETTINGS] Full payload:', JSON.stringify(settings, null, 2));
    
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ error: 'Settings object is required' });
    }
    
    // Update each setting
    const results = await Promise.all(
      Object.entries(settings).map(([key, value]) => {
        console.log(`📝 [SETTINGS] Updating ${key}:`, value);
        return systemSettingsService.updateSetting(key, value);
      })
    );
    
    console.log(`📝 [SETTINGS] Updated ${results.length} settings successfully`);
    
    res.status(200).json({ 
      success: true,
      message: `Updated ${results.length} settings`
    });
  } catch (error) {
    console.error('Error updating system settings:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const updateSystemSetting = async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    
    if (!key) {
      return res.status(400).json({ error: 'Key is required' });
    }
    
    if (value === undefined) {
      return res.status(400).json({ error: 'Value is required' });
    }
    
    const result = await systemSettingsService.updateSetting(key, value);
    
    res.status(200).json({
      success: true,
      key,
      value
    });
  } catch (error) {
    console.error(`Error updating system setting '${req.params.key}':`, error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
};