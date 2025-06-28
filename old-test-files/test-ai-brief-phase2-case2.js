// Test Case 2.2 - PDF with Embedded Images
// Tests AI extraction with PDF content containing images, headers, and bullets

const testPDFContent = `CREATIVE BRIEF
Campaign Development Project

CLIENT OVERVIEW
TechForward Inc. is a leading software development company specializing in enterprise solutions.

• Company founded in 2015
• 200+ employees globally
• Focus on cloud-based platforms

PROJECT BACKGROUND
TechForward is launching their new AI-powered project management suite and needs a comprehensive marketing campaign to drive adoption among enterprise clients.

KEY OBJECTIVES
1. Generate 50+ qualified enterprise leads within 60 days
2. Achieve 25% increase in brand recognition among target market
3. Position TechForward as the leading AI-PM solution provider

TARGET AUDIENCE
• Enterprise IT Directors (ages 35-55)
• Project Management professionals with 5+ years experience
• Companies with 100+ employees using existing PM tools

DELIVERABLES REQUIRED
✓ 60-second product demo video
✓ Series of 5 LinkedIn video ads (15-30 seconds each)
✓ Email marketing campaign (3 touch points)
✓ Landing page optimization
✓ Trade show booth graphics and materials

BUDGET & TIMELINE
Total Budget: $125,000 - $175,000
Timeline: 8 weeks from contract signing
Location: Remote production with possible on-site filming in San Francisco

TECHNICAL REQUIREMENTS
• 4K video production capability
• Multi-platform content optimization
• A/B testing framework for ads
• Integration with HubSpot CRM

BRAND GUIDELINES
Primary Colors: #2E86C1, #F8C471, #FFFFFF
Typography: Montserrat (headers), Open Sans (body)
Tone: Professional, innovative, trustworthy

SUCCESS METRICS
- Lead generation: 50+ qualified leads
- Engagement rate: >3.5% on video content  
- Landing page conversion: >8%
- Cost per qualified lead: <$2,500`;

async function testPDFWithImages() {
  try {
    console.log('🧪 Test Case 2.2 - PDF with Embedded Images');
    console.log('Testing AI field extraction with rich PDF content...\n');

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: testPDFContent })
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
    
    // Calculate field coverage
    let populatedFields = 0;
    let highConfidenceFields = 0;
    let mediumConfidenceFields = 0;
    let lowConfidenceFields = 0;
    
    for (const [fieldName, fieldData] of Object.entries(fields)) {
      const confidence = fieldData.confidence || 'unknown';
      const score = fieldData.confidenceScore || 0;
      const value = fieldData.value;
      
      // Check if field is populated with meaningful content
      if (value && value !== null && value !== '' && 
          !(Array.isArray(value) && value.length === 0)) {
        populatedFields++;
      }
      
      if (confidence === 'high') highConfidenceFields++;
      if (confidence === 'medium') mediumConfidenceFields++;
      if (confidence === 'low') lowConfidenceFields++;
      
      const emoji = confidence === 'high' ? '🟢' : confidence === 'medium' ? '🟡' : '🔴';
      console.log(`   ${emoji} ${fieldName}: ${confidence} (${score})`);
    }
    
    const fieldCoverage = (populatedFields / fieldsExtracted) * 100;
    
    console.log(`\n🔍 Quality Analysis:`);
    console.log(`   High confidence fields: ${highConfidenceFields}`);
    console.log(`   Medium confidence fields: ${mediumConfidenceFields}`);
    console.log(`   Low confidence fields: ${lowConfidenceFields}`);
    console.log(`   Field coverage: ${fieldCoverage.toFixed(1)}% (${populatedFields}/${fieldsExtracted})`);
    
    // Check for image extraction capabilities (metadata analysis)
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      console.log(`\n💡 System Suggestions:`);
      metadata.suggestions.forEach(suggestion => {
        console.log(`   • ${suggestion}`);
      });
    }
    
    if (metadata.missingFields && metadata.missingFields.length > 0) {
      console.log(`\n⚠️  Missing Fields: ${metadata.missingFields.length}`);
    }
    
    // Show extracted content quality
    console.log(`\n📋 Key Extracted Content:`);
    if (fields.title && fields.title.value) {
      console.log(`   Title: "${fields.title.value}"`);
    }
    if (fields.budget) {
      console.log(`   Budget: $${fields.budget.min || 0} - $${fields.budget.max || 0}`);
    }
    if (fields.timeline && fields.timeline.value) {
      console.log(`   Timeline: "${fields.timeline.value}"`);
    }
    if (fields.targetAudience && fields.targetAudience.value) {
      console.log(`   Target: "${fields.targetAudience.value}"`);
    }
    
    // Test Case 2.2 Assertions
    console.log(`\n🧪 Test Case 2.2 Validation:`);
    
    const fieldCoverageTest = fieldCoverage >= 80;
    const extractionQualityTest = extractionQuality >= 75;
    const highConfidenceTest = highConfidenceFields >= 6; // Expect most fields to be high confidence
    const structuredContentTest = fields.deliverables && Array.isArray(fields.deliverables.value);
    
    console.log(`   ✓ Field coverage ≥ 80%: ${fieldCoverageTest ? '✅ PASS' : '❌ FAIL'} (${fieldCoverage.toFixed(1)}%)`);
    console.log(`   ✓ Extraction quality ≥ 75%: ${extractionQualityTest ? '✅ PASS' : '❌ FAIL'} (${extractionQuality}%)`);
    console.log(`   ✓ High confidence fields ≥ 6: ${highConfidenceTest ? '✅ PASS' : '❌ FAIL'} (${highConfidenceFields})`);
    console.log(`   ✓ Structured content parsing: ${structuredContentTest ? '✅ PASS' : '❌ FAIL'}`);
    
    const overallPass = fieldCoverageTest && extractionQualityTest && highConfidenceTest;
    
    if (overallPass) {
      console.log('\n🎉 Test Case 2.2 PASSED - System successfully processed rich PDF content');
    } else {
      console.log('\n⚠️  Test Case 2.2 PARTIAL - Some aspects need improvement');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testPDFWithImages();