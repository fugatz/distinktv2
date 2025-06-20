#!/usr/bin/env node

/**
 * Dual Template BoldSign Integration Test
 * Tests both creator and talent agreement creation
 */

import fetch from 'node-fetch';

async function testDualTemplateBoldSign() {
  console.log('🧪 Testing Dual Template BoldSign Integration');
  console.log('============================================================');
  console.log('Testing both creator and talent agreement creation...\n');

  const baseUrl = 'http://localhost:5000';
  const timestamp = Date.now();

  // Test data
  const creatorData = {
    name: 'Test Creator User',
    email: `test-creator-${timestamp}@example.com`
  };

  const talentData = {
    name: 'Test Talent User', 
    email: `test-talent-${timestamp}@example.com`
  };

  try {
    console.log('📋 Testing Creator Agreement Creation...');
    const creatorResponse = await fetch(`${baseUrl}/api/boldsign/creator-agreement`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(creatorData)
    });

    const creatorResult = await creatorResponse.json();
    
    if (creatorResponse.ok && creatorResult.success) {
      console.log('✅ Creator agreement created successfully!');
      console.log(`   Document ID: ${creatorResult.documentId}`);
      console.log(`   Signing URL: ${creatorResult.embeddedSigningUrl ? 'Generated' : 'Not provided'}`);
    } else {
      console.log('❌ Creator agreement creation failed');
      console.log(`   Status: ${creatorResponse.status}`);
      console.log(`   Error: ${creatorResult.message || 'Unknown error'}`);
      if (creatorResult.error) {
        console.log(`   Details: ${creatorResult.error}`);
      }
    }

    console.log('\n📋 Testing Talent Agreement Creation...');
    const talentResponse = await fetch(`${baseUrl}/api/boldsign/talent-agreement`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(talentData)
    });

    const talentResult = await talentResponse.json();
    
    if (talentResponse.ok && talentResult.success) {
      console.log('✅ Talent agreement created successfully!');
      console.log(`   Document ID: ${talentResult.documentId}`);
      console.log(`   Signing URL: ${talentResult.embeddedSigningUrl ? 'Generated' : 'Not provided'}`);
    } else {
      console.log('❌ Talent agreement creation failed');
      console.log(`   Status: ${talentResponse.status}`);
      console.log(`   Error: ${talentResult.message || 'Unknown error'}`);
      if (talentResult.error) {
        console.log(`   Details: ${talentResult.error}`);
      }
    }

    console.log('\n============================================================');
    console.log('TEST RESULTS:');
    console.log(`Creator Agreement: ${creatorResult.success ? '✅ PASSED' : '❌ FAILED'}`);
    console.log(`Talent Agreement: ${talentResult.success ? '✅ PASSED' : '❌ FAILED'}`);
    
    if (!creatorResult.success || !talentResult.success) {
      console.log('\n⚠️ Template Configuration Required:');
      console.log('Set these environment variables in your BoldSign dashboard:');
      console.log('BOLDSIGN_CREATOR_TEMPLATE_ID=your_creator_template_id');
      console.log('BOLDSIGN_TALENT_TEMPLATE_ID=your_talent_template_id');
    } else {
      console.log('\n🎉 Both templates working perfectly!');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.log('\n💡 Make sure the server is running on port 5000');
  }
}

// Run the test
testDualTemplateBoldSign().catch(console.error);