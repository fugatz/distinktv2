import fetch from 'node-fetch';

async function testBudgetScopeWarning() {
  console.log('🧪 Test Case 3.1 - Budget Too Low for Scope');
  console.log('Testing AI budget analysis and scope warning system...');
  console.log('');

  // Test content with intentionally low budget for high scope
  const testContent = `
PROJECT BRIEF: Multi-Location Production Campaign

Title: Global Sustainability Initiative Campaign
Description: Comprehensive marketing campaign promoting our new eco-friendly product line across multiple markets.

Project Scope:
- Film at 3 distinct locations (California, Texas, New York)
- Create 5 major deliverables:
  1. 60-second hero commercial for TV and digital
  2. 30-second social media variations (5 versions)
  3. Photography package for print materials
  4. Behind-the-scenes documentary content
  5. Interactive web experience with video integration

Timeline: 6 weeks from start to finish
Budget: $5,000 total project budget
Target Audience: National consumer base, ages 25-55, environmentally conscious
Location Requirements: On-location shoots in three major cities with talent and crew

Business Challenge: Launch our new sustainable product line with maximum market impact while maintaining cost efficiency.

Campaign Objectives:
- Increase brand awareness by 40%
- Drive product trial among target demographic
- Establish thought leadership in sustainability space
- Generate earned media coverage`;

  try {
    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: testContent
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✅ Response received successfully');
    
    // Analyze budget vs scope mismatch detection
    const fields = result.fields || {};
    const suggestions = result.suggestions || [];
    const benchmarkData = result.benchmarkData || {};
    
    console.log('📊 Budget vs Scope Analysis:');
    if (fields.budget && fields.budget.value) {
      console.log(`   Extracted Budget: ${JSON.stringify(fields.budget.value)}`);
    }
    if (fields.deliverables && fields.deliverables.value) {
      const deliverables = Array.isArray(fields.deliverables.value) ? fields.deliverables.value : [fields.deliverables.value];
      console.log(`   Deliverables Count: ${deliverables.length}`);
      console.log(`   Scope Complexity: High (multi-location, ${deliverables.length} deliverables)`);
    }
    if (fields.location && fields.location.value) {
      console.log(`   Locations: ${fields.location.value}`);
    }

    console.log('');
    console.log('🎯 Scope Warning Detection:');
    
    // Check for scope warning suggestions
    const scopeWarnings = suggestions.filter(s => 
      s.toLowerCase().includes('budget') || 
      s.toLowerCase().includes('scope') ||
      s.toLowerCase().includes('cost') ||
      s.toLowerCase().includes('insufficient')
    );
    
    console.log(`   Scope-related suggestions: ${scopeWarnings.length}`);
    if (scopeWarnings.length > 0) {
      scopeWarnings.forEach((warning, i) => {
        console.log(`   ${i + 1}. ${warning}`);
      });
    }

    // Check benchmark data for budget recommendations
    console.log('');
    console.log('📈 Benchmark Analysis:');
    if (benchmarkData.budgetBenchmark) {
      const benchmark = benchmarkData.budgetBenchmark;
      console.log(`   Industry Average: $${benchmark.average?.toLocaleString() || 'N/A'}`);
      console.log(`   Recommended Range: $${benchmark.range?.min?.toLocaleString() || 'N/A'} - $${benchmark.range?.max?.toLocaleString() || 'N/A'}`);
    }

    if (benchmarkData.valueOptimizations) {
      console.log(`   Value Optimizations: ${benchmarkData.valueOptimizations.length} suggestions`);
      benchmarkData.valueOptimizations.forEach((opt, i) => {
        console.log(`   ${i + 1}. ${opt}`);
      });
    }

    console.log('');
    console.log('🧪 Test Case 3.1 Validation:');
    
    // Test validation criteria
    const hasExtractedBudget = fields.budget && fields.budget.value;
    const hasMultipleDeliverables = fields.deliverables && Array.isArray(fields.deliverables.value) && fields.deliverables.value.length >= 3;
    const hasScopeWarnings = scopeWarnings.length > 0;
    const hasBenchmarkData = benchmarkData.budgetBenchmark && benchmarkData.budgetBenchmark.average;
    
    console.log(`   ✓ Budget extracted: ${hasExtractedBudget ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Multiple deliverables detected: ${hasMultipleDeliverables ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Scope warning triggered: ${hasScopeWarnings ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Benchmark comparison available: ${hasBenchmarkData ? '✅ PASS' : '❌ FAIL'}`);

    const allTestsPassed = hasExtractedBudget && hasMultipleDeliverables && hasScopeWarnings && hasBenchmarkData;

    console.log('');
    if (allTestsPassed) {
      console.log('🎉 Test Case 3.1 PASSED - Budget scope warning system working correctly');
    } else {
      console.log('⚠️ Test Case 3.1 PARTIAL - Some intelligence features need refinement');
    }

    // Show intelligence insights
    console.log('');
    console.log('🤖 AI Intelligence Insights:');
    console.log(`   System detected budget-scope mismatch: ${hasScopeWarnings ? 'YES' : 'NO'}`);
    console.log(`   Benchmark data provided: ${hasBenchmarkData ? 'YES' : 'NO'}`);
    console.log(`   Optimization suggestions: ${benchmarkData.valueOptimizations?.length || 0}`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('   • Check if the server is running on port 5000');
    console.log('   • Verify AI extraction endpoint is responding');
    console.log('   • Ensure benchmarking system is functioning');
    console.log('   • Check if scope analysis logic is implemented');
  }
}

testBudgetScopeWarning();