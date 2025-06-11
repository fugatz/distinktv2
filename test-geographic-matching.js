// Test geographic matching fields and AI matching
const { db } = require('./server/db.js');
const { directorProfiles, projects } = require('./shared/schema.js');
const { eq } = require('drizzle-orm');
const { generateAIMatches } = require('./server/services/ai-matching-service.js');

async function testGeographicMatching() {
  console.log('Testing Geographic Matching Fields...\n');

  try {
    // 1. Test database fields
    console.log('1. Testing Database Schema:');
    const directors = await db
      .select({
        id: directorProfiles.id,
        location: directorProfiles.location,
        territories: directorProfiles.territories,
        availableRegions: directorProfiles.availableRegions,
        travelWillingness: directorProfiles.travelWillingness,
        remoteCapable: directorProfiles.remoteCapable,
        travelDayRateMultiplier: directorProfiles.travelDayRateMultiplier
      })
      .from(directorProfiles)
      .limit(3);

    directors.forEach(director => {
      console.log(`Director ${director.id}:`);
      console.log(`  Location: ${director.location}`);
      console.log(`  Territories: ${JSON.stringify(director.territories)}`);
      console.log(`  Available Regions: ${JSON.stringify(director.availableRegions)}`);
      console.log(`  Travel Willingness: ${director.travelWillingness}`);
      console.log(`  Remote Capable: ${director.remoteCapable}`);
      console.log(`  Travel Rate Multiplier: ${director.travelDayRateMultiplier}`);
      console.log('');
    });

    // 2. Test project with different location
    console.log('2. Testing Project Location Matching:');
    const testProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.status, 'matching'))
      .limit(1);

    if (testProjects.length > 0) {
      const project = testProjects[0];
      console.log(`Testing project: ${project.title}`);
      console.log(`Project location: ${project.location}`);
      
      // 3. Test AI matching with geographic consideration
      console.log('\n3. Testing AI Matching with Geographic Data:');
      try {
        const matches = await generateAIMatches(project.id, {
          useAI: true,
          limit: 3
        });
        
        console.log(`Found ${matches.length} matches:`);
        matches.forEach((match, index) => {
          console.log(`Match ${index + 1}:`);
          console.log(`  Director ID: ${match.directorId}`);
          console.log(`  Overall Score: ${match.matchScore}%`);
          if (match.matchAreas) {
            console.log(`  Creative: ${match.matchAreas.creative}%`);
            console.log(`  Technical: ${match.matchAreas.technical}%`);
            console.log(`  Practical: ${match.matchAreas.practical}%`);
            console.log(`  Personal: ${match.matchAreas.personal}%`);
          }
          console.log('');
        });
      } catch (error) {
        console.log('AI Matching test failed:', error.message);
      }
    } else {
      console.log('No projects in matching status found');
    }

    console.log('Geographic matching test completed successfully!');
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testGeographicMatching();