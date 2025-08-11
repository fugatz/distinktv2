#!/usr/bin/env tsx

/**
 * Simple Object Storage Cleanup Tool
 * Run with: npx tsx simple-cleanup.ts
 */

import { Client } from '@replit/object-storage';

const client = new Client();

async function listFiles() {
  console.log('📂 Listing all Object Storage files...\n');
  
  try {
    const result = await client.list();
    
    if (!result.ok) {
      console.error('❌ Error listing files:', result.error);
      return;
    }
    
    const files = result.value || [];
    console.log(`Found ${files.length} files:\n`);
    
    files.forEach((file, index) => {
      const key = file.key || file.name || `file-${index}`;
      const size = file.size ? formatBytes(file.size) : 'Unknown size';
      const date = file.lastModified ? new Date(file.lastModified).toLocaleDateString() : 'Unknown date';
      console.log(`${index + 1}. ${key} - ${size} - ${date}`);
    });
    
    if (files.length > 0) {
      console.log('\n🗑️  To delete files, run:');
      console.log('npx tsx simple-cleanup.ts delete <filename>');
      console.log('\nOr to delete all files:');
      console.log('npx tsx simple-cleanup.ts deleteall');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

async function deleteFile(filename: string) {
  console.log(`🗑️  Deleting file: ${filename}`);
  
  try {
    await client.delete(filename);
    console.log(`✅ Successfully deleted: ${filename}`);
  } catch (error) {
    console.error(`❌ Error deleting ${filename}:`, error);
  }
}

async function deleteAllFiles() {
  console.log('⚠️  This will delete ALL files in Object Storage!');
  console.log('Type "yes" to confirm or anything else to cancel:');
  
  // Simple confirmation without readline
  const confirmArgs = process.argv.slice(3);
  if (!confirmArgs.includes('--confirm')) {
    console.log('❌ Please add --confirm to actually delete all files:');
    console.log('npx tsx simple-cleanup.ts deleteall --confirm');
    return;
  }
  
  try {
    const result = await client.list();
    
    if (!result.ok) {
      console.error('❌ Error listing files:', result.error);
      return;
    }
    
    const files = result.value || [];
    console.log(`Found ${files.length} files to delete...\n`);
    
    for (const file of files) {
      try {
        await client.delete(file.key);
        console.log(`✅ Deleted: ${file.key}`);
      } catch (error) {
        console.error(`❌ Error deleting ${file.key}:`, error);
      }
    }
    
    console.log(`\n🧹 Cleanup complete! Attempted to delete ${files.length} files.`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function main() {
  const command = process.argv[2];
  
  switch (command) {
    case 'delete':
      const filename = process.argv[3];
      if (!filename) {
        console.log('❌ Please provide a filename to delete');
        console.log('Usage: npx tsx simple-cleanup.ts delete <filename>');
        return;
      }
      await deleteFile(filename);
      break;
      
    case 'deleteall':
      await deleteAllFiles();
      break;
      
    default:
      await listFiles();
      break;
  }
}

main().catch(console.error);