import { db } from './server/db.js';
import { projects, directorProfiles } from './shared/schema.js';
import { calculateAIMatchScore } from './server/services/ai-matching.js';

async function testAIMatching() {
  try {
    console.log('🔍 Testing Enhanced AI Matching System with Music Personality Data\n');
    
    // Get first available project
    const projectList = await db.select().from(projects).limit(1);
    if (projectList.length === 0) {
      console.log('No projects found in database');
      return;
    }
    
    const project = projectList[0];
    console.log(`📋 Testing with Project: "${project.title}"`);
    console.log(`   Type: ${project.projectType || 'Not specified'}`);
    console.log(`   Description: ${project.description?.substring(0, 100)}...`);
    
    // Get first available director
    const directorList = await db.select().from(directorProfiles).limit(1);
    if (directorList.length === 0) {
      console.log('No directors found in database');
      return;
    }
    
    const director = directorList[0];
    console.log(`\n🎬 Testing with Director ID: ${director.id}`);
    
    // Test the enhanced AI matching
    console.log('\n🤖 Running Enhanced AI Match Analysis...');
    const matchScore = await calculateAIMatchScore(project.id, director.id);
    
    console.log(`\n✨ Match Score: ${matchScore}/100`);
    console.log('\nThe system now considers:');
    console.log('• Traditional questionnaire preferences');
    console.log('• Music-based creativity scores');
    console.log('• Energy level compatibility');
    console.log('• Mood and emotional tone alignment');
    console.log('• Working style personality traits');
    console.log('• Musical genre preferences for creative context');
    
  } catch (error) {
    console.error('Error testing AI matching:', error.message);
    if (error.message.includes('OpenAI API key')) {
      console.log('\n💡 Note: OpenAI API key needed for AI matching. The system will fallback to tag-based matching without it.');
    }
  }
  
  process.exit(0);
}

testAIMatching();