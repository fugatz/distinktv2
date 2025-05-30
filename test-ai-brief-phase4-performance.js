import fetch from 'node-fetch';

async function testPhase4PerformanceOptimization() {
  console.log('🚀 Test Case 4.1 - Performance & Caching Optimization');
  console.log('Testing sub-5 second processing targets and caching improvements...');
  console.log('');

  // Test content that should be processed quickly
  const testContent = `
URGENT PROJECT BRIEF

Title: Fast-Track Commercial Campaign
Description: Time-sensitive commercial production for major automotive brand launching new electric vehicle model.

Background: Global automotive leader needs rapid campaign development for Q4 product launch with aggressive timeline.

Business Challenge: Meet accelerated market launch deadline while maintaining premium brand standards and creative excellence.

Campaign Objectives:
- Launch awareness campaign within 6 weeks
- Generate 25M+ video views across platforms
- Drive dealership traffic increase of 30%
- Establish EV market leadership position

Deliverables:
- 30-second hero commercial
- 15-second social cuts (4 versions)
- Digital display assets (6 formats)
- Photography suite for print advertising

Budget: $85,000 total production budget
Timeline: 6 weeks from approval to delivery
Location: Studio production with outdoor driving sequences in California
Target Audience: Premium car buyers, ages 35-55, household income $100K+, environmentally conscious

Project Type: Automotive commercial with lifestyle elements`;

  try {
    // Test 1: Initial processing speed
    console.log('📊 Test 1: Initial Processing Speed');
    const startTime1 = Date.now();
    
    const response1 = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: testContent
      })
    });

    if (!response1.ok) {
      throw new Error(`HTTP ${response1.status}: ${response1.statusText}`);
    }

    const result1 = await response1.json();
    const processingTime1 = Date.now() - startTime1;
    
    console.log(`   Processing Time: ${processingTime1}ms`);
    console.log(`   Fields Extracted: ${Object.keys(result1.fields || {}).length}`);
    console.log(`   Extraction Quality: ${result1.metadata?.extractionQuality || 0}%`);
    console.log(`   Target: < 5000ms | ${processingTime1 < 5000 ? '✅ PASS' : '❌ FAIL'}`);
    console.log('');

    // Test 2: Cache performance (repeat same request)
    console.log('📊 Test 2: Cache Performance (Same Content)');
    const startTime2 = Date.now();
    
    const response2 = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: testContent
      })
    });

    const result2 = await response2.json();
    const processingTime2 = Date.now() - startTime2;
    
    console.log(`   Processing Time: ${processingTime2}ms`);
    console.log(`   Performance Improvement: ${processingTime1 - processingTime2}ms faster`);
    console.log(`   Cache Hit Expected: ${processingTime2 < processingTime1 ? '✅ LIKELY' : '⚠️ NO IMPROVEMENT'}`);
    console.log('');

    // Test 3: Concurrent processing stress test
    console.log('📊 Test 3: Concurrent Processing Stress Test');
    const concurrentRequests = 3;
    const startTime3 = Date.now();
    
    const promises = Array.from({ length: concurrentRequests }, (_, i) => 
      fetch('http://localhost:5000/api/ai/extract-brief', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: testContent + ` - Variation ${i + 1}`
        })
      }).then(res => res.json())
    );
    
    const concurrentResults = await Promise.all(promises);
    const totalConcurrentTime = Date.now() - startTime3;
    const averageTime = totalConcurrentTime / concurrentRequests;
    
    console.log(`   Concurrent Requests: ${concurrentRequests}`);
    console.log(`   Total Time: ${totalConcurrentTime}ms`);
    console.log(`   Average Time per Request: ${averageTime.toFixed(0)}ms`);
    console.log(`   All Successful: ${concurrentResults.every(r => r.fields) ? '✅ PASS' : '❌ FAIL'}`);
    console.log('');

    // Test 4: Large document processing
    console.log('📊 Test 4: Large Document Processing');
    const largeContent = testContent.repeat(5) + `
    
ADDITIONAL CREATIVE REQUIREMENTS:
${Array.from({ length: 20 }, (_, i) => `- Creative requirement ${i + 1}: Detailed specification for campaign element`).join('\n')}

EXTENDED BACKGROUND INFORMATION:
${Array.from({ length: 10 }, (_, i) => `Section ${i + 1}: Extended background information that provides comprehensive context for the campaign development and creative strategy planning process.`).join('\n')}

DETAILED BUDGET BREAKDOWN:
- Production costs: $45,000
- Post-production: $25,000  
- Location fees: $8,000
- Equipment rental: $7,000
`;

    const startTime4 = Date.now();
    
    const response4 = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: largeContent
      })
    });

    const result4 = await response4.json();
    const processingTime4 = Date.now() - startTime4;
    
    console.log(`   Large Document Size: ${largeContent.length} characters`);
    console.log(`   Processing Time: ${processingTime4}ms`);
    console.log(`   Fields Extracted: ${Object.keys(result4.fields || {}).length}`);
    console.log(`   Quality Maintained: ${result4.metadata?.extractionQuality >= 80 ? '✅ PASS' : '⚠️ DEGRADED'}`);
    console.log(`   Under Performance Target: ${processingTime4 < 8000 ? '✅ PASS' : '❌ FAIL'}`);
    console.log('');

    // Performance Analysis
    console.log('🧪 Phase 4 Performance Validation:');
    
    const avgProcessingTime = (processingTime1 + processingTime2 + averageTime + processingTime4) / 4;
    const sub5SecondTarget = avgProcessingTime < 5000;
    const cacheImprovement = processingTime2 < processingTime1;
    const concurrentStability = concurrentResults.every(r => r.fields);
    const largeDocHandling = processingTime4 < 8000;
    
    console.log(`   ✓ Sub-5 second average processing: ${sub5SecondTarget ? '✅ PASS' : '❌ FAIL'} (${avgProcessingTime.toFixed(0)}ms avg)`);
    console.log(`   ✓ Cache performance improvement: ${cacheImprovement ? '✅ PASS' : '⚠️ PARTIAL'}`);
    console.log(`   ✓ Concurrent request stability: ${concurrentStability ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`   ✓ Large document handling: ${largeDocHandling ? '✅ PASS' : '❌ FAIL'}`);
    
    const allTestsPassed = sub5SecondTarget && concurrentStability && largeDocHandling;
    
    console.log('');
    if (allTestsPassed) {
      console.log('🎉 Phase 4 Performance Tests PASSED - Scale optimizations working');
    } else {
      console.log('⚠️ Phase 4 Performance Tests PARTIAL - Some optimizations need refinement');
    }

    // Analytics Summary
    console.log('');
    console.log('📈 Performance Analytics Summary:');
    console.log(`   Peak Processing Time: ${Math.max(processingTime1, processingTime2, processingTime4)}ms`);
    console.log(`   Minimum Processing Time: ${Math.min(processingTime1, processingTime2, ...concurrentResults.map((_, i) => totalConcurrentTime / concurrentRequests))}ms`);
    console.log(`   Performance Consistency: ${((Math.min(processingTime1, processingTime4) / Math.max(processingTime1, processingTime4)) * 100).toFixed(1)}%`);
    console.log(`   Cache Hit Efficiency: ${cacheImprovement ? ((processingTime1 - processingTime2) / processingTime1 * 100).toFixed(1) : 0}% improvement`);
    console.log(`   Concurrent Processing Capacity: ${concurrentRequests} simultaneous requests`);

  } catch (error) {
    console.error('❌ Phase 4 Performance Test failed:', error.message);
    console.log('');
    console.log('🔧 Performance Troubleshooting:');
    console.log('   • Check if server optimization features are enabled');
    console.log('   • Verify caching system is operational');
    console.log('   • Ensure database performance is optimal');
    console.log('   • Check if concurrent request handling is configured');
  }
}

testPhase4PerformanceOptimization();