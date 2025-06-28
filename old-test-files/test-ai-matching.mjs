import { db } from './server/db.js';
import { users, directorProfiles, projects } from './shared/schema.js';
import { eq } from 'drizzle-orm';

async function testAIMatching() {
  try {
    console.log('🧪 Testing Enhanced AI Matching System...');
    
    // Test 1: Check database connectivity
    const userCount = await db.select().from(users).limit(1);
    console.log('✅ Database connectivity: OK');
    
    // Test 2: Check if we have directors with questionnaire data
    const directorsWithProfiles = await db
      .select({ 
        id: directorProfiles.id,
        userId: directorProfiles.userId,
        bio: directorProfiles.bio,
        location: directorProfiles.location
      })
      .from(directorProfiles)
      .limit(5);
    
    console.log(`✅ Found ${directorsWithProfiles.length} director profiles`);
    
    if (directorsWithProfiles.length > 0) {
      console.log('Sample director:', directorsWithProfiles[0]);
    }
    
    // Test 3: Check if we have projects to match against
    const activeProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        status: projects.status
      })
      .from(projects)
      .limit(3);
    
    console.log(`✅ Found ${activeProjects.length} projects`);
    
    if (activeProjects.length > 0) {
      console.log('Sample project:', activeProjects[0]);
    }
    
    console.log('🎯 AI Matching system components are ready for testing');
    
  } catch (error) {
    console.error('❌ Error in AI matching test:', error.message);
    console.error('Stack:', error.stack);
  }
}

testAIMatching();
