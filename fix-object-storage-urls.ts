import { db } from './server/db.js';
import { users, directorProfiles, projects } from './shared/schema.js';
import { sql } from 'drizzle-orm';

/**
 * Migration script to fix broken Object Storage URLs
 * Converts from: https://replit-objstore-xxx.replit.app/filename
 * To: /api/storage/files/filename
 */

async function fixObjectStorageUrls() {
  console.log('🔧 Starting Object Storage URL migration...');
  
  try {
    // Get the base URL for the proxy endpoint
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    console.log(`📍 Using base URL: ${baseUrl}`);
    
    // Fix users.profileImageUrl
    console.log('\n🔍 Checking users.profileImageUrl...');
    const usersWithBrokenUrls = await db
      .select()
      .from(users)
      .where(sql`${users.profileImageUrl} LIKE '%replit-objstore%'`);
    
    console.log(`Found ${usersWithBrokenUrls.length} users with Object Storage URLs`);
    
    for (const user of usersWithBrokenUrls) {
      if (user.profileImageUrl && user.profileImageUrl.includes('replit-objstore')) {
        // Extract filename from old URL
        const filename = user.profileImageUrl.split('/').pop();
        const newUrl = `${baseUrl}/api/storage/files/${filename}`;
        
        console.log(`  User ${user.id}: ${user.profileImageUrl} -> ${newUrl}`);
        
        await db
          .update(users)
          .set({ profileImageUrl: newUrl })
          .where(sql`${users.id} = ${user.id}`);
      }
    }
    
    // Fix directorProfiles.photoUrl
    console.log('\n🔍 Checking directorProfiles.photoUrl...');
    const directorsWithBrokenUrls = await db
      .select()
      .from(directorProfiles)
      .where(sql`${directorProfiles.photoUrl} LIKE '%replit-objstore%'`);
    
    console.log(`Found ${directorsWithBrokenUrls.length} directors with Object Storage URLs`);
    
    for (const director of directorsWithBrokenUrls) {
      if (director.photoUrl && director.photoUrl.includes('replit-objstore')) {
        // Extract filename from old URL
        const filename = director.photoUrl.split('/').pop();
        const newUrl = `${baseUrl}/api/storage/files/${filename}`;
        
        console.log(`  Director ${director.id}: ${director.photoUrl} -> ${newUrl}`);
        
        await db
          .update(directorProfiles)
          .set({ photoUrl: newUrl })
          .where(sql`${directorProfiles.id} = ${director.id}`);
      }
    }
    
    // Fix projects.thumbnailUrl  
    console.log('\n🔍 Checking projects.thumbnailUrl...');
    const projectsWithBrokenUrls = await db
      .select()
      .from(projects)
      .where(sql`${projects.thumbnailUrl} LIKE '%replit-objstore%'`);
    
    console.log(`Found ${projectsWithBrokenUrls.length} projects with Object Storage URLs`);
    
    for (const project of projectsWithBrokenUrls) {
      if (project.thumbnailUrl && project.thumbnailUrl.includes('replit-objstore')) {
        // Extract filename from old URL
        const filename = project.thumbnailUrl.split('/').pop();
        const newUrl = `${baseUrl}/api/storage/files/${filename}`;
        
        console.log(`  Project ${project.id}: ${project.thumbnailUrl} -> ${newUrl}`);
        
        await db
          .update(projects)
          .set({ thumbnailUrl: newUrl })
          .where(sql`${projects.id} = ${project.id}`);
      }
    }
    
    console.log('\n✅ Migration complete! All Object Storage URLs have been updated to use the proxy endpoint.');
    
    // Summary
    console.log('\n📊 Migration Summary:');
    console.log(`  - ${usersWithBrokenUrls.length} user profile images fixed`);
    console.log(`  - ${directorsWithBrokenUrls.length} director photos fixed`);
    console.log(`  - ${projectsWithBrokenUrls.length} project thumbnails fixed`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

// Run the migration
fixObjectStorageUrls();