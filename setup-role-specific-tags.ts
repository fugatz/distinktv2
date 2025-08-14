import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Define role-specific tag configurations
const ROLE_SPECIFIC_TAGS = [
  // Tags specific to creators and editors only
  { name: 'Art House', roles: ['creator', 'editor'] },
  { name: 'Experimental Film', roles: ['creator', 'editor'] },
  { name: 'Indie Film', roles: ['creator', 'editor'] },
  { name: 'Short Form Content', roles: ['creator', 'editor'] },
  { name: 'Social Media Content', roles: ['creator', 'editor'] },
  { name: 'TikTok Style', roles: ['creator'] },
  { name: 'YouTube Style', roles: ['creator'] },
  { name: 'Instagram Reels', roles: ['creator'] },
  
  // Tags specific to directors and photographers
  { name: 'High Fashion', roles: ['director', 'photographer'] },
  { name: 'Celebrity Photography', roles: ['director', 'photographer'] },
  { name: 'Red Carpet', roles: ['director', 'photographer'] },
  { name: 'Studio Portraiture', roles: ['photographer'] },
  { name: 'Wedding Photography', roles: ['photographer'] },
  { name: 'Event Photography', roles: ['photographer'] },
  
  // Editor-specific technical tags
  { name: 'Color Correction', roles: ['editor'] },
  { name: 'Audio Mixing', roles: ['editor'] },
  { name: 'Motion Graphics', roles: ['editor', 'creator'] },
  { name: 'VFX Compositing', roles: ['editor'] },
  { name: 'Sound Design', roles: ['editor'] },
  
  // Creator-specific platform tags
  { name: 'Live Streaming', roles: ['creator'] },
  { name: 'Gaming Content', roles: ['creator'] },
  { name: 'Educational Content', roles: ['creator'] },
  { name: 'Lifestyle Vlogging', roles: ['creator'] },
  
  // Universal tags (all roles)
  { name: 'Brand Partnership', roles: ['director', 'creator', 'editor', 'photographer'] },
  { name: 'Corporate Video', roles: ['director', 'creator', 'editor', 'photographer'] },
  { name: 'Product Photography', roles: ['director', 'creator', 'photographer'] },
];

async function setupRoleSpecificTags() {
  console.log('🎯 Setting up role-specific tag system...\n');
  
  let updatedTags = 0;
  let addedTags = 0;
  let assignmentsAdded = 0;
  
  for (const tagConfig of ROLE_SPECIFIC_TAGS) {
    try {
      // Insert or update the tag with applicable roles
      const tagResult = await pool.query(
        `INSERT INTO tags (name, category, type, applicable_roles) 
         VALUES ($1, 'Style', 'Self', $2)
         ON CONFLICT (name) 
         DO UPDATE SET applicable_roles = $2
         RETURNING id`,
        [tagConfig.name, tagConfig.roles]
      );
      
      const tagId = tagResult.rows[0].id;
      
      if (tagResult.rowCount && tagResult.rowCount > 0) {
        if (tagResult.command === 'INSERT') {
          addedTags++;
          console.log(`✓ Added new tag: "${tagConfig.name}" for roles: ${tagConfig.roles.join(', ')}`);
        } else {
          updatedTags++;
          console.log(`✓ Updated tag: "${tagConfig.name}" for roles: ${tagConfig.roles.join(', ')}`);
        }
      }
      
      // Remove existing assignments for this tag that are not in the allowed roles
      await pool.query(
        `DELETE FROM tag_assignments 
         WHERE tag_id = $1 AND role != ALL($2)`,
        [tagId, tagConfig.roles]
      );
      
      // Add assignments for all users in the applicable roles
      for (const role of tagConfig.roles) {
        const result = await pool.query(
          `INSERT INTO tag_assignments (tag_id, user_id, role)
           SELECT $1, u.id, $2
           FROM users u
           WHERE u.role = $2 AND u.status = 'active'
           ON CONFLICT (tag_id, user_id, role) DO NOTHING`,
          [tagId, role]
        );
        
        if (result.rowCount && result.rowCount > 0) {
          assignmentsAdded += result.rowCount;
        }
      }
      
    } catch (error) {
      console.log(`⚠️ Error setting up tag "${tagConfig.name}": ${error.message}`);
    }
  }
  
  console.log(`\n📊 Setup complete:`);
  console.log(`  New tags added: ${addedTags}`);
  console.log(`  Existing tags updated: ${updatedTags}`);
  console.log(`  New assignments added: ${assignmentsAdded}`);
  
  // Show final statistics
  console.log('\n📈 Final role-specific tag statistics:');
  
  for (const role of ['director', 'creator', 'editor', 'photographer']) {
    const result = await pool.query(
      `SELECT COUNT(DISTINCT ta.tag_id) as unique_tags, COUNT(*) as total_assignments
       FROM tag_assignments ta
       WHERE ta.role = $1`,
      [role]
    );
    
    console.log(`  ${role}: ${result.rows[0].unique_tags} unique tags, ${result.rows[0].total_assignments} assignments`);
  }
  
  // Show some example role-specific tags
  console.log('\n🎭 Examples of role-specific tags:');
  
  const examples = await pool.query(`
    SELECT t.name, t.applicable_roles
    FROM tags t
    WHERE array_length(t.applicable_roles, 1) < 4
    ORDER BY array_length(t.applicable_roles, 1), t.name
    LIMIT 10
  `);
  
  examples.rows.forEach(row => {
    console.log(`  "${row.name}" → ${row.applicable_roles.join(', ')}`);
  });
}

async function demonstrateRoleQueries() {
  console.log('\n🔍 Demonstrating role-specific tag queries:');
  
  // Show tags available for creators
  console.log('\n📱 Tags available for Creators:');
  const creatorTags = await pool.query(`
    SELECT t.name, t.category
    FROM tags t
    WHERE 'creator' = ANY(t.applicable_roles)
    ORDER BY t.category, t.name
    LIMIT 10
  `);
  
  creatorTags.rows.forEach(row => {
    console.log(`  • ${row.name} (${row.category})`);
  });
  
  // Show tags available for editors only
  console.log('\n✂️ Tags exclusive to Editors:');
  const editorOnlyTags = await pool.query(`
    SELECT t.name, t.applicable_roles
    FROM tags t
    WHERE t.applicable_roles = ARRAY['editor']
    ORDER BY t.name
  `);
  
  editorOnlyTags.rows.forEach(row => {
    console.log(`  • ${row.name}`);
  });
  
  // Show tags shared between creators and editors
  console.log('\n🤝 Tags shared between Creators and Editors:');
  const sharedTags = await pool.query(`
    SELECT t.name
    FROM tags t
    WHERE t.applicable_roles @> ARRAY['creator', 'editor']
    AND array_length(t.applicable_roles, 1) = 2
    ORDER BY t.name
    LIMIT 5
  `);
  
  sharedTags.rows.forEach(row => {
    console.log(`  • ${row.name}`);
  });
}

// Run the setup
setupRoleSpecificTags()
  .then(() => demonstrateRoleQueries())
  .then(() => {
    console.log('\n✅ Role-specific tag system setup completed!');
    console.log('\n💡 Now you can:');
    console.log('  • Assign tags to specific roles (e.g., "Art House" → creators, editors)');
    console.log('  • Query tags by role for questionnaires');
    console.log('  • Maintain tag harmony while respecting role relevance');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  });