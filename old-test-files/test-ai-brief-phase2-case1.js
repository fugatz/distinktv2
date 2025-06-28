// Test Case 2.1 - Google Slides Link
// Tests AI extraction with Google Slides content to validate image-heavy mode detection

const testGoogleSlidesContent = `Google Slides Link: https://docs.google.com/presentation/d/1example123/edit#slide=id.p

Slide 1: Project Overview
[Visual brand board with colors and typography]

Slide 2: Campaign Goals
• Increase brand awareness by 40%
• Drive traffic to new product page
• Generate 500+ leads in Q1

Slide 3: Target Demographics
[Infographic showing age groups 25-45, urban professionals]

Slide 4: Creative Direction
[Mood board with lifestyle imagery]

Slide 5: Budget Breakdown
[Pie chart showing allocation across channels]`;

async function testGoogleSlidesExtraction() {
  try {
    console.log('🧪 Test Case 2.1 - Google Slides Link');
    console.log('Testing AI field extraction with Google Slides content...\n');

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: testGoogleSlidesContent })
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
    
    // Check confidence levels for text fields
    let highConfidenceFields = 0;
    let mediumConfidenceFields = 0;
    let lowConfidenceFields = 0;
    
    const textFields = ['title', 'description', 'background', 'businessChallenge', 'campaignObjectives'];
    let textFieldLowConfidence = 0;
    
    for (const [fieldName, fieldData] of Object.entries(fields)) {
      const confidence = fieldData.confidence || 'unknown';
      const score = fieldData.confidenceScore || 0;
      
      if (confidence === 'high') highConfidenceFields++;
      if (confidence === 'medium') mediumConfidenceFields++;
      if (confidence === 'low') lowConfidenceFields++;
      
      // Check if text fields have low confidence
      if (textFields.includes(fieldName) && confidence === 'low') {
        textFieldLowConfidence++;
      }
      
      const emoji = confidence === 'high' ? '🟢' : confidence === 'medium' ? '🟡' : '🔴';
      console.log(`   ${emoji} ${fieldName}: ${confidence} (${score})`);
    }
    
    console.log(`\n🔍 Quality Analysis:`);
    console.log(`   High confidence fields: ${highConfidenceFields}`);
    console.log(`   Medium confidence fields: ${mediumConfidenceFields}`);
    console.log(`   Low confidence fields: ${lowConfidenceFields}`);
    console.log(`   Text fields with low confidence: ${textFieldLowConfidence}/${textFields.length}`);
    
    // Check for fallback suggestions
    let fallbackSuggestion = false;
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      console.log(`\n💡 System Suggestions:`);
      metadata.suggestions.forEach(suggestion => {
        console.log(`   • ${suggestion}`);
        if (suggestion.toLowerCase().includes('visual') || 
            suggestion.toLowerCase().includes('image') || 
            suggestion.toLowerCase().includes('slide')) {
          fallbackSuggestion = true;
        }
      });
    }
    
    if (metadata.missingFields && metadata.missingFields.length > 0) {
      console.log(`\n⚠️  Missing Fields: ${metadata.missingFields.length}`);
    }
    
    // Test Case 2.1 Assertions
    console.log(`\n🧪 Test Case 2.1 Validation:`);
    
    const imageModeTest = documentMode === 'image-heavy' || documentMode === 'mixed';
    const lowTextConfidenceTest = textFieldLowConfidence >= 2; // At least 2 text fields should have low confidence
    const fallbackTest = fallbackSuggestion || 
                        (metadata.suggestions && metadata.suggestions.length > 0);
    
    console.log(`   ✓ Document mode image-heavy/mixed: ${imageModeTest ? '✅ PASS' : '⚠️  CHECK'} (${documentMode})`);
    console.log(`   ✓ Low confidence on text fields: ${lowTextConfidenceTest ? '✅ PASS' : '⚠️  CHECK'} (${textFieldLowConfidence}/${textFields.length})`);
    console.log(`   ✓ Fallback suggestion shown: ${fallbackTest ? '✅ PASS' : '❌ FAIL'}`);
    
    if (imageModeTest && fallbackTest) {
      console.log('\n🎉 Test Case 2.1 PASSED - System correctly handled Google Slides content');
    } else {
      console.log('\n⚠️  Test Case 2.1 PARTIAL - Some aspects need improvement');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testGoogleSlidesExtraction();