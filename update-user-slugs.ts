#!/usr/bin/env tsx

/**
 * Update User URL Slugs Script
 * 
 * This script generates URL slugs for existing users who don't have them.
 * Run with: npx tsx update-user-slugs.ts
 */

import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import { eq, isNull } from "drizzle-orm";
import { users } from "./shared/schema";
import { generateUniqueSlug } from "./server/utils/slug";

async function updateUserSlugs() {
  console.log("🔄 Starting user URL slug update...");
  
  // Create database connection
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });
  
  try {
    await client.connect();
    const db = drizzle(client);
    
    // Get all users without URL slugs
    const usersWithoutSlugs = await db
      .select()
      .from(users)
      .where(isNull(users.urlSlug));
    
    console.log(`📊 Found ${usersWithoutSlugs.length} users without URL slugs`);
    
    if (usersWithoutSlugs.length === 0) {
      console.log("✅ All users already have URL slugs!");
      return;
    }
    
    // Get all existing slugs to avoid duplicates
    const existingUsers = await db.select({ urlSlug: users.urlSlug }).from(users);
    const existingSlugs = existingUsers
      .map(u => u.urlSlug)
      .filter(Boolean) as string[];
    
    console.log(`📝 Found ${existingSlugs.length} existing slugs`);
    
    // Update users one by one
    let updated = 0;
    
    for (const user of usersWithoutSlugs) {
      if (!user.name) {
        console.log(`⚠️  Skipping user ${user.id} - no name`);
        continue;
      }
      
      // Generate unique slug
      const slug = generateUniqueSlug(user.name, existingSlugs);
      existingSlugs.push(slug); // Add to existing list to avoid duplicates
      
      // Update user
      await db
        .update(users)
        .set({ urlSlug: slug })
        .where(eq(users.id, user.id));
      
      console.log(`✅ Updated user "${user.name}" (ID: ${user.id}) -> slug: "${slug}"`);
      updated++;
    }
    
    console.log(`🎉 Successfully updated ${updated} users with URL slugs!`);
    
  } catch (error) {
    console.error("❌ Error updating user slugs:", error);
    throw error;
  } finally {
    await client.end();
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  updateUserSlugs()
    .then(() => {
      console.log("✨ URL slug update completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Script failed:", error);
      process.exit(1);
    });
}

export { updateUserSlugs };