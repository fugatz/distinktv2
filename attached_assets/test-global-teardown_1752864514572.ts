import { db } from './db';
import { sql } from 'drizzle-orm';

export default async function globalTeardown() {
  console.log('🧹 Cleaning up integration test environment...');
  
  try {
    // Clean up all test data
    console.log('🗑️  Removing all test data...');
    
    const cleanupQueries = [
      sql`DELETE FROM matching_analytics WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%')`,
      sql`DELETE FROM project_metrics WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%')`,
      sql`DELETE FROM treatments WHERE shortlist_id IN (SELECT id FROM shortlists WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%'))`,
      sql`DELETE FROM creative_availability_checks WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%')`,
      sql`DELETE FROM creator_project_matches WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%')`,
      sql`DELETE FROM shortlists WHERE project_id IN (SELECT id FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%')`,
      sql`DELETE FROM projects WHERE title LIKE '%Test%' OR title LIKE '%Integration%' OR title LIKE '%Performance%'`,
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
        console.log('ℹ️  Cleanup query skipped:', error);
      }
    }
    
    // Reset any sequences if needed
    console.log('🔄 Resetting database sequences...');
    
    try {
      // Reset auto-increment sequences for test tables
      await db.execute(sql`SELECT setval('users_id_seq', 1000)`);
      await db.execute(sql`SELECT setval('projects_id_seq', 1000)`);
      await db.execute(sql`SELECT setval('creator_project_matches_id_seq', 1000)`);
    } catch (error) {
      console.log('ℹ️  Sequence reset skipped:', error);
    }
    
    // Close database connections
    console.log('📪 Closing database connections...');
    
    // If using a connection pool, close it
    try {
      // await db.end(); // Uncomment if using pg pool
    } catch (error) {
      console.log('ℹ️  Database connection close skipped:', error);
    }
    
    // Clean up temporary files
    console.log('📁 Cleaning up temporary files...');
    
    try {
      const fs = require('fs');
      const path = require('path');
      
      // Remove test uploads
      const testUploadsDir = path.join(process.cwd(), 'uploads', 'test');
      if (fs.existsSync(testUploadsDir)) {
        fs.rmSync(testUploadsDir, { recursive: true, force: true });
      }
      
      // Remove test reports
      const testReportsDir = path.join(process.cwd(), 'test-results');
      if (fs.existsSync(testReportsDir)) {
        // Keep the directory but clean old files
        const files = fs.readdirSync(testReportsDir);
        for (const file of files) {
          if (file.startsWith('test-') || file.includes('integration')) {
            fs.unlinkSync(path.join(testReportsDir, file));
          }
        }
      }
    } catch (error) {
      console.log('ℹ️  File cleanup skipped:', error);
    }
    
    // Clear any remaining cache
    console.log('🗃️  Clearing cache...');
    
    try {
      // Clear in-memory caches
      if (global.gc) {
        global.gc();
      }
    } catch (error) {
      console.log('ℹ️  Cache clear skipped:', error);
    }
    
    // Reset environment variables
    console.log('🔧 Resetting environment...');
    
    delete process.env.MOCK_EXTERNAL_SERVICES;
    delete process.env.DISABLE_RATE_LIMITING;
    delete process.env.DISABLE_NOTIFICATIONS;
    
    console.log('✅ Global test teardown completed successfully');
    
  } catch (error) {
    console.error('❌ Global test teardown failed:', error);
    // Don't throw here to avoid masking test failures
  }
}