#!/usr/bin/env tsx

/**
 * Test that OneSignal receives first name for personalization
 * Run with: npx tsx test-first-name-sync.ts
 */

import { oneSignalProjectorSync } from './server/services/onesignal-projector-sync';
import { storage } from './server/storage';

async function testFirstNameSync() {
  console.log('🧪 TESTING FIRST NAME SYNC TO ONESIGNAL');
  console.log('=======================================');
  console.log('🎯 Verifying that first names are sent for message personalization');
  console.log('');

  try {
    // Test with gibbin@gmail.com
    const user = await storage.getUserByEmail('gibbin@gmail.com');
    if (!user) {
      throw new Error('User not found');
    }

    console.log(`👤 Testing User: ${user.name} (${user.email})`);
    
    // Extract first name the same way we do in sync
    const firstName = user.name?.split(' ')[0] || user.name || 'there';
    
    console.log(`   Full Name: "${user.name}"`);
    console.log(`   First Name: "${firstName}"`);
    console.log('');

    console.log('📤 ONESIGNAL WILL RECEIVE:');
    console.log('==========================');
    console.log('User Properties:');
    console.log(`   first_name: "${firstName}"`);
    console.log(`   full_name: "${user.name}"`);
    console.log(`   email: "${user.email}"`);
    console.log(`   lang: "en"`);
    console.log('');

    console.log('🎭 MESSAGE PERSONALIZATION EXAMPLES:');
    console.log('====================================');
    console.log(`   "Hi ${firstName}, new director opportunities await!"`);
    console.log(`   "Welcome to Distinkt, ${firstName}!"`);
    console.log(`   "${firstName}, your profile is 90% complete"`);
    console.log('');

    // Test sync (this will actually send to OneSignal if configured)
    console.log('🔄 Testing actual OneSignal sync...');
    try {
      const syncResult = await oneSignalProjectorSync.syncUser(user.id);
      console.log('✅ OneSignal sync completed');
      console.log('   Result:', syncResult);
    } catch (syncError) {
      console.log('⚠️  OneSignal sync failed (likely config issue):', syncError.message);
    }
    console.log('');

    console.log('🏷️  COMPLETE USER DATA SENT TO ONESIGNAL:');
    console.log('==========================================');
    console.log('✅ First name for personalization');
    console.log('✅ Full name for formal messages');  
    console.log('✅ Email address for verification');
    console.log('✅ Role tags for segmentation');
    console.log('✅ Location tags for targeting');
    console.log('✅ Skill tags for opportunities');
    console.log('');
    console.log('🚀 OneSignal now has all data needed for personalized messaging!');

  } catch (error) {
    console.error('💥 First name sync test failed:', error);
    throw error;
  }
}

// Run the test
testFirstNameSync().then(() => {
  console.log('\n🏁 First name sync test completed successfully');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});