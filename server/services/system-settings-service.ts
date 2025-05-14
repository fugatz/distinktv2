import { db } from '../db';
import { systemSettings } from '@shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Service for managing system settings
 */
export const systemSettingsService = {
  /**
   * Get all system settings
   */
  async getAllSettings() {
    const settings = await db.select().from(systemSettings);
    
    // Convert to a key-value object
    return settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, any>);
  },
  
  /**
   * Get a specific system setting by key
   */
  async getSetting(key: string) {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting?.value;
  },
  
  /**
   * Update a system setting
   */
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
  
  /**
   * Delete a system setting
   */
  async deleteSetting(key: string) {
    return db
      .delete(systemSettings)
      .where(eq(systemSettings.key, key))
      .returning();
  }
};