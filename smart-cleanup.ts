#!/usr/bin/env tsx

/**
 * Smart Object Storage Cleanup
 * Deletes files based on patterns or age
 */

import { Client } from '@replit/object-storage';

const client = new Client();

async function smartCleanup() {
  const args = process.argv.slice(2);
  const pattern = args.find(arg => arg.startsWith('--pattern='))?.split('=')[1];
  const olderThanDays = args.find(arg => arg.startsWith('--older-than='))?.split('=')[1];
  const confirm = args.includes('--confirm');
  
  if (!confirm) {
    console.log('🧹 Smart Object Storage Cleanup');
    console.log('===============================\n');
    console.log('Usage:');
    console.log('  npx tsx smart-cleanup.ts --pattern=test --confirm     # Delete files containing "test"');
    console.log('  npx tsx smart-cleanup.ts --older-than=7 --confirm     # Delete files older than 7 days');
    console.log('  npx tsx smart-cleanup.ts --pattern=thumb --confirm    # Delete thumbnail files');
    console.log('  npx tsx smart-cleanup.ts --pattern=meta --confirm     # Delete metadata files');
    console.log('\n⚠️  Add --confirm to actually delete files (dry run without it)');
    return;
  }
  
  try {
    console.log('📋 Getting list of all files...');
    const result = await client.list();
    
    if (!result.ok) {
      console.error('❌ Error listing files:', result.error);
      return;
    }
    
    const files = result.value || [];
    console.log(`Found ${files.length} total files\n`);
    
    // Filter files based on criteria
    let filesToDelete = files;
    
    if (pattern) {
      filesToDelete = files.filter(file => {
        const key = file.key || file.name || '';
        return key.toLowerCase().includes(pattern.toLowerCase());
      });
      console.log(`Files matching pattern "${pattern}": ${filesToDelete.length}`);
    }
    
    if (olderThanDays) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(olderThanDays));
      
      filesToDelete = filesToDelete.filter(file => {
        if (!file.lastModified) return false;
        const fileDate = new Date(file.lastModified);
        return fileDate < cutoffDate;
      });
      console.log(`Files older than ${olderThanDays} days: ${filesToDelete.length}`);
    }
    
    if (filesToDelete.length === 0) {
      console.log('✨ No files match the criteria!');
      return;
    }
    
    console.log(`\n🗑️  Files to delete (${confirm ? 'ACTUAL' : 'DRY RUN'}):`);
    console.log('================================================');
    
    let deletedCount = 0;
    
    for (const file of filesToDelete) {
      const key = file.key || file.name || 'unknown';
      const date = file.lastModified ? new Date(file.lastModified).toLocaleDateString() : 'Unknown date';
      
      if (confirm) {
        try {
          await client.delete(key);
          console.log(`✅ Deleted: ${key} (${date})`);
          deletedCount++;
        } catch (error) {
          console.error(`❌ Failed to delete ${key}:`, error);
        }
      } else {
        console.log(`[DRY RUN] Would delete: ${key} (${date})`);
        deletedCount++;
      }
    }
    
    console.log(`\n📊 Summary:`);
    console.log(`Files ${confirm ? 'deleted' : 'would be deleted'}: ${deletedCount}`);
    console.log(`Remaining files: ${files.length - deletedCount}`);
    
    if (!confirm) {
      console.log('\n⚠️  This was a dry run. Add --confirm to actually delete files.');
    }
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
  }
}

smartCleanup().catch(console.error);