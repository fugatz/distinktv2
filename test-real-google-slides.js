import fetch from 'node-fetch';

async function testRealGoogleSlidesExtraction() {
  console.log('🧪 Real-World Google Slides Test');
  console.log('Testing AI extraction with actual presentation...');
  console.log('');

  const slidesUrl = 'https://docs.google.com/presentation/d/1NnKpoptIpRwBNEwiUYGXrckO-xhJEatt5Gxb-QX6NyE/edit?slide=id.g34c39e4b345_0_35#slide=id.g34c39e4b345_0_35';

  try {
    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: slidesUrl,
        uploadMethod: 'url'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('✅ Response received successfully');
    
    // Analyze extraction results
    const fields = result.fields || {};
    const fieldsWithData = Object.keys(fields).filter(key => {
      const field = fields[key];
      if (!field || !field.value) return false;
      
      // Handle different data types
      if (typeof field.value === 'string') {
        return field.value.trim() !== '';
      } else if (Array.isArray(field.value)) {
        return field.value.length > 0;
      } else if (typeof field.value === 'object') {
        return Object.keys(field.value).length > 0;
      }
      return field.value !== null && field.value !== undefined;
    });
    
    const highConfidenceFields = Object.keys(fields).filter(key => 
      fields[key] && fields[key].confidence >= 0.8
    );
    
    const mediumConfidenceFields = Object.keys(fields).filter(key => 
      fields[key] && fields[key].confidence >= 0.6 && fields[key].confidence < 0.8
    );
    
    const lowConfidenceFields = Object.keys(fields).filter(key => 
      fields[key] && fields[key].confidence < 0.6
    );

    console.log('📊 Extraction Results:');
    console.log(`   Fields extracted: ${fieldsWithData.length}`);
    console.log(`   Document mode: ${result.metadata?.documentMode || 'unknown'}`);
    console.log(`   Extraction quality: ${result.metadata?.extractionQuality || 'N/A'}%`);
    
    // Show confidence breakdown
    Object.keys(fields).forEach(key => {
      const field = fields[key];
      if (field && field.confidence) {
        const confidenceLevel = field.confidence >= 0.8 ? '🟢' : 
                               field.confidence >= 0.6 ? '🟡' : '🔴';
        const levelText = field.confidence >= 0.8 ? 'high' : 
                         field.confidence >= 0.6 ? 'medium' : 'low';
        console.log(`   ${confidenceLevel} ${key}: ${levelText} (${field.confidence})`);
      }
    });

    console.log('');
    console.log('🔍 Quality Analysis:');
    console.log(`   High confidence fields: ${highConfidenceFields.length}`);
    console.log(`   Medium confidence fields: ${mediumConfidenceFields.length}`);
    console.log(`   Low confidence fields: ${lowConfidenceFields.length}`);
    console.log(`   Field coverage: ${((fieldsWithData.length / Object.keys(fields).length) * 100).toFixed(1)}% (${fieldsWithData.length}/${Object.keys(fields).length})`);

    console.log('');
    console.log('📋 Key Extracted Content:');
    if (fields.title?.value) {
      console.log(`   Title: "${fields.title.value}"`);
    }
    if (fields.budget?.value) {
      console.log(`   Budget: ${fields.budget.value}`);
    }
    if (fields.timeline?.value) {
      console.log(`   Timeline: "${fields.timeline.value}"`);
    }
    if (fields.targetAudience?.value) {
      console.log(`   Target: "${fields.targetAudience.value}"`);
    }

    // Show extracted description preview
    if (fields.description?.value) {
      const desc = fields.description.value;
      const preview = desc.length > 150 ? desc.substring(0, 150) + '...' : desc;
      console.log(`   Description: "${preview}"`);
    }

    // Show benchmarking data if available
    if (result.benchmarkData) {
      console.log('');
      console.log('📈 Benchmark Analysis:');
      if (result.benchmarkData.budgetBenchmark) {
        console.log(`   Budget benchmark: $${result.benchmarkData.budgetBenchmark.average?.toLocaleString() || 'N/A'} average`);
      }
      if (result.benchmarkData.valueOptimizations?.length > 0) {
        console.log(`   Value optimizations: ${result.benchmarkData.valueOptimizations.length} suggestions`);
      }
    }

    console.log('');
    console.log('🧪 Real-World Test Validation:');
    
    // Test validation criteria
    const fieldCoverage = (fieldsWithData.length / Object.keys(fields).length) * 100;
    const extractionQuality = result.metadata?.extractionQuality || 0;
    
    console.log(`   ✓ Field coverage ≥ 40%: ${fieldCoverage >= 40 ? '✅ PASS' : '❌ FAIL'} (${fieldCoverage.toFixed(1)}%)`);
    console.log(`   ✓ Extraction quality ≥ 50%: ${extractionQuality >= 50 ? '✅ PASS' : '❌ FAIL'} (${extractionQuality}%)`);
    console.log(`   ✓ High confidence fields ≥ 2: ${highConfidenceFields.length >= 2 ? '✅ PASS' : '❌ FAIL'} (${highConfidenceFields.length})`);
    console.log(`   ✓ Valid content extraction: ${fieldsWithData.length > 0 ? '✅ PASS' : '❌ FAIL'}`);

    const allTestsPassed = fieldCoverage >= 40 && extractionQuality >= 50 && 
                          highConfidenceFields.length >= 2 && fieldsWithData.length > 0;

    console.log('');
    if (allTestsPassed) {
      console.log('🎉 Real-World Google Slides Test PASSED - System successfully processed actual presentation');
    } else {
      console.log('⚠️ Real-World Google Slides Test PARTIAL - Some extraction challenges detected');
    }

    // Show any suggestions or improvements
    if (result.suggestions?.length > 0) {
      console.log('');
      console.log('💡 AI Suggestions:');
      result.suggestions.forEach((suggestion, i) => {
        console.log(`   ${i + 1}. ${suggestion}`);
      });
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('   • Check if the server is running on port 5000');
    console.log('   • Verify the Google Slides URL is accessible');
    console.log('   • Ensure OpenAI API key is configured');
    console.log('   • Check network connectivity for external URL processing');
  }
}

testRealGoogleSlidesExtraction();