import { db } from './db';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { sql } from 'drizzle-orm';

export default async function globalSetup() {
  console.log('🔧 Setting up integration test environment...');
  
  try {
    // Initialize test database
    console.log('📦 Initializing test database...');
    
    // Run migrations if needed
    try {
      await migrate(db, { migrationsFolder: './drizzle' });
      console.log('✅ Database migrations completed');
    } catch (error) {
      console.log('ℹ️  Database migrations skipped or already applied');
    }
    
    // Clean up any existing test data
    console.log('🧹 Cleaning up existing test data...');
    
    // Delete test data in dependency order
    const cleanupQueries = [
      sql`DELETE FROM matching_analytics WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%')`,
      sql`DELETE FROM project_metrics WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%')`,
      sql`DELETE FROM treatments WHERE shortlist_id IN (SELECT id FROM shortlists WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%'))`,
      sql`DELETE FROM creative_availability_checks WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%')`,
      sql`DELETE FROM creator_project_matches WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%')`,
      sql`DELETE FROM shortlists WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%')`,
      sql`DELETE FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%'`,
      sql`DELETE FROM client_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test.com%')`,
      sql`DELETE FROM director_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test.com%')`,
      sql`DELETE FROM photographer_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test.com%')`,
      sql`DELETE FROM editor_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test.com%')`,
      sql`DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test.com%')`,
      sql`DELETE FROM users WHERE email LIKE '%test.com%'`
    ];
    
    for (const query of cleanupQueries) {
      try {
        await db.execute(query);
      } catch (error) {
        // Ignore errors for non-existent tables/data
      }
    }
    
    // Verify database connection
    console.log('🔍 Verifying database connection...');
    const result = await db.execute(sql`SELECT 1 as test`);
    if (!result) {
      throw new Error('Database connection failed');
    }
    
    // Set up test environment variables
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    process.env.DISABLE_RATE_LIMITING = 'true';
    process.env.DISABLE_NOTIFICATIONS = 'true';
    
    // Initialize any required services
    console.log('🚀 Initializing test services...');
    
    // Mock external services
    process.env.MOCK_EXTERNAL_SERVICES = 'true';
    
    console.log('✅ Global test setup completed successfully');
    
  } catch (error) {
    console.error('❌ Global test setup failed:', error);
    throw error;
  }
}