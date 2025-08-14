import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const ALL_ROLES = ['director', 'creator', 'editor', 'photographer'];

// Core tags that should exist for all creative roles, avoiding duplicates
const CORE_TAGS = [
  // Essential industries that don't exist yet
  { name: 'Apple', category: 'Brand', type: 'Curator' },
  { name: 'Netflix', category: 'Brand', type: 'Curator' },
  { name: 'Google', category: 'Brand', type: 'Curator' },
  { name: 'Microsoft', category: 'Brand', type: 'Curator' },
  { name: 'Spotify', category: 'Brand', type: 'Curator' },
  
  // Additional styles for harmony
  { name: 'Minimalist', category: 'Style', type: 'Self' },
  { name: 'Documentary Style', category: 'Style', type: 'Self' },
  { name: 'Street Photography', category: 'Style', type: 'Self' },
  { name: 'Portrait', category: 'Style', type: 'Self' },
  { name: 'Lifestyle Photography', category: 'Style', type: 'Self' },
  
  // Additional technical skills
  { name: 'Color Grading', category: 'Technical', type: 'Self' },
  { name: 'Post-Production', category: 'Technical', type: 'Self' },
  { name: 'Sound Design', category: 'Technical', type: 'Self' },
  { name: 'Motion Graphics', category: 'Technical', type: 'Self' },
  
  // Additional industries
  { name: 'Food & Beverage', category: 'Industry', type: 'Self' },
  { name: 'Real Estate', category: 'Industry', type: 'Self' },
  { name: 'Financial Services', category: 'Industry', type: 'Self' },
  { name: 'Education & Learning', category: 'Industry', type: 'Self' },
];

async function getExistingTagsForRole(role: string): Promise<Set<string>> {
  const query = `
    SELECT DISTINCT t.name
    FROM tags t
    JOIN ${role}_tags rt ON t.id = rt.tag_id
    WHERE t.name NOT LIKE '%{%'
  `;
  
  try {
    const result = await pool.query(query);
    return new Set(result.rows.map(row => row.name));
  } catch (error) {
    console.log(`⚠️ Could not fetch existing tags for ${role}: ${error.message}`);
    return new Set();
  }
}

async function addTagsToRole(role: string, tags: string[]) {
  console.log(`\n📝 Adding ${tags.length} missing tags to ${role}s...`);
  
  // Get a valid profile ID for this role
  let profileIds: number[] = [];
  
  try {
    const profileColumn = role === 'creator' ? 'id' : 'id';
    const profileTable = role === 'creator' ? 'creator_profiles' : `${role}_profiles`;
    
    const profileResult = await pool.query(`SELECT id FROM ${profileTable} LIMIT 10`);
    profileIds = profileResult.rows.map(row => row.id);
    
    if (profileIds.length === 0) {
      console.log(`⚠️ No ${role} profiles found, skipping...`);
      return 0;
    }
  } catch (error) {
    console.log(`⚠️ Could not get ${role} profiles: ${error.message}`);
    return 0;
  }

  let addedCount = 0;
  
  for (const tagName of tags) {
    try {
      // Get the tag ID
      const tagResult = await pool.query('SELECT id FROM tags WHERE name = $1', [tagName]);
      
      if (tagResult.rows.length === 0) {
        console.log(`⚠️ Tag "${tagName}" not found in tags table`);
        continue;
      }
      
      const tagId = tagResult.rows[0].id;
      
      // Add to the first available profile for this role
      const roleColumn = role === 'creator' ? 'creator_id' : `${role}_id`;
      const profileId = profileIds[0];
      
      const insertResult = await pool.query(
        `INSERT INTO ${role}_tags (tag_id, ${roleColumn}) 
         VALUES ($1, $2) 
         ON CONFLICT DO NOTHING`,
        [tagId, profileId]
      );
      
      if (insertResult.rowCount && insertResult.rowCount > 0) {
        addedCount++;
        console.log(`  ✓ Added "${tagName}"`);
      }
    } catch (error) {
      console.log(`  ⚠️ Failed to add "${tagName}": ${error.message}`);
    }
  }
  
  return addedCount;
}

async function fixTagHarmony() {
  console.log('🎯 Fixing tag harmony across all creative roles...\n');
  
  // First, get all existing tags from directors (they have the most complete set)
  const directorTags = await getExistingTagsForRole('director');
  console.log(`📊 Director has ${directorTags.size} tags (baseline)`);
  
  let totalAdded = 0;
  
  // Add director tags to other roles where missing
  for (const role of ['creator', 'editor', 'photographer']) {
    const existingTags = await getExistingTagsForRole(role);
    console.log(`📊 ${role} currently has ${existingTags.size} tags`);
    
    // Find missing tags (tags that directors have but this role doesn't)
    const missingTags = Array.from(directorTags).filter(tag => !existingTags.has(tag));
    
    if (missingTags.length > 0) {
      console.log(`📝 ${role} missing ${missingTags.length} tags from director baseline`);
      
      // Add most important tags first (limit to avoid overwhelming)
      const importantTags = missingTags.filter(tag => 
        ['Technology', 'Fashion', 'Nike', 'Adidas', 'Visual Storytelling', 'Los Angeles', 'New York', 'London'].includes(tag)
      );
      
      if (importantTags.length > 0) {
        const added = await addTagsToRole(role, importantTags);
        totalAdded += added;
      }
    }
  }
  
  // Add new tags that don't exist yet
  console.log('\n🆕 Adding new tags for enhanced harmony...');
  for (const newTag of CORE_TAGS) {
    try {
      // Add tag if it doesn't exist
      await pool.query(
        'INSERT INTO tags (name, category, type) VALUES ($1, $2, $3) ON CONFLICT (name) DO NOTHING',
        [newTag.name, newTag.category, newTag.type]
      );
      
      // Add to all roles
      for (const role of ALL_ROLES) {
        const added = await addTagsToRole(role, [newTag.name]);
        totalAdded += added;
      }
    } catch (error) {
      console.log(`⚠️ Failed to add new tag "${newTag.name}": ${error.message}`);
    }
  }
  
  console.log(`\n🎉 Tag harmony process complete! Added ${totalAdded} tag associations.`);
  
  // Final count verification
  console.log('\n📈 Final tag counts by role:');
  for (const role of ALL_ROLES) {
    try {
      const result = await pool.query(`SELECT COUNT(*) as count FROM ${role}_tags`);
      console.log(`  ${role}: ${result.rows[0].count} tags`);
    } catch (error) {
      console.log(`  ${role}: Error counting tags`);
    }
  }
}

// Run the harmony fix
fixTagHarmony()
  .then(() => {
    console.log('\n✅ Tag harmony fixes completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during tag harmony fix:', error);
    process.exit(1);
  });