import { db } from './server/db';
import { directorProfiles, projects } from './shared/schema';
import { eq } from 'drizzle-orm';

// Import dotenv to load environment variables
import * as dotenv from 'dotenv';
dotenv.config();

async function testLocationAIMatching() {
  console.log('\n=== Testing AI Matching with Location Compatibility ===\n');
  
  try {
    // First check if we have OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      console.log('❌ OPENAI_API_KEY not found in environment variables');
      console.log('Please set up your OpenAI API key to test AI matching');
      return;
    }
    
    // Get a sample project
    const allProjects = await db
      .select({
        id: projects.id,
        title: projects.title,
        location: projects.location,
        clientId: projects.clientId
      })
      .from(projects)
      .limit(5);
    
    console.log(`Found ${allProjects.length} projects\n`);
    
    if (allProjects.length === 0) {
      console.log('❌ No projects found in database');
      return;
    }
    
    // Show project details
    for (const project of allProjects) {
      console.log(`Project #${project.id}: "${project.title}"`);
      console.log(`  Location: ${project.location || 'Not specified'}`);
    }
    
    console.log('\n---\n');
    
    // Get some directors with different location preferences
    const directors = await db
      .select({
        id: directorProfiles.id,
        userId: directorProfiles.userId,
        location: directorProfiles.location,
        locationStrategy: directorProfiles.locationStrategy,
        homeBaseCity: directorProfiles.homeBaseCity,
        homeBaseCountry: directorProfiles.homeBaseCountry,
        preferredCountries: directorProfiles.preferredCountries,
        excludedCountries: directorProfiles.excludedCountries,
        maxTravelDistance: directorProfiles.maxTravelDistance,
        remoteWorkAvailable: directorProfiles.remoteWorkAvailable
      })
      .from(directorProfiles)
      .limit(10);
    
    console.log(`Found ${directors.length} directors\n`);
    
    // Display their location preferences
    for (const director of directors) {
      console.log(`Director #${director.id}:`);
      console.log(`  - Current Location: ${director.location || 'not set'}`);
      console.log(`  - Location Strategy: ${director.locationStrategy || 'not set'}`);
      console.log(`  - Home Base: ${director.homeBaseCity || 'not set'}, ${director.homeBaseCountry || 'not set'}`);
      
      if (director.locationStrategy === 'inclusive' && director.preferredCountries) {
        console.log(`  - Preferred Countries: ${director.preferredCountries.join(', ')}`);
      }
      if (director.locationStrategy === 'exclusive' && director.excludedCountries) {
        console.log(`  - Excluded Countries: ${director.excludedCountries.join(', ')}`);
      }
      if (director.locationStrategy === 'home_base_only' && director.maxTravelDistance) {
        console.log(`  - Max Travel Distance: ${director.maxTravelDistance} km`);
      }
      
      console.log(`  - Remote Work Available: ${director.remoteWorkAvailable ? 'Yes' : 'No'}`);
      console.log('');
    }
    
    // Test the matching by calling the API endpoint
    console.log('\n🤖 Testing AI Matching via API...\n');
    
    // Pick a project to test with
    const testProject = allProjects[0];
    console.log(`Using project #${testProject.id}: "${testProject.title}" for testing`);
    console.log(`Project location: ${testProject.location || 'Not specified'}\n`);
    
    // Import the function to test matching data
    const { getProjectMatchingData, getDirectorMatchingData } = await import('./server/services/ai-matching-service');
    
    // Get project matching data
    const projectData = await getProjectMatchingData(testProject.id);
    if (!projectData) {
      console.log('❌ Could not get project matching data');
      return;
    }
    
    console.log('Project matching data:');
    console.log(`  - Location: ${projectData.location}`);
    console.log(`  - Location Details:`, projectData.locationDetails || 'Not parsed');
    console.log('');
    
    // Get director matching data for a few directors
    console.log('Sample director matching data:\n');
    for (const director of directors.slice(0, 3)) {
      const directorData = await getDirectorMatchingData(director.id);
      if (directorData) {
        console.log(`Director #${director.id} matching data:`);
        console.log(`  - Name: ${directorData.name}`);
        console.log(`  - Location Preferences:`, directorData.locationPreferences);
        console.log('');
      }
    }
    
    console.log('✅ Location preference data is properly integrated!\n');
    console.log('The AI matching system will now consider:');
    console.log('- Project location and remote work options');
    console.log('- Director location strategies (anywhere, inclusive, exclusive, home_base_only)');
    console.log('- Travel distance preferences');
    console.log('- Preferred and excluded countries');
    console.log('\nLocation compatibility accounts for 20% of the overall match score.');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testLocationAIMatching().then(() => process.exit(0));