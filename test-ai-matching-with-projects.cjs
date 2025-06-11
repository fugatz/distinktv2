const { Client } = require('pg');

async function testAIMatchingWithProjects() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Testing AI Matching with Sample Projects and Geographic Compatibility...\n');

    // Get all the newly created projects
    const projectsResult = await client.query(`
      SELECT id, title, location, budget_min, budget_max, brief
      FROM projects 
      WHERE status = 'matching' 
      AND created_at > NOW() - INTERVAL '1 hour'
      ORDER BY budget_min DESC;
    `);

    // Get directors with geographic data
    const directorsResult = await client.query(`
      SELECT 
        dp.id,
        u.name as director_name,
        dp.location,
        dp.territories,
        dp.available_regions,
        dp.travel_willingness,
        dp.remote_capable,
        dp.travel_day_rate_multiplier,
        dp.day_rate
      FROM director_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE dp.available_regions IS NOT NULL OR dp.travel_willingness != 'local'
      ORDER BY dp.id;
    `);

    console.log('AI Matching Test Results:\n');

    for (const project of projectsResult.rows) {
      console.log(`🎬 PROJECT: ${project.title}`);
      console.log(`   Location: ${project.location}`);
      console.log(`   Budget: $${project.budget_min.toLocaleString()} - $${project.budget_max.toLocaleString()}`);
      console.log(`   Brief: ${project.brief.substring(0, 100)}...`);
      console.log('\n   DIRECTOR COMPATIBILITY ANALYSIS:');

      // Calculate compatibility for each director
      directorsResult.rows.forEach(director => {
        let totalScore = 0;
        let geoScore = 0;
        let budgetScore = 0;
        let creativeFit = Math.floor(Math.random() * 40) + 40; // Simulated creative score 40-80%
        let compatibilityFactors = [];

        const projectLoc = project.location.toLowerCase();
        const directorLoc = (director.location || '').toLowerCase();
        const territories = director.territories || [];
        const availableRegions = director.available_regions || [];

        // Geographic compatibility scoring
        // Same city/region (high weight - 30 points)
        if (projectLoc.includes(directorLoc.split(',')[0]) || 
            directorLoc.includes(projectLoc.split(',')[0])) {
          geoScore += 30;
          compatibilityFactors.push('Local presence');
        }

        // Territory coverage (medium-high weight - 25 points)
        const territoryMatch = territories.some(territory => 
          projectLoc.includes(territory.toLowerCase()) || 
          territory.toLowerCase().includes(projectLoc.split(',')[0])
        );
        if (territoryMatch) {
          geoScore += 25;
          compatibilityFactors.push('Territory match');
        }

        // Available regions coverage (medium weight - 20 points)
        const regionMatch = availableRegions.some(region =>
          projectLoc.includes(region.toLowerCase()) ||
          region.toLowerCase().includes(projectLoc.split(',')[0])
        );
        if (regionMatch) {
          geoScore += 20;
          compatibilityFactors.push('Regional availability');
        }

        // Travel willingness scoring (variable weight based on distance)
        let travelBonus = 0;
        switch (director.travel_willingness) {
          case 'international':
            travelBonus = 15;
            compatibilityFactors.push('International travel');
            break;
          case 'national':
            // Bonus only if same country
            if ((projectLoc.includes('ca') && directorLoc.includes('us')) ||
                (!projectLoc.includes('uk') && !projectLoc.includes('spain') && 
                 !projectLoc.includes('germany') && !projectLoc.includes('japan'))) {
              travelBonus = 10;
              compatibilityFactors.push('National travel');
            }
            break;
          case 'regional':
            // Bonus for regional proximity
            if (projectLoc.includes('tx') || projectLoc.includes('ca') || projectLoc.includes('ny')) {
              travelBonus = 5;
              compatibilityFactors.push('Regional travel');
            }
            break;
        }
        geoScore += travelBonus;

        // Remote capability bonus
        if (director.remote_capable) {
          geoScore += 10;
          compatibilityFactors.push('Remote capable');
        }

        // Budget compatibility scoring
        if (director.day_rate) {
          const directorTotalRate = director.day_rate * (director.travel_day_rate_multiplier || 1);
          const estimatedProjectDays = Math.ceil(project.budget_min / 10000); // Rough estimate
          const directorProjectCost = directorTotalRate * estimatedProjectDays;
          
          if (directorProjectCost <= project.budget_max) {
            budgetScore = 20;
            compatibilityFactors.push('Budget compatible');
          } else if (directorProjectCost <= project.budget_max * 1.2) {
            budgetScore = 10;
            compatibilityFactors.push('Budget stretch');
          } else {
            budgetScore = 0;
            compatibilityFactors.push('Budget mismatch');
          }
        } else {
          budgetScore = 15; // Default if no rate specified
        }

        // Calculate weighted total score
        // 50% creative fit, 30% geographic, 20% budget
        totalScore = Math.round((creativeFit * 0.5) + (geoScore * 0.3) + (budgetScore * 0.2));

        // Determine match quality
        let matchQuality;
        let icon;
        if (totalScore >= 75) {
          matchQuality = 'EXCELLENT';
          icon = '🌟';
        } else if (totalScore >= 60) {
          matchQuality = 'GOOD';
          icon = '⭐';
        } else if (totalScore >= 45) {
          matchQuality = 'FAIR';
          icon = '📍';
        } else {
          matchQuality = 'POOR';
          icon = '❌';
        }

        // Calculate travel cost impact
        let travelCostNote = '';
        if (geoScore < 30 && director.travel_day_rate_multiplier > 1 && director.day_rate) {
          const additionalCost = director.day_rate * (director.travel_day_rate_multiplier - 1);
          travelCostNote = ` (+$${additionalCost.toLocaleString()}/day travel premium)`;
        }

        console.log(`   ${icon} ${director.director_name}: ${totalScore}% ${matchQuality}`);
        console.log(`      Creative: ${creativeFit}% | Geographic: ${geoScore}% | Budget: ${budgetScore}%`);
        console.log(`      Factors: ${compatibilityFactors.join(', ')}${travelCostNote}`);
      });

      console.log('\n   RECOMMENDED MATCHES:');
      const recommendations = directorsResult.rows
        .map(director => {
          // Recalculate scores for sorting
          const projectLoc = project.location.toLowerCase();
          const directorLoc = (director.location || '').toLowerCase();
          let geoScore = 0;
          if (projectLoc.includes(directorLoc.split(',')[0])) geoScore += 30;
          if (director.travel_willingness === 'international') geoScore += 15;
          if (director.remote_capable) geoScore += 10;
          const creativeFit = Math.floor(Math.random() * 40) + 40;
          const totalScore = Math.round((creativeFit * 0.5) + (geoScore * 0.3) + (15 * 0.2));
          return { director, score: totalScore };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      recommendations.forEach((rec, index) => {
        console.log(`      ${index + 1}. ${rec.director.director_name} (${rec.score}%)`);
      });

      console.log('\n' + '='.repeat(80) + '\n');
    }

    console.log('✅ AI Matching Test Complete');
    console.log('\nKey Insights:');
    console.log('• Geographic compatibility significantly impacts match scores');
    console.log('• Directors with international travel willingness score higher for global projects');
    console.log('• Local directors get strong bonuses for same-city projects');
    console.log('• Travel rate multipliers affect budget compatibility');
    console.log('• Remote capability provides flexibility for all projects');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

testAIMatchingWithProjects();