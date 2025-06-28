// Test Case 1.2 - Word Doc with Minimal Content
// Tests AI extraction with sparse brief content to validate missing field detection

const testBriefMinimal = `CREATIVE BRIEF

Client: StartupCo
Project: New product video
Budget: TBD`;

async function testMinimalContentExtraction() {
  try {
    console.log('🧪 Test Case 1.2 - Word Doc with Minimal Content');
    console.log('Testing AI field extraction with sparse brief content...\n');

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: testBriefMinimal })
    });

    if (!response.ok) {
      console.error('❌ Request failed:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      return;
    }

    const data = await response.json();
    console.log('✅ Response received successfully');

    // Analyze extraction results
    const fields = data.fields || {};
    const metadata = data.metadata || {};
    
    const fieldsExtracted = Object.keys(fields).length;
    const missingFieldsCount = metadata.missingFields ? metadata.missingFields.length : 0;
    const extractionQuality = metadata.extractionQuality || 0;
    
    console.log('📊 Extraction Results:');
    console.log(`   Fields extracted: ${fieldsExtracted}`);
    console.log(`   Missing fields: ${missingFieldsCount}`);
    console.log(`   Extraction quality: ${extractionQuality}%`);
    
    // Show field confidence levels
    let highConfidenceFields = 0;
    let lowConfidenceFields = 0;
    
    for (const [fieldName, fieldData] of Object.entries(fields)) {
      const confidence = fieldData.confidence || 'unknown';
      const score = fieldData.confidenceScore || 0;
      
      if (confidence === 'high') highConfidenceFields++;
      if (confidence === 'low') lowConfidenceFields++;
      
      const emoji = confidence === 'high' ? '🟢' : confidence === 'medium' ? '🟡' : '🔴';
      console.log(`   ${emoji} ${fieldName}: ${confidence} (${score})`);
    }
    
    console.log(`\n🔍 Quality Analysis:`);
    console.log(`   High confidence fields: ${highConfidenceFields}`);
    console.log(`   Low confidence fields: ${lowConfidenceFields}`);
    
    if (metadata.missingFields && metadata.missingFields.length > 0) {
      console.log(`\n⚠️  Missing Fields Detected:`);
      metadata.missingFields.forEach(field => {
        console.log(`   • ${field}`);
      });
    }
    
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      console.log(`\n💡 Suggestions:`);
      metadata.suggestions.forEach(suggestion => {
        console.log(`   • ${suggestion}`);
      });
    }
    
    // Test Case 1.2 Assertions
    console.log(`\n🧪 Test Case 1.2 Validation:`);
    
    const missingFieldsTest = missingFieldsCount >= 3;
    const qualityTest = extractionQuality < 70;
    
    console.log(`   ✓ Missing fields >= 3: ${missingFieldsTest ? '✅ PASS' : '❌ FAIL'} (${missingFieldsCount})`);
    console.log(`   ✓ Extraction quality < 70%: ${qualityTest ? '✅ PASS' : '❌ FAIL'} (${extractionQuality}%)`);
    
    if (missingFieldsTest && qualityTest) {
      console.log('\n🎉 Test Case 1.2 PASSED - System correctly detected sparse content and low quality');
    } else {
      console.log('\n❌ Test Case 1.2 FAILED - System did not properly handle minimal content');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testMinimalContentExtraction();