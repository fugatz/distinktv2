#!/usr/bin/env tsx

/**
 * Bulk Object Storage Cleanup
 * WARNING: This will delete ALL files in Object Storage
 * Use with extreme caution!
 */

import { Client } from '@replit/object-storage';

const client = new Client();

async function bulkCleanup() {
  console.log('🚨 BULK CLEANUP - This will delete ALL Object Storage files!');
  
  // Check for confirmation
  const args = process.argv.slice(2);
  if (!args.includes('--confirm')) {
    console.log('\n❌ This is a destructive operation!');
    console.log('To proceed, run: npx tsx bulk-cleanup.ts --confirm');
    console.log('\n⚠️  This will permanently delete ALL files from Object Storage.');
    return;
  }
  
  try {
    console.log('\n📋 Getting list of all files...');
    const result = await client.list();
    
    if (!result.ok) {
      console.error('❌ Error listing files:', result.error);
      return;
    }
    
    const files = result.value || [];
    console.log(`Found ${files.length} files to delete\n`);
    
    if (files.length === 0) {
      console.log('✨ No files to delete!');
      return;
    }
    
    // Delete files in batches for better performance
    const batchSize = 10;
    let deletedCount = 0;
    
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      
      console.log(`\n🔄 Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(files.length/batchSize)}`);
      
      const deletePromises = batch.map(async (file) => {
        try {
          const key = file.key || file.name || `unknown-${i}`;
          await client.delete(key);
          console.log(`✅ Deleted: ${key}`);
          return true;
        } catch (error) {
          const key = file.key || file.name || `unknown-${i}`;
          console.error(`❌ Failed to delete ${key}:`, error);
          return false;
        }
      });
      
      const results = await Promise.allSettled(deletePromises);
      deletedCount += results.filter(r => r.status === 'fulfilled' && r.value).length;
      
      // Small delay between batches
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n🎉 Cleanup complete!`);
    console.log(`Successfully deleted: ${deletedCount}/${files.length} files`);
    
    if (deletedCount < files.length) {
      console.log(`⚠️  ${files.length - deletedCount} files could not be deleted`);
    }
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  }
}

bulkCleanup().catch(console.error);