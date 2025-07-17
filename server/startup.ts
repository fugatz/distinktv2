// Startup sequence manager to prevent hanging issues
import { Express } from 'express';
import { storage } from './storage.js';

export class StartupManager {
  private static instance: StartupManager;
  private isStartupComplete = false;
  private startupPromise: Promise<void> | null = null;

  private constructor() {}

  static getInstance(): StartupManager {
    if (!StartupManager.instance) {
      StartupManager.instance = new StartupManager();
    }
    return StartupManager.instance;
  }

  async ensureStartup(): Promise<void> {
    if (this.isStartupComplete) {
      return;
    }

    if (this.startupPromise) {
      return this.startupPromise;
    }

    this.startupPromise = this.performStartup();
    return this.startupPromise;
  }

  private async performStartup(): Promise<void> {
    console.log("🔧 Starting application startup sequence...");
    
    try {
      // Test database connection
      console.log("🔍 Testing database connection...");
      await this.testDatabaseConnection();
      console.log("✅ Database connection verified");
      
      // Initialize storage
      console.log("🔍 Initializing storage...");
      await this.initializeStorage();
      console.log("✅ Storage initialized");
      
      // Mark startup as complete
      this.isStartupComplete = true;
      console.log("✅ Application startup sequence completed");
      
    } catch (error) {
      console.error("❌ Startup sequence failed:", error);
      throw error;
    }
  }

  private async testDatabaseConnection(): Promise<void> {
    let retries = 3;
    while (retries > 0) {
      try {
        // Simple test query
        const result = await storage.db.execute(storage.db.select().from(storage.users).limit(1));
        return;
      } catch (error) {
        retries--;
        console.error(`Database connection test failed (${3 - retries}/3):`, error);
        
        if (retries > 0) {
          console.log(`⏳ Retrying database test in 3 seconds...`);
          await new Promise(resolve => setTimeout(resolve, 3000));
        } else {
          console.error("❌ All database connection attempts failed");
          throw error;
        }
      }
    }
  }

  private async initializeStorage(): Promise<void> {
    // Storage is already initialized, just verify it works
    try {
      await storage.getAllUsers(false);
      return;
    } catch (error) {
      console.error("Storage initialization failed:", error);
      throw error;
    }
  }

  isReady(): boolean {
    return this.isStartupComplete;
  }
}

// Create singleton instance
export const startupManager = StartupManager.getInstance();