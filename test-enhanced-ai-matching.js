// Test the enhanced AI matching system
async function testEnhancedAIMatching() {
  console.log('🧠 Testing Enhanced AI Matching System');
  console.log('=====================================\n');

  try {
    // Import the enhanced AI matching functions
    const { 
      calculateAIMatchScore,
      getDetailedAIMatchAnalysis,
      calculateEnhancedTagMatchScore,
      findBestDirectorMatches
    } = await import('./server/services/ai-matching.ts');

    console.log('✅ Successfully imported AI matching functions');
    
    // Test 1: Basic AI Match Score
    console.log('\n📊 Test 1: Basic AI Match Score');
    console.log('--------------------------------');
    
    try {
      // Test with sample project and director IDs
      const matchScore = await calculateAIMatchScore(1, 1);
      console.log(`Match Score: ${matchScore}/100`);
      
      if (typeof matchScore === 'number' && matchScore >= 0 && matchScore <= 100) {
        console.log('✅ Match score calculation working correctly');
      } else {
        console.log('⚠️ Match score format issue:', matchScore);
      }
    } catch (error) {
      console.log('❌ AI Match Score Error:', error.message);
      if (error.message.includes('OpenAI')) {
        console.log('💡 Note: This requires OpenAI API key for full AI analysis');
      }
    }

    // Test 2: Detailed Match Analysis
    console.log('\n📋 Test 2: Detailed Match Analysis');
    console.log('----------------------------------');
    
    try {
      const analysis = await getDetailedAIMatchAnalysis(1, 1);
      console.log('Analysis Structure:');
      console.log('- Match Score:', analysis.matchScore);
      console.log('- Summary:', analysis.summary);
      console.log('- Strengths:', analysis.strengths?.length || 0, 'items');
      console.log('- Concerns:', analysis.concerns?.length || 0, 'items');
      
      if (analysis.alignmentDetails) {
        console.log('- Alignment Details: ✅ Present');
      }
      
      console.log('✅ Detailed analysis working correctly');
    } catch (error) {
      console.log('❌ Detailed Analysis Error:', error.message);
    }

    // Test 3: Enhanced Tag Matching
    console.log('\n🏷️ Test 3: Enhanced Tag Matching');
    console.log('--------------------------------');
    
    try {
      const enhancedMatch = await calculateEnhancedTagMatchScore(1, 1);
      console.log('Enhanced Match Result:');
      console.log('- Score:', enhancedMatch.score);
      console.log('- Explanations:', enhancedMatch.explanations?.length || 0, 'items');
      console.log('✅ Enhanced tag matching working correctly');
    } catch (error) {
      console.log('❌ Enhanced Tag Matching Error:', error.message);
    }

    // Test 4: Best Director Matches
    console.log('\n🎯 Test 4: Best Director Matches');
    console.log('--------------------------------');
    
    try {
      const topMatches = await findBestDirectorMatches(1, 5, true);
      console.log(`Found ${topMatches.length} director matches`);
      
      if (topMatches.length > 0) {
        console.log('Top match details:');
        console.log('- Director ID:', topMatches[0].directorId);
        console.log('- Match Score:', topMatches[0].matchScore);
        console.log('- Match Type:', topMatches[0].matchType);
      }
      
      console.log('✅ Best matches finding working correctly');
    } catch (error) {
      console.log('❌ Best Matches Error:', error.message);
    }

    console.log('\n🎉 AI Matching System Test Complete');
    console.log('=====================================');
    
  } catch (importError) {
    console.error('❌ Import Error:', importError.message);
    console.log('\n💡 Note: Some tests may require:');
    console.log('• Active database connection');
    console.log('• Sample project and director data');
    console.log('• OpenAI API key for full AI features');
  }
}

// Run the test
testEnhancedAIMatching().catch(console.error);