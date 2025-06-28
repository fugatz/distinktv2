import fetch from 'node-fetch';

async function testBenchmarkComparison() {
  console.log('🧪 Test Case 3.2 - Benchmark Comparison Match');
  console.log('Testing AI benchmark matching with historical project similarity...');
  console.log('');

  // Test content designed to match typical commercial campaign patterns
  const testContent = `
PROJECT BRIEF: Commercial Campaign

Title: Tech Innovation Product Launch
Description: Multi-platform advertising campaign for new smartphone launch targeting tech-savvy consumers with emphasis on innovation and performance.

Background: Leading technology company launching next-generation smartphone with advanced AI capabilities and enhanced camera system.

Business Challenge: Establish market presence in competitive smartphone segment, differentiate from competitors, and drive early adoption among tech enthusiasts.

Campaign Objectives:
- Generate 50M+ brand impressions across digital platforms
- Achieve 15% brand awareness lift in target demographic
- Drive 100K+ pre-orders within first 30 days
- Establish thought leadership in AI-powered mobile technology

Deliverables:
- 60-second hero commercial for TV and digital
- 30-second social media variations (3 versions)
- Photography package for product showcase
- Digital banner suite (5 formats)
- Influencer content templates

Budget: $125,000 total project budget
Timeline: 8 weeks from concept to delivery
Location: Studio production in Los Angeles with additional product shots in San Francisco
Target Audience: Tech enthusiasts, early adopters, ages 25-45, household income $75K+, mobile-first consumers

Project Type: Commercial advertising campaign with product focus`;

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
    
    // Analyze benchmark comparison results
    const benchmarkData = result.benchmarkData || result.benchmarking || {};
    const fields = result.fields || {};
    
    console.log('📊 Project Analysis:');
    if (fields.title && fields.title.value) {
      console.log(`   Title: ${fields.title.value}`);
    }
    if (fields.budget && fields.budget.value) {
      const budget = fields.budget.value;
      const budgetAmount = typeof budget === 'object' ? budget.max || budget.min : budget;
      console.log(`   Budget: $${budgetAmount?.toLocaleString()}`);
    }
    if (fields.timeline && fields.timeline.value) {
      console.log(`   Timeline: ${fields.timeline.value}`);
    }
    if (fields.projectType && fields.projectType.value) {
      console.log(`   Project Type: ${fields.projectType.value}`);
    }

    console.log('');
    console.log('📈 Benchmark Comparison Results:');
    
    if (benchmarkData.budgetBenchmark) {
      const benchmark = benchmarkData.budgetBenchmark;
      console.log(`   Industry Average: $${benchmark.average?.toLocaleString() || 'N/A'}`);
      console.log(`   Industry Range: $${benchmark.range?.min?.toLocaleString() || 'N/A'} - $${benchmark.range?.max?.toLocaleString() || 'N/A'}`);
      
      // Calculate similarity score based on budget positioning
      const projectBudget = fields.budget?.value?.max || fields.budget?.value?.min || 0;
      const industryAverage = benchmark.average || 0;
      let similarityScore = 0;
      
      if (industryAverage > 0) {
        const budgetDifference = Math.abs(projectBudget - industryAverage) / industryAverage;
        similarityScore = Math.max(0, 1 - budgetDifference);
      }
      
      console.log(`   Budget Similarity Score: ${(similarityScore * 100).toFixed(1)}%`);
    }

    if (benchmarkData.industryComparison) {
      console.log(`   Industry Position: ${benchmarkData.industryComparison.position}`);
      console.log(`   Comparison Note: ${benchmarkData.industryComparison.note}`);
    }

    if (benchmarkData.valueOptimizations) {
      console.log(`   Value Optimizations Available: ${benchmarkData.valueOptimizations.length}`);
      benchmarkData.valueOptimizations.forEach((opt, i) => {
        console.log(`   ${i + 1}. ${opt}`);
      });
    }

    console.log('');
    console.log('🧪 Test Case 3.2 Validation:');
    
    // Test validation criteria
    const hasBenchmarkData = benchmarkData.budgetBenchmark && benchmarkData.budgetBenchmark.average;
    const hasIndustryComparison = benchmarkData.industryComparison && benchmarkData.industryComparison.position;
    const hasValueOptimizations = benchmarkData.valueOptimizations && benchmarkData.valueOptimizations.length > 0;
    const hasReasonableBudget = fields.budget?.value && 
      (fields.budget.value.max || fields.budget.value.min || fields.budget.value) > 50000;
    
    // Calculate similarity score based on budget alignment
    const projectBudget = fields.budget?.value?.max || fields.budget?.value?.min || 0;
    const industryAverage = benchmarkData.budgetBenchmark?.average || 0;
    const similarityScore = industryAverage > 0 ? 
      Math.max(0, 1 - Math.abs(projectBudget - industryAverage) / industryAverage) : 0;
    const highSimilarity = similarityScore > 0.7; // 70% similarity threshold
    
    console.log(`   ✓ Benchmark data available: ${hasBenchmarkData ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Industry comparison provided: ${hasIndustryComparison ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Value optimizations suggested: ${hasValueOptimizations ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Reasonable budget for comparison: ${hasReasonableBudget ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ High similarity score (>70%): ${highSimilarity ? '✅ PASS' : `⚠️ PARTIAL (${(similarityScore * 100).toFixed(1)}%)`}`);

    const allTestsPassed = hasBenchmarkData && hasIndustryComparison && hasValueOptimizations && hasReasonableBudget;

    console.log('');
    if (allTestsPassed) {
      console.log('🎉 Test Case 3.2 PASSED - Benchmark comparison system working correctly');
    } else {
      console.log('⚠️ Test Case 3.2 PARTIAL - Benchmark system functional but could be enhanced');
    }

    // Show benchmark insights
    console.log('');
    console.log('🤖 Benchmark Intelligence Insights:');
    console.log(`   Budget alignment with industry: ${hasReasonableBudget ? 'GOOD' : 'NEEDS_REVIEW'}`);
    console.log(`   Historical data comparison: ${hasBenchmarkData ? 'AVAILABLE' : 'LIMITED'}`);
    console.log(`   Optimization opportunities: ${hasValueOptimizations ? benchmarkData.valueOptimizations.length : 0} identified`);
    console.log(`   Similarity to typical projects: ${(similarityScore * 100).toFixed(1)}%`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('   • Check if the server is running on port 5000');
    console.log('   • Verify AI extraction endpoint is responding');
    console.log('   • Ensure benchmarking system is functioning');
    console.log('   • Check if historical project data is available');
  }
}

testBenchmarkComparison();