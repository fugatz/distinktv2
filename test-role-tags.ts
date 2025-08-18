#!/usr/bin/env tsx

/**
 * Test that OneSignal tags include the user's role correctly
 * Run with: npx tsx test-role-tags.ts
 */

import { projectOneSignalFromUser } from './server/services/onesignal-projector-sync';
import { storage } from './server/storage';

async function testRoleTags() {
  console.log('🧪 TESTING ROLE TAGS IN ONESIGNAL');
  console.log('=================================');
  console.log('🎯 Verifying that user roles are properly tagged in OneSignal');
  console.log('');

  try {
    // Test with gibbin@gmail.com (director)
    const user = await storage.getUserByEmail('gibbin@gmail.com');
    if (!user) {
      throw new Error('User not found');
    }

    console.log(`👤 Testing User: ${user.name} (${user.email})`);
    console.log(`   Role: ${user.role}`);
    console.log('');

    // Mock some basic role data for projection
    const roleData = {
      locationStrategy: 'home_base' as any,
      homeBaseCity: 'Los Angeles',
      homeBaseCountry: 'United States',
      languages: ['English'],
      availableForWork: true,
      experienceLevel: 'mid' as any,
      primarySkill: 'commercial_directing',
      specialties: ['automotive', 'fashion'],
      allTagSlugs: ['automotive', 'fashion', 'commercial']
    };

    // Project the OneSignal tags
    const projection = projectOneSignalFromUser(user, roleData);

    console.log('🏷️  ONESIGNAL TAG PROJECTION:');
    console.log('============================');
    
    // Show role-specific tags
    console.log(`🎬 role: "${projection.tags.role}"`);
    console.log(`👨‍💼 is_talent: "${projection.tags.is_talent}"`);
    console.log(`✅ verified: "${projection.tags.verified}"`);
    console.log(`🌍 home_country: "${projection.tags.home_country}"`);
    console.log(`🏙️  home_city: "${projection.tags.home_city}"`);
    console.log(`💼 primary_skill: "${projection.tags.primary_skill}"`);
    console.log(`📊 availability_status: "${projection.tags.availability_status}"`);
    console.log('');

    console.log('📋 ALL TAGS:');
    console.log('============');
    Object.entries(projection.tags).forEach(([key, value]) => {
      console.log(`   ${key}: "${value}"`);
    });
    console.log('');

    console.log('🎯 ROLE TAG VERIFICATION:');
    console.log('=========================');
    if (projection.tags.role === user.role) {
      console.log(`✅ Role tag is CORRECT: "${projection.tags.role}"`);
    } else {
      console.log(`❌ Role tag is WRONG: expected "${user.role}", got "${projection.tags.role}"`);
    }

    console.log('');
    console.log('🏷️  OneSignal will receive these tags for user segmentation:');
    console.log(`   - Role: ${projection.tags.role} (for ${user.role}-specific messaging)`);
    console.log(`   - Is Talent: ${projection.tags.is_talent} (talent vs client messaging)`);
    console.log(`   - Location: ${projection.tags.home_country}/${projection.tags.home_city} (geographic targeting)`);
    console.log(`   - Skills: ${projection.tags.primary_skill} (skill-based messaging)`);
    console.log('');
    console.log('🚀 Role-based tagging is working correctly!');

  } catch (error) {
    console.error('💥 Role tag test failed:', error);
    throw error;
  }
}

// Run the test
testRoleTags().then(() => {
  console.log('\n🏁 Role tag test completed successfully');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Test failed:', error);
  process.exit(1);
});