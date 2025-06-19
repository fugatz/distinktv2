import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { creatorProfiles, creatorSocialAccounts, creatorContentPackages, creatorPortfolioItems, creatorAnalyticsHistory, creatorProjectMatches } from './shared/schema.ts';

// Database connection
const sql = postgres(process.env.DATABASE_URL);
const db = drizzle(sql);

async function testCreatorSchema() {
  try {
    console.log('Testing creator schema...');
    
    // Test if we can query the creator tables (will fail if they don't exist)
    const profilesCount = await db.select().from(creatorProfiles).limit(1);
    console.log('✅ Creator profiles table exists');
    
    const socialCount = await db.select().from(creatorSocialAccounts).limit(1);
    console.log('✅ Creator social accounts table exists');
    
    const packagesCount = await db.select().from(creatorContentPackages).limit(1);
    console.log('✅ Creator content packages table exists');
    
    const portfolioCount = await db.select().from(creatorPortfolioItems).limit(1);
    console.log('✅ Creator portfolio items table exists');
    
    const analyticsCount = await db.select().from(creatorAnalyticsHistory).limit(1);
    console.log('✅ Creator analytics history table exists');
    
    const matchesCount = await db.select().from(creatorProjectMatches).limit(1);
    console.log('✅ Creator project matches table exists');
    
    console.log('🎉 All creator tables are working correctly!');
    
  } catch (error) {
    console.error('❌ Schema test failed:', error.message);
    
    // Try to create the tables if they don't exist
    if (error.message.includes('does not exist')) {
      console.log('🔄 Tables do not exist, need to run db:push');
      process.exit(1);
    }
  } finally {
    await sql.end();
  }
}

testCreatorSchema();