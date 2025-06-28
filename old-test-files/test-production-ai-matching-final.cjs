const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testProductionAIMatchingFinal() {
  console.log('🚀 Production AI Matching System - Final Verification');
  console.log('===================================================');
  
  try {
    // Step 1: Verify sample projects
    console.log('\n📋 Verifying sample projects...');
    const projectsResult = await pool.query(`
      SELECT id, title, budget_min, budget_max, location, project_type
      FROM projects 
      WHERE title LIKE '%Samsung%' OR title LIKE '%Tesla%' OR title LIKE '%Airbnb%'
      ORDER BY id DESC
      LIMIT 6
    `);
    
    console.log(`Found ${projectsResult.rows.length} sample projects:`);
    projectsResult.rows.forEach(project => {
      const budgetRange = `$${project.budget_min.toLocaleString()}-$${project.budget_max.toLocaleString()}`;
      console.log(`  - ${project.title} (${project.location || 'Global'}, ${budgetRange})`);
    });
    
    // Step 2: Verify directors
    console.log('\n👥 Verifying director profiles...');
    const directorsResult = await pool.query(`
      SELECT id, user_id, location, experience_level, bio
      FROM director_profiles 
      WHERE location IS NOT NULL AND location != ''
      ORDER BY id DESC
      LIMIT 8
    `);
    
    console.log(`Found ${directorsResult.rows.length} active directors:`);
    directorsResult.rows.forEach(director => {
      const bio = director.bio ? director.bio.substring(0, 50) + '...' : 'No bio';
      console.log(`  - Director ${director.id} (${director.location}, ${director.experience_level})`);
    });
    
    // Step 3: Test AI matching service directly
    console.log('\n🤖 Testing AI matching service directly...');
    
    if (projectsResult.rows.length === 0 || directorsResult.rows.length === 0) {
      console.log('❌ Insufficient data for AI matching test');
      return;
    }
    
    const testProject = projectsResult.rows[0];
    console.log(`Testing with project: "${testProject.title}"`);
    
    // Import AI matching service
    const { generateDirectorMatches } = require('./server/services/openai.ts');
    
    // Prepare project brief data
    const projectBrief = {
      id: testProject.id,
      title: testProject.title,
      description: `Commercial project for ${testProject.title}`,
      budget: {
        min: testProject.budget_min,
        max: testProject.budget_max
      },
      timeline: {
        start: new Date().toISOString(),
        end: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
      },
      location: testProject.location || 'Los Angeles, CA',
      industry: 'Technology',
      requiredExperience: 'Senior',
      visualStyle: ['Modern', 'Clean', 'Tech-focused'],
      requiredSkills: ['Commercial Direction', 'Tech Products', 'Visual Storytelling'],
      preferredApproach: 'Collaborative and innovative',
      clientPreferences: 'High production value with creative excellence',
      additionalDetails: 'Premium brand positioning'
    };
    
    // Prepare director profiles (simplified for testing)
    const directorProfiles = directorsResult.rows.map(director => ({
      id: director.id,
      name: `Director ${director.id}`,
      bio: director.bio || '',
      location: director.location || '',
      experienceLevel: director.experience_level || '',
      geographicProfile: {
        baseLocation: director.location || '',
        territories: [director.location || ''],
        availableRegions: [director.location || ''],
        travelWillingness: 'Medium',
        remoteCapable: true,
        travelDayRateMultiplier: 1.5,
        passports: ['US'],
        workRestrictions: 'None'
      },
      creativeStyle: {
        visualStyles: ['Modern', 'Cinematic'],
        influencingDirectors: ['Christopher Nolan'],
        influenceAspects: ['Visual storytelling'],
        storytellingApproach: 'Character-driven',
        visualInfluences: 'Film noir'
      },
      projectPreferences: {
        projectTypeRankings: { 'Commercial': 5, 'Tech': 4 },
        projectTypesAvoid: [],
        budgetRangeMin: 100000,
        budgetRangeMax: 1000000,
        preferredIndustries: ['Technology', 'Automotive'],
        internationalPreference: 'Open'
      }
    }));
    
    console.log(`Prepared ${directorProfiles.length} director profiles for matching`);
    
    // Test AI matching
    const startTime = Date.now();
    
    try {
      const matches = await generateDirectorMatches(projectBrief, directorProfiles, 5);
      const duration = Date.now() - startTime;
      
      console.log(`✅ AI matching completed in ${duration}ms`);
      console.log(`Found ${matches.length} matches`);
      
      // Analyze match quality
      matches.forEach((match, index) => {
        console.log(`\n  Match ${index + 1}:`);
        console.log(`    - Director ID: ${match.directorId}`);
        console.log(`    - Score: ${match.matchScore}%`);
        console.log(`    - Strengths: ${match.matchStrengths?.length || 0} identified`);
        console.log(`    - Reasons: ${match.matchReasons?.length || 0} provided`);
        
        if (match.matchAreas) {
          console.log(`    - Areas: Creative(${match.matchAreas.creative}%), Technical(${match.matchAreas.technical}%), Practical(${match.matchAreas.practical}%), Personal(${match.matchAreas.personal}%)`);
        }
        
        if (match.creativeProfile) {
          console.log(`    - Creative Identity: ${match.creativeProfile.identity ? 'Yes' : 'No'}`);
          console.log(`    - Market Position: ${match.creativeProfile.marketPositioning ? 'Yes' : 'No'}`);
        }
      });
      
      // Validate match quality
      const validMatches = matches.filter(match => 
        match.matchScore >= 0 && 
        match.matchScore <= 100 && 
        match.matchReasons && 
        match.matchReasons.length > 0
      );
      
      console.log(`\n📊 Quality Assessment:`);
      console.log(`  - Valid matches: ${validMatches.length}/${matches.length}`);
      console.log(`  - Performance: ${duration < 5000 ? 'Excellent' : duration < 15000 ? 'Good' : 'Needs optimization'} (${duration}ms)`);
      console.log(`  - Average score: ${(matches.reduce((sum, m) => sum + m.matchScore, 0) / matches.length).toFixed(1)}%`);
      
      // Test geographic scoring
      const localMatches = matches.filter(match => 
        match.matchReasons?.some(reason => 
          reason.toLowerCase().includes('location') || 
          reason.toLowerCase().includes('local') ||
          reason.toLowerCase().includes('geographic')
        )
      );
      
      console.log(`  - Geographic matching: ${localMatches.length > 0 ? 'Active' : 'Not detected'}`);
      
    } catch (aiError) {
      console.error(`❌ AI matching failed: ${aiError.message}`);
      
      if (aiError.message.includes('API key')) {
        console.log('   → OpenAI API key configuration issue');
      } else if (aiError.message.includes('429')) {
        console.log('   → Rate limit exceeded');
      } else if (aiError.message.includes('timeout')) {
        console.log('   → Request timeout');
      }
    }
    
    // Step 4: Verify system robustness features
    console.log('\n🛡️ Verifying system robustness...');
    
    // Test with minimal director data
    const minimalDirectors = [{
      id: 1,
      name: 'Test Director',
      bio: '',
      location: 'Los Angeles, CA',
      experienceLevel: 'Senior'
    }];
    
    try {
      const robustnessTest = await generateDirectorMatches(projectBrief, minimalDirectors, 1);
      console.log('✅ Handles minimal director data correctly');
    } catch (error) {
      console.log(`⚠️ Robustness test failed: ${error.message}`);
    }
    
    // Step 5: Database performance check
    console.log('\n⚡ Database performance check...');
    
    const dbStart = Date.now();
    await pool.query(`
      SELECT COUNT(*) as total_projects FROM projects;
      SELECT COUNT(*) as total_directors FROM director_profiles;
    `);
    const dbDuration = Date.now() - dbStart;
    
    console.log(`✅ Database queries completed in ${dbDuration}ms`);
    
    console.log('\n🎉 Production AI Matching System - Verification Complete!');
    console.log('========================================================');
    
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
  } finally {
    await pool.end();
  }
}

// Run the test
if (require.main === module) {
  testProductionAIMatchingFinal().catch(console.error);
}

module.exports = { testProductionAIMatchingFinal };