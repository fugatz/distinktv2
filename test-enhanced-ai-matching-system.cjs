const { Pool } = require('pg');
const OpenAI = require('openai');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testEnhancedAIMatchingSystem() {
  console.log('🚀 Testing Enhanced AI Matching System');
  console.log('=====================================');
  
  try {
    // Test 1: Verify sample projects exist
    console.log('\n📋 Step 1: Verifying sample projects...');
    const projectsResult = await pool.query(`
      SELECT id, title, budget_min, budget_max, location, project_type
      FROM projects 
      WHERE title LIKE '%Test Project%' OR title LIKE '%Tesla%' OR title LIKE '%Samsung%'
      ORDER BY created_at DESC
      LIMIT 5
    `);
    
    console.log(`Found ${projectsResult.rows.length} test projects:`);
    projectsResult.rows.forEach(project => {
      console.log(`  - ${project.title} (${project.location}, $${project.budget_min.toLocaleString()}-$${project.budget_max.toLocaleString()})`);
    });
    
    if (projectsResult.rows.length === 0) {
      throw new Error('No test projects found. Please run create-test-projects.cjs first.');
    }
    
    // Test 2: Verify directors exist
    console.log('\n👥 Step 2: Verifying directors...');
    const directorsResult = await pool.query(`
      SELECT id, user_id, location, experience_level
      FROM director_profiles 
      ORDER BY created_at DESC
      LIMIT 10
    `);
    
    console.log(`Found ${directorsResult.rows.length} directors:`);
    directorsResult.rows.forEach(director => {
      console.log(`  - Director ID ${director.id} (${director.location}, ${director.experience_level})`);
    });
    
    if (directorsResult.rows.length === 0) {
      throw new Error('No directors found in database.');
    }
    
    // Test 3: Test enhanced AI matching with performance tracking
    console.log('\n🤖 Step 3: Testing enhanced AI matching...');
    const testProject = projectsResult.rows[0];
    
    const startTime = Date.now();
    console.log(`Testing AI matching for: "${testProject.title}"`);
    
    // Call the AI matching endpoint
    const matchingResponse = await fetch(`http://localhost:5000/api/admin/projects/${testProject.id}/ai-match`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topN: 5
      })
    });
    
    const duration = Date.now() - startTime;
    
    if (!matchingResponse.ok) {
      const errorText = await matchingResponse.text();
      console.error(`❌ AI matching failed (${matchingResponse.status}):`, errorText);
      return;
    }
    
    const matchingResult = await matchingResponse.json();
    console.log(`✅ AI matching completed in ${duration}ms`);
    console.log(`Found ${matchingResult.matches?.length || 0} matches`);
    
    // Test 4: Verify match quality and structure
    if (matchingResult.matches && matchingResult.matches.length > 0) {
      console.log('\n📊 Step 4: Analyzing match quality...');
      
      matchingResult.matches.forEach((match, index) => {
        console.log(`\n  Match ${index + 1}:`);
        console.log(`    - Director ID: ${match.directorId}`);
        console.log(`    - Match Score: ${match.matchScore}%`);
        console.log(`    - Match Areas: Creative(${match.matchAreas?.creative || 'N/A'}%), Technical(${match.matchAreas?.technical || 'N/A'}%), Practical(${match.matchAreas?.practical || 'N/A'}%), Personal(${match.matchAreas?.personal || 'N/A'}%)`);
        console.log(`    - Strengths: ${match.matchStrengths?.length || 0} identified`);
        console.log(`    - Reasons: ${match.matchReasons?.length || 0} provided`);
        
        if (match.creativeProfile) {
          console.log(`    - Creative Identity: ${match.creativeProfile.identity ? 'Provided' : 'Missing'}`);
          console.log(`    - Market Positioning: ${match.creativeProfile.marketPositioning ? 'Provided' : 'Missing'}`);
        }
      });
      
      // Verify data integrity
      const hasValidScores = matchingResult.matches.every(match => 
        typeof match.matchScore === 'number' && match.matchScore >= 0 && match.matchScore <= 100
      );
      
      const hasMatchAreas = matchingResult.matches.every(match => 
        match.matchAreas && typeof match.matchAreas === 'object'
      );
      
      console.log(`\n✅ Data Integrity Checks:`);
      console.log(`  - Valid scores: ${hasValidScores ? '✅' : '❌'}`);
      console.log(`  - Match areas present: ${hasMatchAreas ? '✅' : '❌'}`);
      console.log(`  - Performance: ${duration < 10000 ? '✅ Fast' : duration < 30000 ? '⚠️ Acceptable' : '❌ Slow'} (${duration}ms)`);
    } else {
      console.log('❌ No matches returned from AI system');
    }
    
    // Test 5: Test error handling with invalid project
    console.log('\n🛡️ Step 5: Testing error handling...');
    
    const errorTestResponse = await fetch(`http://localhost:5000/api/admin/projects/99999/ai-match`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topN: 5
      })
    });
    
    if (errorTestResponse.status === 404) {
      console.log('✅ Error handling works correctly (404 for invalid project)');
    } else {
      console.log(`⚠️ Unexpected error response: ${errorTestResponse.status}`);
    }
    
    // Test 6: Test geographic matching integration
    console.log('\n🌍 Step 6: Testing geographic matching...');
    
    const geoTestProject = projectsResult.rows.find(p => p.location && p.location !== 'Remote');
    if (geoTestProject) {
      console.log(`Testing geographic matching for project in: ${geoTestProject.location}`);
      
      const geoResponse = await fetch(`http://localhost:5000/api/admin/projects/${geoTestProject.id}/ai-match`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topN: 3
        })
      });
      
      if (geoResponse.ok) {
        const geoResult = await geoResponse.json();
        console.log('✅ Geographic matching integration working');
        
        if (geoResult.matches?.length > 0) {
          const hasLocationBonus = geoResult.matches.some(match => 
            match.matchReasons?.some(reason => 
              reason.toLowerCase().includes('location') || 
              reason.toLowerCase().includes('geographic') ||
              reason.toLowerCase().includes('local')
            )
          );
          console.log(`  - Location-based scoring: ${hasLocationBonus ? '✅ Active' : '⚠️ Not detected'}`);
        }
      } else {
        console.log('❌ Geographic matching test failed');
      }
    }
    
    console.log('\n🎉 Enhanced AI Matching System Test Complete!');
    console.log('==============================================');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Run the test
if (require.main === module) {
  testEnhancedAIMatchingSystem().catch(console.error);
}

module.exports = { testEnhancedAIMatchingSystem };