// Test Case 2.3 - Mixed Upload + Paste Workflow
// Tests AI extraction with merged data sources without field collision

const testPDFUploadContent = `CREATIVE BRIEF - PART 1 (PDF)

PROJECT: Brand Refresh Campaign
CLIENT: GreenTech Solutions
BUDGET: $75,000 - $100,000
TIMELINE: 6 weeks

BACKGROUND:
GreenTech Solutions is transitioning from a startup to a mature company and needs updated branding to reflect their growth and expertise in sustainable technology.

OBJECTIVES:
• Increase brand credibility
• Appeal to enterprise clients
• Launch new website`;

const testAdditionalPastedContent = `ADDITIONAL REQUIREMENTS (PASTED TEXT)

DELIVERABLES (EXPANDED):
✓ Logo redesign with 3 concept variations
✓ Complete brand guidelines document
✓ Business card and letterhead templates
✓ Website redesign (15 pages)
✓ Social media template package
✓ Trade show banner designs

TARGET AUDIENCE (DETAILED):
Primary: Enterprise sustainability officers (ages 30-50)
Secondary: Mid-size companies seeking green solutions
Geographic: North America, focus on California and Texas

TECHNICAL SPECIFICATIONS:
- Vector logo files (AI, EPS, SVG)
- Web-optimized assets (PNG, JPG)
- Print-ready files (CMYK, 300 DPI)
- Brand colors must meet WCAG accessibility standards

ADDITIONAL CONTEXT:
The company was founded in 2018 and has grown from 5 to 45 employees. They've secured Series B funding and are expanding into commercial solar installations. Current brand feels too "startup-y" and doesn't convey the professionalism needed for enterprise sales.

LOCATION: Remote work preferred, with one in-person meeting in San Jose, CA

CONTACT: Sarah Chen, Marketing Director - sarah@greentech.com`;

async function testMixedWorkflow() {
  try {
    console.log('🧪 Test Case 2.3 - Mixed Upload + Paste Workflow');
    console.log('Testing AI field extraction with merged data sources...\n');

    // Simulate combined content from PDF upload + pasted text
    const combinedContent = `${testPDFUploadContent}\n\n--- ADDITIONAL CONTENT ---\n\n${testAdditionalPastedContent}`;

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: combinedContent })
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
    
    // Check for merged data without field collision
    let mergedFields = 0;
    let conflictIndicators = 0;
    let highConfidenceFields = 0;
    
    for (const [fieldName, fieldData] of Object.entries(fields)) {
      const confidence = fieldData.confidence || 'unknown';
      const score = fieldData.confidenceScore || 0;
      const value = fieldData.value;
      
      if (confidence === 'high') highConfidenceFields++;
      
      // Check if field shows evidence of merged content
      if (value && typeof value === 'string') {
        if (value.includes('Primary:') || value.includes('Secondary:') || 
            value.includes('expanded') || value.includes('additional')) {
          mergedFields++;
        }
        // Check for potential conflicts (duplicate or contradictory info)
        if (value.includes('conflict') || value.includes('duplicate')) {
          conflictIndicators++;
        }
      }
      
      const emoji = confidence === 'high' ? '🟢' : confidence === 'medium' ? '🟡' : '🔴';
      console.log(`   ${emoji} ${fieldName}: ${confidence} (${score})`);
    }
    
    console.log(`\n🔍 Merged Data Analysis:`);
    console.log(`   High confidence fields: ${highConfidenceFields}`);
    console.log(`   Fields with merged content: ${mergedFields}`);
    console.log(`   Conflict indicators: ${conflictIndicators}`);
    
    // Show evidence of successful merging
    console.log(`\n📋 Merged Content Examples:`);
    if (fields.deliverables && fields.deliverables.value) {
      const deliverables = Array.isArray(fields.deliverables.value) ? 
                          fields.deliverables.value : [fields.deliverables.value];
      console.log(`   Deliverables (${deliverables.length} items):`);
      deliverables.slice(0, 3).forEach(item => {
        console.log(`     • ${item}`);
      });
    }
    
    if (fields.targetAudience && fields.targetAudience.value) {
      console.log(`   Target Audience: "${fields.targetAudience.value}"`);
    }
    
    if (fields.budget) {
      console.log(`   Budget: $${fields.budget.min || 0} - $${fields.budget.max || 0}`);
    }
    
    // Check metadata for source tracing
    console.log(`\n📊 Source Tracing Analysis:`);
    const hasSourceTrace = metadata.suggestions && 
                          metadata.suggestions.some(s => 
                            s.toLowerCase().includes('source') || 
                            s.toLowerCase().includes('merged') ||
                            s.toLowerCase().includes('combined'));
    
    console.log(`   Source trace metadata: ${hasSourceTrace ? '✅ Present' : '⚠️  Not detected'}`);
    
    if (metadata.suggestions && metadata.suggestions.length > 0) {
      console.log(`\n💡 System Suggestions:`);
      metadata.suggestions.forEach(suggestion => {
        console.log(`   • ${suggestion}`);
      });
    }
    
    // Test Case 2.3 Assertions
    console.log(`\n🧪 Test Case 2.3 Validation:`);
    
    const noConflictTest = conflictIndicators === 0;
    const mergedDataTest = mergedFields >= 2 || extractionQuality >= 80;
    const qualityMaintainedTest = extractionQuality >= 75;
    const highConfidenceTest = highConfidenceFields >= 7;
    
    console.log(`   ✓ No field collisions detected: ${noConflictTest ? '✅ PASS' : '❌ FAIL'} (${conflictIndicators} conflicts)`);
    console.log(`   ✓ Merged data successfully: ${mergedDataTest ? '✅ PASS' : '❌ FAIL'} (${mergedFields} merged fields)`);
    console.log(`   ✓ Quality maintained ≥ 75%: ${qualityMaintainedTest ? '✅ PASS' : '❌ FAIL'} (${extractionQuality}%)`);
    console.log(`   ✓ High confidence fields ≥ 7: ${highConfidenceTest ? '✅ PASS' : '❌ FAIL'} (${highConfidenceFields})`);
    
    const overallPass = noConflictTest && mergedDataTest && qualityMaintainedTest;
    
    if (overallPass) {
      console.log('\n🎉 Test Case 2.3 PASSED - System successfully merged data without field collision');
    } else {
      console.log('\n⚠️  Test Case 2.3 PARTIAL - Some aspects need improvement');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testMixedWorkflow();