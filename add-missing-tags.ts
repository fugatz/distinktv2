import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const ALL_ROLES = ['director', 'creator', 'editor', 'photographer'];

// Essential tags that should exist for all creative roles
const CORE_TAGS = [
  // Industries
  { name: 'Technology', category: 'Industry', type: 'Self' },
  { name: 'Fashion', category: 'Industry', type: 'Self' },
  { name: 'Automotive', category: 'Industry', type: 'Self' },
  { name: 'Travel', category: 'Industry', type: 'Self' },
  { name: 'Gaming', category: 'Industry', type: 'Self' },
  { name: 'Music', category: 'Industry', type: 'Self' },
  { name: 'Health & Wellness', category: 'Industry', type: 'Self' },
  { name: 'E-commerce', category: 'Industry', type: 'Self' },
  { name: 'Entertainment', category: 'Industry', type: 'Self' },
  { name: 'Non-profit', category: 'Industry', type: 'Self' },
  { name: 'Luxury Goods', category: 'Industry', type: 'Self' },
  { name: 'Personal Care & Beauty', category: 'Industry', type: 'Self' },
  { name: 'Sports & Recreation', category: 'Industry', type: 'Self' },
  { name: 'Retail', category: 'Industry', type: 'Self' },
  { name: 'Dating & Relationships', category: 'Industry', type: 'Self' },
  { name: 'Cryptocurrency & Blockchain', category: 'Industry', type: 'Self' },
  
  // Styles
  { name: 'Visual Storytelling', category: 'Style', type: 'Self' },
  { name: 'Naturalistic', category: 'Style', type: 'Self' },
  { name: 'Abstract', category: 'Style', type: 'Self' },
  { name: 'Performance-driven', category: 'Style', type: 'Self' },
  { name: 'Indie', category: 'Style', type: 'Self' },
  { name: 'Drama', category: 'Style', type: 'Self' },
  { name: 'Visual', category: 'Style', type: 'Self' },
  { name: 'Action', category: 'Style', type: 'Self' },
  { name: 'Conceptual', category: 'Style', type: 'Self' },
  { name: 'Cinematic', category: 'Style', type: 'Self' },
  
  // Technical
  { name: 'Natural Light', category: 'Technical', type: 'Self' },
  { name: 'Studio', category: 'Technical', type: 'Self' },
  { name: 'Performance Capture', category: 'Technical', type: 'Self' },
  { name: 'CGI Integration', category: 'Technical', type: 'Self' },
  
  // Major brands
  { name: 'Nike', category: 'Brand', type: 'Curator' },
  { name: 'Adidas', category: 'Brand', type: 'Curator' },
  { name: 'Coca-Cola', category: 'Brand', type: 'Curator' },
  { name: 'Mercedes-Benz', category: 'Brand', type: 'Curator' },
  { name: 'Samsung', category: 'Brand', type: 'Curator' },
  { name: 'Apple', category: 'Brand', type: 'Curator' },
  { name: 'Amazon', category: 'Brand', type: 'Curator' },
  { name: 'Disney', category: 'Brand', type: 'Curator' },
  { name: 'Tesla', category: 'Brand', type: 'Curator' },
  
  // Major locations
  { name: 'Los Angeles', category: 'Location', type: 'location' },
  { name: 'New York', category: 'Location', type: 'location' },
  { name: 'London', category: 'Location', type: 'location' },
  { name: 'Paris', category: 'Location', type: 'location' },
  { name: 'Tokyo', category: 'Location', type: 'location' },
  { name: 'Berlin', category: 'Location', type: 'location' },
  { name: 'Dubai', category: 'Location', type: 'location' },
  
  // Self categories
  { name: 'Commercial', category: 'Self', type: 'Self' },
  { name: 'Documentary', category: 'Self', type: 'Self' },
  { name: 'Narrative', category: 'Self', type: 'Self' },
  { name: 'Music Video', category: 'Self', type: 'Self' },
];

async function addMissingTags() {
  console.log('🚀 Adding core tags for all creative roles...\n');
  
  let totalAdded = 0;
  let totalSkipped = 0;

  for (const role of ALL_ROLES) {
    console.log(`\n📝 Processing ${role}s...`);
    
    // Create a dummy profile ID for linking tags (we'll use profile ID 1 as a placeholder)
    let profileId = 1;
    
    // For creators, we might need to create a dummy profile first
    if (role === 'creator') {
      try {
        const profileResult = await pool.query(
          'INSERT INTO creator_profiles (user_id, portfolio_url) VALUES (1, \'\') ON CONFLICT (user_id) DO UPDATE SET portfolio_url = \'\' RETURNING id'
        );
        profileId = profileResult.rows[0]?.id || 1;
      } catch (error) {
        console.log(`  ⚠️ Using default profile ID for ${role}`);
      }
    }
    
    for (const tag of CORE_TAGS) {
      try {
        // First, ensure the tag exists in the tags table
        const tagResult = await pool.query(
          'INSERT INTO tags (name, category, type) VALUES ($1, $2, $3) ON CONFLICT (name, category) DO UPDATE SET type = $3 RETURNING id',
          [tag.name, tag.category, tag.type]
        );
        
        const tagId = tagResult.rows[0].id;
        
        // Then add to role-specific table if not exists
        const roleColumn = role === 'creator' ? 'creator_profile_id' : `${role}_id`;
        
        const insertResult = await pool.query(
          `INSERT INTO ${role}_tags (tag_id, ${roleColumn}) 
           SELECT $1, $2 
           WHERE NOT EXISTS (
             SELECT 1 FROM ${role}_tags WHERE tag_id = $1 AND ${roleColumn} = $2
           )`,
          [tagId, profileId]
        );
        
        if (insertResult.rowCount && insertResult.rowCount > 0) {
          totalAdded++;
          console.log(`  ✓ Added "${tag.name}" (${tag.category})`);
        } else {
          totalSkipped++;
        }
      } catch (error) {
        totalSkipped++;
        console.log(`  ⚠️ Skipped "${tag.name}": ${error.message}`);
      }
    }
  }

  console.log(`\n🎉 Tag harmony process complete!`);
  console.log(`📊 Added: ${totalAdded} new tag associations`);
  console.log(`⏭️ Skipped: ${totalSkipped} existing tags`);
  
  // Show final status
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

// Run the tag addition process
addMissingTags()
  .then(() => {
    console.log('\n✅ Tag harmony fixes completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during tag addition:', error);
    process.exit(1);
  });