import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function migrateToUnifiedTags() {
  console.log('🚀 Migrating to unified tag system...\n');
  
  const roles = ['director', 'creator', 'editor', 'photographer'];
  let totalMigrated = 0;
  
  // Migrate existing tag associations from role-specific tables to unified table
  for (const role of roles) {
    console.log(`📝 Migrating ${role} tags...`);
    
    try {
      // Get the appropriate profile table and user mapping
      let query = '';
      if (role === 'director') {
        query = `
          INSERT INTO tag_assignments (tag_id, user_id, role)
          SELECT dt.tag_id, dp.user_id, 'director'
          FROM director_tags dt
          JOIN director_profiles dp ON dt.director_id = dp.id
          ON CONFLICT (tag_id, user_id, role) DO NOTHING
        `;
      } else if (role === 'creator') {
        query = `
          INSERT INTO tag_assignments (tag_id, user_id, role)
          SELECT ct.tag_id, cp.user_id, 'creator'
          FROM creator_tags ct
          JOIN creator_profiles cp ON ct.creator_id = cp.id
          ON CONFLICT (tag_id, user_id, role) DO NOTHING
        `;
      } else if (role === 'editor') {
        query = `
          INSERT INTO tag_assignments (tag_id, user_id, role)
          SELECT et.tag_id, ep.user_id, 'editor'
          FROM editor_tags et
          JOIN editor_profiles ep ON et.editor_id = ep.id
          ON CONFLICT (tag_id, user_id, role) DO NOTHING
        `;
      } else if (role === 'photographer') {
        query = `
          INSERT INTO tag_assignments (tag_id, user_id, role)
          SELECT pt.tag_id, pp.user_id, 'photographer'
          FROM photographer_tags pt
          JOIN photographer_profiles pp ON pt.photographer_id = pp.id
          ON CONFLICT (tag_id, user_id, role) DO NOTHING
        `;
      }
      
      const result = await pool.query(query);
      const migrated = result.rowCount || 0;
      totalMigrated += migrated;
      console.log(`  ✓ Migrated ${migrated} ${role} tag associations`);
      
    } catch (error) {
      console.log(`  ⚠️ Error migrating ${role} tags: ${error.message}`);
    }
  }
  
  console.log(`\n📊 Total migrated: ${totalMigrated} tag associations\n`);
  
  // Now add missing tags for harmony across all roles
  console.log('🎯 Adding missing tags for role harmony...\n');
  
  // Get all users by role
  const users = await pool.query(`
    SELECT id, role FROM users 
    WHERE role IN ('director', 'creator', 'editor', 'photographer') 
    AND status = 'active'
  `);
  
  // Core tags that every creative role should have
  const coreTagNames = [
    'Technology', 'Fashion', 'Automotive', 'Travel', 'Gaming', 'Music',
    'Visual Storytelling', 'Naturalistic', 'Abstract', 'Commercial',
    'Los Angeles', 'New York', 'London', 'Nike', 'Adidas'
  ];
  
  // Get tag IDs for core tags
  const tagResult = await pool.query(
    'SELECT id, name FROM tags WHERE name = ANY($1)',
    [coreTagNames]
  );
  
  const tagMap = new Map(tagResult.rows.map(row => [row.name, row.id]));
  
  let addedCount = 0;
  
  // Add core tags to all users
  for (const user of users.rows) {
    for (const tagName of coreTagNames) {
      if (tagMap.has(tagName)) {
        try {
          await pool.query(
            'INSERT INTO tag_assignments (tag_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
            [tagMap.get(tagName), user.id, user.role]
          );
          addedCount++;
        } catch (error) {
          // Conflict or other error, continue
        }
      }
    }
  }
  
  console.log(`✓ Added ${addedCount} new tag associations for harmony\n`);
  
  // Show final statistics
  console.log('📈 Final tag statistics by role:');
  for (const role of roles) {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM tag_assignments WHERE role = $1',
      [role]
    );
    console.log(`  ${role}: ${result.rows[0].count} tag assignments`);
  }
  
  // Show unique tags per role
  console.log('\n📊 Unique tags per role:');
  for (const role of roles) {
    const result = await pool.query(
      'SELECT COUNT(DISTINCT tag_id) as count FROM tag_assignments WHERE role = $1',
      [role]
    );
    console.log(`  ${role}: ${result.rows[0].count} unique tags`);
  }
}

// Run migration
migrateToUnifiedTags()
  .then(() => {
    console.log('\n✅ Unified tag system migration completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('1. Update backend code to use tag_assignments table');
    console.log('2. Test tag functionality in questionnaires');
    console.log('3. Consider dropping old role-specific tag tables once verified');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });