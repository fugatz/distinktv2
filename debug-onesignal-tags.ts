#!/usr/bin/env tsx

/**
 * Debug OneSignal tag functionality
 * Run with: npx tsx debug-onesignal-tags.ts
 */

import { oneSignalUserManagement } from './server/services/onesignal-user-management';

async function debugOneSignalTags() {
  console.log('🔧 Debugging OneSignal tag functionality');
  console.log('=========================================');
  
  const email = 'gibbin@gmail.com';
  
  try {
    // Test 1: Simple tag update
    console.log('🧪 Test 1: Simple tag update');
    console.log(`📧 Target: ${email}`);
    
    const simpleTags = {
      test_tag: 'debug_test',
      timestamp: new Date().toISOString()
    };
    
    console.log('📋 Simple tags:', simpleTags);
    
    const result1 = await oneSignalUserManagement.updateUserTags(email, simpleTags);
    console.log(`✅ Simple tag update result: ${result1}`);
    console.log('');
    
    // Test 2: Check API configuration
    console.log('🧪 Test 2: API Configuration Check');
    const appId = process.env.ONESIGNAL_APP_ID;
    const restKey = process.env.ONESIGNAL_REST_API_KEY;
    
    console.log(`📱 App ID: ${appId ? appId.substring(0, 8) + '...' : 'MISSING'}`);
    console.log(`🔑 REST Key: ${restKey ? restKey.substring(0, 8) + '...' : 'MISSING'}`);
    console.log('');
    
    // Test 3: Manual API call to investigate the 400 error
    console.log('🧪 Test 3: Manual OneSignal API Call');
    
    if (appId && restKey) {
      const payload = {
        app_id: appId,
        identifier: email,
        device_type: 11, // Email device type
        tags: {
          debug_test: 'manual_api_call',
          debug_timestamp: new Date().toISOString()
        }
      };
      
      console.log('📤 API Payload:', JSON.stringify(payload, null, 2));
      
      const response = await fetch('https://onesignal.com/api/v1/players', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${restKey}`,
        },
        body: JSON.stringify(payload),
      });
      
      console.log(`📥 Response Status: ${response.status} ${response.statusText}`);
      
      const responseText = await response.text();
      console.log('📄 Response Body:', responseText);
      
      if (!response.ok) {
        console.log('❌ API call failed - investigating response');
        
        try {
          const errorData = JSON.parse(responseText);
          console.log('🔍 Error details:', JSON.stringify(errorData, null, 2));
        } catch (e) {
          console.log('🔍 Raw error response:', responseText);
        }
      } else {
        console.log('✅ Manual API call succeeded');
      }
    } else {
      console.log('❌ Missing OneSignal configuration');
    }
    
  } catch (error) {
    console.error('💥 Debug test failed:', error.message);
    console.log('🔍 Full error:', error);
  }
}

// Run the debug test
debugOneSignalTags().then(() => {
  console.log('\n🏁 OneSignal debug test completed');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Debug failed:', error);
  process.exit(1);
});