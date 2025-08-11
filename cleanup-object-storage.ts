#!/usr/bin/env tsx

/**
 * Object Storage Cleanup Utility
 * 
 * This script helps clean up unused files from Replit Object Storage.
 * It identifies orphaned files that are no longer referenced in the database.
 */

import { storage } from './server/storage.js';
import { objectStorage } from './server/services/object-storage.js';

interface StorageFile {
  key: string;
  size: number;
  lastModified: Date;
}

interface DatabaseReference {
  table: string;
  column: string;
  id: number;
  url: string;
}

async function listAllStorageFiles(): Promise<StorageFile[]> {
  try {
    console.log('📂 Fetching all Object Storage files...');
    const files = await objectStorage.listFiles();
    console.log(`📊 Found ${files.length} files in Object Storage`);
    
    // Sort by size (largest first) for better overview
    return files.sort((a, b) => b.size - a.size);
  } catch (error) {
    console.error('❌ Error listing storage files:', error);
    return [];
  }
}

async function findDatabaseReferences(): Promise<DatabaseReference[]> {
  console.log('🔍 Scanning database for file references...');
  
  const references: DatabaseReference[] = [];
  
  try {
    // Check users table for profile images
    const users = await storage.getAllUsers();
    users.forEach(user => {
      if (user.profileImageUrl && user.profileImageUrl.includes('/api/storage/files/')) {
        const key = user.profileImageUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'users',
            column: 'profileImageUrl', 
            id: user.id,
            url: user.profileImageUrl
          });
        }
      }
    });

    // Check directors table for photos
    const directors = await storage.getAllDirectors();
    directors.forEach(director => {
      if (director.photoUrl && director.photoUrl.includes('/api/storage/files/')) {
        const key = director.photoUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'directors',
            column: 'photoUrl',
            id: director.id,
            url: director.photoUrl
          });
        }
      }
    });

    // Check photographers table for photos
    const photographers = await storage.getAllPhotographers();
    photographers.forEach(photographer => {
      if (photographer.photoUrl && photographer.photoUrl.includes('/api/storage/files/')) {
        const key = photographer.photoUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'photographers',
            column: 'photoUrl',
            id: photographer.id,
            url: photographer.photoUrl
          });
        }
      }
    });

    // Check editors table for photos
    const editors = await storage.getAllEditors();
    editors.forEach(editor => {
      if (editor.photoUrl && editor.photoUrl.includes('/api/storage/files/')) {
        const key = editor.photoUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'editors',
            column: 'photoUrl',
            id: editor.id,
            url: editor.photoUrl
          });
        }
      }
    });

    // Check creators table for photos
    const creators = await storage.getAllCreators();
    creators.forEach(creator => {
      if (creator.photoUrl && creator.photoUrl.includes('/api/storage/files/')) {
        const key = creator.photoUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'creators',
            column: 'photoUrl',
            id: creator.id,
            url: creator.photoUrl
          });
        }
      }
    });

    // Check projects table for thumbnails and documents
    const projects = await storage.getAllProjects();
    projects.forEach(project => {
      if (project.thumbnailUrl && project.thumbnailUrl.includes('/api/storage/files/')) {
        const key = project.thumbnailUrl.split('/api/storage/files/')[1];
        if (key) {
          references.push({
            table: 'projects',
            column: 'thumbnailUrl',
            id: project.id,
            url: project.thumbnailUrl
          });
        }
      }
      
      // Check project documents
      if (project.documents && Array.isArray(project.documents)) {
        project.documents.forEach((doc: any) => {
          if (doc.url && doc.url.includes('/api/storage/files/')) {
            const key = doc.url.split('/api/storage/files/')[1];
            if (key) {
              references.push({
                table: 'projects',
                column: 'documents',
                id: project.id,
                url: doc.url
              });
            }
          }
        });
      }
    });

    console.log(`📋 Found ${references.length} database references to Object Storage files`);
    return references;
    
  } catch (error) {
    console.error('❌ Error scanning database:', error);
    return [];
  }
}

async function identifyOrphanedFiles() {
  const [storageFiles, dbReferences] = await Promise.all([
    listAllStorageFiles(),
    findDatabaseReferences()
  ]);

  const referencedKeys = new Set(
    dbReferences.map(ref => ref.url.split('/api/storage/files/')[1]).filter(Boolean)
  );

  const orphanedFiles = storageFiles.filter(file => !referencedKeys.has(file.key));
  const referencedFiles = storageFiles.filter(file => referencedKeys.has(file.key));

  console.log('\n📊 STORAGE ANALYSIS:');
  console.log('==================');
  console.log(`Total files in storage: ${storageFiles.length}`);
  console.log(`Files referenced in database: ${referencedFiles.length}`);
  console.log(`Orphaned files (safe to delete): ${orphanedFiles.length}`);
  
  const totalSize = storageFiles.reduce((sum, f) => sum + f.size, 0);
  const orphanedSize = orphanedFiles.reduce((sum, f) => sum + f.size, 0);
  
  console.log(`Total storage used: ${formatBytes(totalSize)}`);
  console.log(`Orphaned storage: ${formatBytes(orphanedSize)}`);
  console.log(`Storage savings: ${((orphanedSize / totalSize) * 100).toFixed(1)}%`);

  if (orphanedFiles.length > 0) {
    console.log('\n🗑️  ORPHANED FILES:');
    console.log('==================');
    orphanedFiles.forEach(file => {
      console.log(`${file.key} - ${formatBytes(file.size)} - ${file.lastModified.toISOString()}`);
    });
  }

  if (referencedFiles.length > 0) {
    console.log('\n✅ REFERENCED FILES:');
    console.log('===================');
    referencedFiles.forEach(file => {
      const ref = dbReferences.find(r => r.url.includes(file.key));
      console.log(`${file.key} - ${formatBytes(file.size)} - ${ref?.table}.${ref?.column}(${ref?.id})`);
    });
  }

  return { orphanedFiles, referencedFiles, dbReferences };
}

async function cleanupOrphanedFiles(orphanedFiles: StorageFile[], dryRun: boolean = true) {
  if (orphanedFiles.length === 0) {
    console.log('✨ No orphaned files to clean up!');
    return;
  }

  console.log(`\n🧹 ${dryRun ? 'DRY RUN - ' : ''}CLEANUP ORPHANED FILES:`);
  console.log('================================');

  let deletedCount = 0;
  let deletedSize = 0;

  for (const file of orphanedFiles) {
    try {
      if (dryRun) {
        console.log(`[DRY RUN] Would delete: ${file.key} (${formatBytes(file.size)})`);
      } else {
        console.log(`Deleting: ${file.key} (${formatBytes(file.size)})`);
        await objectStorage.deleteFile(file.key);
        console.log(`✅ Deleted: ${file.key}`);
      }
      deletedCount++;
      deletedSize += file.size;
    } catch (error) {
      console.error(`❌ Error deleting ${file.key}:`, error);
    }
  }

  console.log(`\n📊 CLEANUP SUMMARY:`);
  console.log('==================');
  console.log(`Files ${dryRun ? 'would be ' : ''}deleted: ${deletedCount}`);
  console.log(`Storage ${dryRun ? 'would be ' : ''}freed: ${formatBytes(deletedSize)}`);
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'analyze';
  const isActualCleanup = args.includes('--delete');

  console.log('🧹 Object Storage Cleanup Utility');
  console.log('==================================\n');

  try {
    switch (command) {
      case 'analyze':
      case 'list':
        await identifyOrphanedFiles();
        if (!isActualCleanup) {
          console.log('\n💡 To perform cleanup, run:');
          console.log('npx tsx cleanup-object-storage.ts cleanup --delete');
        }
        break;

      case 'cleanup':
        const { orphanedFiles } = await identifyOrphanedFiles();
        await cleanupOrphanedFiles(orphanedFiles, !isActualCleanup);
        
        if (!isActualCleanup) {
          console.log('\n⚠️  This was a dry run. To actually delete files, add --delete flag:');
          console.log('npx tsx cleanup-object-storage.ts cleanup --delete');
        }
        break;

      default:
        console.log('Usage:');
        console.log('  npx tsx cleanup-object-storage.ts analyze           # List orphaned files');
        console.log('  npx tsx cleanup-object-storage.ts cleanup           # Dry run cleanup');
        console.log('  npx tsx cleanup-object-storage.ts cleanup --delete  # Actually delete files');
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}