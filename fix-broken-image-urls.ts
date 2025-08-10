#!/usr/bin/env tsx
// Migration script to fix broken filesystem image URLs
// This script updates users with broken `/uploads/photos/` URLs to indicate they need re-upload

import { storage } from './server/storage.js';

async function fixBrokenImageUrls() {
  console.log('🔧 Starting broken image URL cleanup...');
  
  try {
    // Get all users with filesystem image URLs that will break after deployment
    const users = await storage.getAllUsers();
    const usersWithBrokenUrls = users.filter(user => 
      user.profileImageUrl && (
        user.profileImageUrl.includes('/uploads/photos/') ||
        user.profileImageUrl.includes('directors-') ||
        user.profileImageUrl.includes('photographers-') ||
        user.profileImageUrl.includes('editors-')
      )
    );

    console.log(`📋 Found ${usersWithBrokenUrls.length} users with broken filesystem image URLs`);

    if (usersWithBrokenUrls.length === 0) {
      console.log('✅ No broken image URLs found - all users have persistent URLs or no image');
      return;
    }

    // Option 1: Clear broken URLs (users will see empty avatar and can re-upload)
    console.log('🧹 Clearing broken filesystem URLs (users will need to re-upload)...');
    
    let fixed = 0;
    for (const user of usersWithBrokenUrls) {
      try {
        console.log(`  📝 Clearing broken URL for ${user.email}: ${user.profileImageUrl}`);
        
        await storage.updateUser(user.id, {
          profileImageUrl: null // Clear the broken URL
        });
        
        fixed++;
      } catch (error) {
        console.error(`❌ Failed to fix user ${user.id}:`, error);
      }
    }

    console.log(`✅ Successfully cleared ${fixed} broken image URLs`);
    console.log('📌 Users with cleared URLs will see empty avatars and can re-upload with persistent storage');

    // Show summary
    console.log('\n📊 SUMMARY:');
    console.log(`  • Total users checked: ${users.length}`);
    console.log(`  • Users with broken URLs: ${usersWithBrokenUrls.length}`);
    console.log(`  • URLs cleared: ${fixed}`);
    console.log('\n🚀 After this cleanup, all new uploads will use persistent Object Storage!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
fixBrokenImageUrls()
  .then(() => {
    console.log('✅ Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  });