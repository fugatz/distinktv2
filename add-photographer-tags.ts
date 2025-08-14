import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// New photographer tags organized by category
const NEW_PHOTOGRAPHER_TAGS = [
  // Genres & Subjects (avoiding duplicates)
  { name: 'Portrait Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Beauty Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Documentary Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Architectural Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Real Estate Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Food Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Automotive Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Sports Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Wildlife Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Travel Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Cultural Event Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Children\'s Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Pet Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Industrial Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Medical/Scientific Photography', category: 'Photography Style', type: 'Self' },

  // Media & Editorial
  { name: 'Press Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Red Carpet Photography', category: 'Photography Style', type: 'Self' },
  { name: 'Editorial Photography', category: 'Photography Style', type: 'Self' },

  // Technical & Equipment Skills
  { name: 'Natural Light Mastery', category: 'Technical', type: 'Self' },
  { name: 'Off-Camera Flash', category: 'Technical', type: 'Self' },
  { name: 'Macro Photography', category: 'Technical', type: 'Self' },
  { name: 'Drone/Aerial Photography', category: 'Technical', type: 'Self' },
  { name: 'Underwater Photography', category: 'Technical', type: 'Self' },
  { name: '360° / VR Photography', category: 'Technical', type: 'Self' },
  { name: 'Timelapse Photography', category: 'Technical', type: 'Self' },
  { name: 'Long Exposure Photography', category: 'Technical', type: 'Self' },
  { name: 'High-Speed Photography', category: 'Technical', type: 'Self' },

  // Industry & Commercial Focus
  { name: 'Commercial Advertising Photography', category: 'Industry', type: 'Self' },
  { name: 'E-Commerce Photography', category: 'Industry', type: 'Self' },
  { name: 'Fashion Lookbook Photography', category: 'Industry', type: 'Self' },
  { name: 'Campaign Photography', category: 'Industry', type: 'Self' },
  { name: 'Sports Brand Photography', category: 'Industry', type: 'Self' },
  { name: 'Automotive Brand Photography', category: 'Industry', type: 'Self' },
  { name: 'Hospitality & Tourism Photography', category: 'Industry', type: 'Self' },
  { name: 'Food & Beverage Campaign Photography', category: 'Industry', type: 'Self' },

  // Post-Production Expertise
  { name: 'Retouching & Skin Work', category: 'Technical', type: 'Self' },
  { name: 'Color Grading for Photography', category: 'Technical', type: 'Self' },
  { name: 'Composite Photography', category: 'Technical', type: 'Self' },
  { name: 'CGI Integration in Photography', category: 'Technical', type: 'Self' },
  { name: 'High-End Image Processing', category: 'Technical', type: 'Self' },
  { name: 'Large Format Print Preparation', category: 'Technical', type: 'Self' },
];

async function addNewPhotographerTags() {
  console.log('📸 Adding new photographer-specific tags...\n');
  
  let addedCount = 0;
  let skippedCount = 0;
  
  for (const tag of NEW_PHOTOGRAPHER_TAGS) {
    try {
      // Try to insert the tag
      const tagResult = await pool.query(
        `INSERT INTO tags (name, category, type, applicable_roles) 
         VALUES ($1, $2, $3, ARRAY['director', 'creator', 'editor', 'photographer'])
         ON CONFLICT (name) DO NOTHING
         RETURNING id`,
        [tag.name, tag.category, tag.type]
      );
      
      if (tagResult.rows.length > 0) {
        addedCount++;
        console.log(`✓ Added: "${tag.name}" (${tag.category})`);
        
        // Add to all users
        const tagId = tagResult.rows[0].id;
        await pool.query(
          `INSERT INTO tag_assignments (tag_id, user_id, role)
           SELECT $1, u.id, u.role
           FROM users u
           WHERE u.role IN ('director', 'creator', 'editor', 'photographer') 
           AND u.status = 'active'
           ON CONFLICT (tag_id, user_id, role) DO NOTHING`,
          [tagId]
        );
      } else {
        skippedCount++;
        console.log(`⚠️ Skipped: "${tag.name}" (already exists)`);
      }
    } catch (error) {
      console.log(`❌ Error adding "${tag.name}": ${error.message}`);
    }
  }
  
  console.log(`\n📊 Summary:`);
  console.log(`  New tags added: ${addedCount}`);
  console.log(`  Duplicates skipped: ${skippedCount}`);
  
  // Show updated tag counts
  const totalResult = await pool.query('SELECT COUNT(*) as total FROM tags');
  console.log(`  Total tags in system: ${totalResult.rows[0].total}`);
  
  // Show photography-specific tag count
  const photoResult = await pool.query(`
    SELECT COUNT(*) as photo_tags
    FROM tags 
    WHERE category IN ('Photography Style', 'Technical') 
    OR name ILIKE '%photography%'
    OR name ILIKE '%photo%'
  `);
  console.log(`  Photography-related tags: ${photoResult.rows[0].photo_tags}`);
  
  // Show final assignment counts
  console.log('\n📈 Updated assignment counts by role:');
  const assignmentResult = await pool.query(`
    SELECT 
      role,
      COUNT(DISTINCT tag_id) as unique_tags,
      COUNT(*) as total_assignments
    FROM tag_assignments 
    WHERE role IN ('director', 'creator', 'editor', 'photographer')
    GROUP BY role
    ORDER BY role
  `);
  
  assignmentResult.rows.forEach(row => {
    console.log(`  ${row.role}: ${row.unique_tags} unique tags, ${row.total_assignments} assignments`);
  });
}

// Run the addition
addNewPhotographerTags()
  .then(() => {
    console.log('\n✅ Photographer tag expansion completed!');
    console.log('\n📝 New categories added:');
    console.log('  • Enhanced Photography Styles (Portrait, Beauty, Documentary, etc.)');
    console.log('  • Media & Editorial (Press, Red Carpet, Editorial)');
    console.log('  • Advanced Technical Skills (Drone, Underwater, 360°, etc.)');
    console.log('  • Commercial Specializations (E-Commerce, Campaign, Brand work)');
    console.log('  • Post-Production Expertise (Retouching, CGI Integration, etc.)');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error adding photographer tags:', error);
    process.exit(1);
  });