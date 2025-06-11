const { Client } = require('pg');

async function testProductionAIMatching() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Testing AI matching through production endpoint...\n');

    // Get a sample project
    const projectResult = await client.query(`
      SELECT id, title, location, budget_min, budget_max
      FROM projects 
      WHERE status = 'matching' 
      AND created_at > NOW() - INTERVAL '2 hours'
      ORDER BY budget_max DESC
      LIMIT 1;
    `);

    if (projectResult.rows.length === 0) {
      console.log('No test projects found');
      return;
    }

    const project = projectResult.rows[0];
    console.log(`Testing with project: ${project.title}`);
    console.log(`Location: ${project.location}`);
    console.log(`Budget: $${project.budget_min.toLocaleString()} - $${project.budget_max.toLocaleString()}`);

    // Test the actual API endpoint
    const response = await fetch(`http://localhost:5000/api/projects/${project.id}/generate-matches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=test' // Basic auth bypass for testing
      },
      body: JSON.stringify({
        useAI: true,
        limit: 5
      })
    });

    if (response.ok) {
      const matchResults = await response.json();
      console.log('\nAI Matching Results:');
      console.log(`Found ${matchResults.length} matches`);
      
      matchResults.forEach((match, index) => {
        console.log(`\n${index + 1}. Director ID ${match.directorId}`);
        console.log(`   Match Score: ${match.matchScore}%`);
        console.log(`   Creative: ${match.matchAreas?.creative || 'N/A'}%`);
        console.log(`   Technical: ${match.matchAreas?.technical || 'N/A'}%`);
        console.log(`   Practical: ${match.matchAreas?.practical || 'N/A'}%`);
        console.log(`   Personal: ${match.matchAreas?.personal || 'N/A'}%`);
        if (match.matchStrengths?.length > 0) {
          console.log(`   Strengths: ${match.matchStrengths.slice(0, 2).join(', ')}`);
        }
      });

      console.log('\nProduction AI Matching Status: WORKING');
      
    } else {
      console.log(`API Error: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.log('Error details:', errorText);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  } finally {
    await client.end();
  }
}

testProductionAIMatching();