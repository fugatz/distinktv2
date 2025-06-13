import fetch from 'node-fetch';

async function testNotesFieldExtraction() {
  console.log('🧪 Testing Notes Field AI Extraction...\n');

  const testBrief = `
CREATIVE BRIEF - CITRUS GROVE COMMERCIAL

PROJECT: Rob's Citrus Trees Spring Campaign
CLIENT: Rob's Citrus Trees
BUDGET: $150,000 - $250,000
TIMELINE: Shoot in March 2025
LOCATION: Southern California

BACKGROUND:
Rob's Citrus Trees is a family-owned nursery specializing in premium citrus varieties. They want to showcase their spring collection with authentic, warm storytelling.

CREATIVE DIRECTION:
We need warm, authentic content that captures the family heritage and quality of Rob's citrus trees.

SCRIPT EXAMPLES:
1. Tea Service (:30) - A grandmother serves fresh lemonade made from Rob's lemons to her grandchildren in a sun-dappled garden
2. The Big Game (:30) - Friends gather for a backyard barbecue, mixing fresh cocktails with Rob's oranges and limes
3. Morning Ritual (:15) - A quiet moment showing someone picking fresh grapefruit for breakfast

DELIVERABLES:
- 3 x :30 TV spots
- 6 x :15 social media versions
- Behind-the-scenes content
- Photography for print campaigns

TARGET AUDIENCE:
Home gardening enthusiasts, families with outdoor spaces, ages 35-65, household income $60K+
`;

  try {
    console.log('📤 Sending test brief to AI extraction endpoint...');
    
    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: testBrief,
        uploadMethod: 'text'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    console.log('✅ Response received successfully!\n');
    
    // Check if notes field was extracted
    console.log('🔍 NOTES FIELD EXTRACTION TEST:');
    console.log('================================');
    
    if (data.fields?.notes?.value) {
      console.log('✅ Notes field extracted successfully!');
      console.log('📝 Extracted notes content:');
      console.log('----------------------------');
      console.log(data.fields.notes.value);
      console.log('----------------------------');
      console.log(`🎯 Confidence: ${data.fields.notes.confidence} (${data.fields.notes.confidenceScore})`);
      
      // Check if script examples are captured
      const notesContent = data.fields.notes.value.toLowerCase();
      const hasTeaService = notesContent.includes('tea service');
      const hasBigGame = notesContent.includes('big game');
      const hasMorningRitual = notesContent.includes('morning ritual');
      
      console.log('\n🎬 Script Examples Detection:');
      console.log(`   Tea Service (:30): ${hasTeaService ? '✅ Found' : '❌ Missing'}`);
      console.log(`   The Big Game (:30): ${hasBigGame ? '✅ Found' : '❌ Missing'}`);
      console.log(`   Morning Ritual (:15): ${hasMorningRitual ? '✅ Found' : '❌ Missing'}`);
      
      if (hasTeaService && hasBigGame && hasMorningRitual) {
        console.log('\n🎉 SUCCESS: All script examples captured in notes field!');
      } else {
        console.log('\n⚠️  WARNING: Some script examples missing from notes field');
      }
    } else {
      console.log('❌ Notes field not extracted or empty');
      console.log('📋 Available fields:', Object.keys(data.fields || {}));
    }
    
    // Show other extracted fields for context
    console.log('\n📊 Other Extracted Fields:');
    console.log('==========================');
    if (data.fields?.title?.value) {
      console.log(`Title: ${data.fields.title.value}`);
    }
    if (data.fields?.briefSummary?.value) {
      console.log(`Brief Summary: ${data.fields.briefSummary.value}`);
    }
    if (data.fields?.budget?.value) {
      console.log(`Budget: $${data.fields.budget.value.min} - $${data.fields.budget.value.max}`);
    }
    if (data.fields?.deliverables?.value) {
      console.log(`Deliverables: ${data.fields.deliverables.value.join(', ')}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response text:', await error.response.text());
    }
  }
}

// Run the test
testNotesFieldExtraction();