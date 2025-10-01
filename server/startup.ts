// Startup sequence manager to prevent hanging issues
import { Express } from 'express';
import { storage } from './storage.js';
import { dbWrapper } from './db-wrapper.js';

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
      
      // Initialize database schema (AI Field Enhancement)
      console.log("🔍 Initializing database schema...");
      await this.initializeDatabaseSchema();
      console.log("✅ Database schema initialized");
      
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

  private async initializeDatabaseSchema(): Promise<void> {
    try {
      // Get a direct pool client for DDL operations
      const pool = dbWrapper.getCurrentPool();
      
      // AI Field Enhancement: Add ai_meta columns to projects table (idempotent)
      const addAiMetaColumns = `
        -- Add AI metadata columns for key project fields
        ALTER TABLE projects 
        ADD COLUMN IF NOT EXISTS title_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS brief_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS background_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS business_challenge_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS campaign_objectives_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS target_audience_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS key_insights_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS campaign_proposition_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS tone_and_manner_ai_meta JSONB,
        ADD COLUMN IF NOT EXISTS creative_direction_ai_meta JSONB;
      `;
      
      await pool.query(addAiMetaColumns);
      console.log("✅ AI metadata columns added to projects table");
      
      // Create brief_field_history table (idempotent) - fix structure to match TypeScript schema
      const dropOldTable = `DROP TABLE IF EXISTS brief_field_history;`;
      await pool.query(dropOldTable);
      console.log("✅ Dropped old brief_field_history table (if existed)");
      
      const createHistoryTable = `
        CREATE TABLE brief_field_history (
          id SERIAL PRIMARY KEY,
          brief_id INTEGER NOT NULL,
          field_key TEXT NOT NULL,
          previous_value JSONB,
          new_value JSONB NOT NULL,
          source_spans JSONB NOT NULL DEFAULT '[]'::jsonb,
          actor_type TEXT NOT NULL,
          actor_id TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          
          -- Add foreign key constraint
          CONSTRAINT fk_brief_field_history_brief_id 
            FOREIGN KEY (brief_id) REFERENCES projects(id) ON DELETE CASCADE
        );
        
        -- Create indexes for better query performance
        CREATE INDEX idx_brief_field_history_brief_field 
          ON brief_field_history (brief_id, field_key);
        CREATE INDEX idx_brief_field_history_created_at 
          ON brief_field_history (created_at DESC);
      `;
      
      await pool.query(createHistoryTable);
      console.log("✅ Brief field history table and indexes created");
      
      // Create email_change_requests table (idempotent) - for secure email change workflow
      const createEmailChangeTable = `
        CREATE TABLE IF NOT EXISTS email_change_requests (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id),
          old_email TEXT NOT NULL,
          new_email TEXT NOT NULL,
          confirm_token TEXT NOT NULL UNIQUE,
          rollback_token TEXT NOT NULL UNIQUE,
          password_verified_at TIMESTAMP,
          new_email_verified_at TIMESTAMP,
          status TEXT NOT NULL DEFAULT 'pending',
          initiated_by_oauth BOOLEAN DEFAULT false,
          expires_at TIMESTAMP NOT NULL,
          completed_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
        
        CREATE INDEX IF NOT EXISTS idx_email_change_user_id ON email_change_requests(user_id);
        CREATE INDEX IF NOT EXISTS idx_email_change_status ON email_change_requests(status);
        CREATE INDEX IF NOT EXISTS idx_email_change_new_email ON email_change_requests(new_email);
        
        -- Enforce single active request per user (security: prevents token spam/denial attacks)
        CREATE UNIQUE INDEX IF NOT EXISTS idx_email_change_user_pending 
          ON email_change_requests(user_id) WHERE status = 'pending';
      `;
      
      await pool.query(createEmailChangeTable);
      console.log("✅ Email change requests table and indexes created");
      
    } catch (error) {
      console.error("❌ Database schema initialization failed:", error);
      throw error;
    }
  }

  private async initializeStorage(): Promise<void> {
    // Storage is already initialized, just verify it works
    try {
      await storage.getAllUsers();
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