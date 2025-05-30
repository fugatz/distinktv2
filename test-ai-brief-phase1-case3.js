// Test Case 1.3 - Non-Parseable File (Image Only)
// Tests AI extraction with image-only content to validate fallback handling

const testImageOnlyContent = `[This appears to be a scanned document with no readable text - image content only]`;

async function testImageOnlyExtraction() {
  try {
    console.log('🧪 Test Case 1.3 - Non-Parseable File (Image Only)');
    console.log('Testing AI field extraction with image-only content...\n');

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: testImageOnlyContent })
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
    const extractionQuality = metadata.extractionQuality || 0;
    const documentMode = metadata.documentMode || 'unknown';
    
    console.log('📊 Extraction Results:');
    console.log(`   Fields extracted: ${fieldsExtracted}`);
    console.log(`   Document mode: ${documentMode}`);
    console.log(`   Extraction quality: ${extractionQuality}%`);
    
    // Check for fallback message
    let fallbackMessage = '';
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      fallbackMessage = metadata.suggestions.find(s => 
        s.toLowerCase().includes('image') || 
        s.toLowerCase().includes('ocr') || 
        s.toLowerCase().includes('manual')
      ) || '';
    }
    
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
    console.log(`   Document mode: ${documentMode}`);
    
    if (metadata.missingFields && metadata.missingFields.length > 0) {
      console.log(`\n⚠️  Missing Fields Detected: ${metadata.missingFields.length}`);
    }
    
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      console.log(`\n💡 System Suggestions:`);
      metadata.suggestions.forEach(suggestion => {
        console.log(`   • ${suggestion}`);
      });
    }
    
    // Test Case 1.3 Assertions
    console.log(`\n🧪 Test Case 1.3 Validation:`);
    
    const imageModeTest = documentMode === 'image-heavy';
    const lowQualityTest = extractionQuality < 50;
    const fallbackTest = fallbackMessage.length > 0 || 
                        (metadata.suggestions && metadata.suggestions.some(s => 
                          s.toLowerCase().includes('image') || 
                          s.toLowerCase().includes('ocr') || 
                          s.toLowerCase().includes('manual')
                        ));
    
    console.log(`   ✓ Document mode image-heavy: ${imageModeTest ? '✅ PASS' : '⚠️  CHECK'} (${documentMode})`);
    console.log(`   ✓ Very low extraction quality: ${lowQualityTest ? '✅ PASS' : '⚠️  CHECK'} (${extractionQuality}%)`);
    console.log(`   ✓ Fallback suggestion provided: ${fallbackTest ? '✅ PASS' : '❌ FAIL'}`);
    
    if (fallbackTest) {
      console.log('\n🎉 Test Case 1.3 PASSED - System provided appropriate fallback handling');
    } else {
      console.log('\n❌ Test Case 1.3 FAILED - System did not provide proper fallback message');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testImageOnlyExtraction();