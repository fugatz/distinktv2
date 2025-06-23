#!/usr/bin/env node

console.log('Testing BoldSign embedded signing workflow with Chris Gibbin...');

async function testWithChris() {
  try {
    const response = await fetch('http://localhost:5000/api/boldsign/test-embedded-signing', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Chris Gibbin',
        email: 'gibbin@somethingmassive.com'
      })
    });

    const result = await response.json();

    if (result.success && result.sendUrl) {
      console.log('✅ SUCCESS! Embedded signing URL generated:');
      console.log('URL:', result.sendUrl);
      console.log('Document ID:', result.documentId);
      console.log('\n🎯 Ready for production use!');
      console.log('This URL can be loaded in an iframe for embedded signing.');
    } else {
      console.log('❌ Failed:', result.error);
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testWithChris();