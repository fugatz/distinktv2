// Test the AI extraction with script examples to verify notes field works
async function testNotesExtraction() {
  try {
    const testBrief = `
    CREATIVE BRIEF - Rob's Citrus Trees Campaign

    BACKGROUND:
    Rob's Citrus Trees is a family-owned nursery specializing in premium citrus trees for Southern California homeowners.

    BUSINESS CHALLENGE:
    Increase awareness among homeowners about the benefits of growing their own citrus trees and position Rob's as the premier source.

    CAMPAIGN OBJECTIVES:
    - Drive foot traffic to nursery locations
    - Educate consumers about citrus tree care
    - Build brand awareness in target markets

    SCRIPT EXAMPLES:
    
    "Tea Service" (:30)
    Open on an elegant backyard tea setting. A woman picks fresh lemons from a beautiful tree, squeezes them into her teacup. Cut to Rob's logo: "Fresh from your backyard."

    "The Big Game" (:30)
    Father and son watching football. Dad gets up during halftime, walks to backyard, picks oranges from tree. Returns with fresh orange juice. Son looks amazed. "Rob's Citrus Trees - Game changing fresh."

    TARGET AUDIENCE:
    Southern California homeowners aged 35-65 with disposable income and interest in gardening/sustainable living.

    TONE AND MANNER:
    Warm, authentic, family-focused. Natural styling with emphasis on the connection between family moments and fresh, homegrown citrus.

    DELIVERABLES:
    - 2 x :30 TV commercials
    - Digital campaign assets
    - Social media content

    BUDGET: $150,000 - $250,000
    TIMELINE: Shoot in March 2025
    LOCATION: Southern California
    `;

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

    const result = await response.json();
    
    console.log('\n=== NOTES FIELD EXTRACTION TEST ===');
    console.log('Notes field extracted:', result.fields?.notes);
    console.log('Notes confidence:', result.fields?.notes?.confidence);
    console.log('Notes confidence score:', result.fields?.notes?.confidenceScore);
    
    if (result.fields?.notes?.value) {
      console.log('\n✅ SUCCESS: Notes field contains script examples:');
      console.log(result.fields.notes.value);
      
      // Check if script examples are captured
      const notesContent = result.fields.notes.value.toLowerCase();
      const hasTeaService = notesContent.includes('tea service');
      const hasBigGame = notesContent.includes('big game');
      
      console.log('\nScript Examples Check:');
      console.log('- Tea Service found:', hasTeaService ? '✅' : '❌');
      console.log('- Big Game found:', hasBigGame ? '✅' : '❌');
      
      if (hasTeaService && hasBigGame) {
        console.log('\n🎉 PERFECT: Both script examples captured in notes field!');
      } else {
        console.log('\n⚠️  PARTIAL: Some script examples may be missing');
      }
    } else {
      console.log('\n❌ ISSUE: Notes field is empty or null');
    }

    console.log('\n=== FULL EXTRACTION RESULT ===');
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error('Test failed:', error);
  }
}

testNotesExtraction();