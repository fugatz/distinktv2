import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

interface TagData {
  role: string;
  name: string;
  category: string;
  type: string;
}

interface TagAnalysis {
  tagName: string;
  category: string;
  type: string;
  currentRoles: string[];
  missingRoles: string[];
}

const ALL_ROLES = ['director', 'creator', 'editor', 'photographer'];

async function analyzeTagHarmony() {
  console.log('🔍 Analyzing tag harmony across all roles...\n');
  
  // Get all tags for each role
  const allTags: TagData[] = [];
  
  for (const role of ALL_ROLES) {
    const query = `
      SELECT '${role}' as role, t.name, t.category, t.type
      FROM tags t
      JOIN ${role}_tags rt ON t.id = rt.tag_id
      WHERE t.name NOT LIKE '%{%'
      ORDER BY t.category, t.name
    `;
    
    try {
      const result = await pool.query(query);
      allTags.push(...result.rows);
    } catch (error) {
      console.log(`⚠️  No tags found for ${role} role`);
    }
  }

  // Create unique tag map
  const uniqueTags = new Map<string, TagAnalysis>();
  
  allTags.forEach(tag => {
    const key = `${tag.name}:${tag.category}`;
    if (!uniqueTags.has(key)) {
      uniqueTags.set(key, {
        tagName: tag.name,
        category: tag.category,
        type: tag.type,
        currentRoles: [],
        missingRoles: []
      });
    }
    
    const analysis = uniqueTags.get(key)!;
    if (!analysis.currentRoles.includes(tag.role)) {
      analysis.currentRoles.push(tag.role);
    }
  });

  // Determine missing roles for each tag
  uniqueTags.forEach(analysis => {
    analysis.missingRoles = ALL_ROLES.filter(role => !analysis.currentRoles.includes(role));
  });

  // Category analysis
  console.log('📊 TAG HARMONY ANALYSIS\n');
  console.log('='.repeat(50));

  const categories = new Map<string, TagAnalysis[]>();
  uniqueTags.forEach(analysis => {
    if (!categories.has(analysis.category)) {
      categories.set(analysis.category, []);
    }
    categories.get(analysis.category)!.push(analysis);
  });

  console.log('\n📈 SUMMARY BY CATEGORY:');
  categories.forEach((tags, category) => {
    const totalTags = tags.length;
    const completelyShared = tags.filter(t => t.missingRoles.length === 0).length;
    const partiallyShared = tags.filter(t => t.missingRoles.length > 0 && t.missingRoles.length < 3).length;
    const roleSpecific = tags.filter(t => t.missingRoles.length === 3).length;
    
    console.log(`\n${category.toUpperCase()}:`);
    console.log(`  Total tags: ${totalTags}`);
    console.log(`  Shared across all roles: ${completelyShared}`);
    console.log(`  Partially shared: ${partiallyShared}`);
    console.log(`  Role-specific: ${roleSpecific}`);
  });

  // Recommendations
  console.log('\n🎯 RECOMMENDATIONS FOR TAG HARMONY:\n');
  
  // Core tags that should be shared across all roles
  const coreSharedTags = [
    // Industry categories that apply to all creative roles
    'Technology', 'Fashion', 'Automotive', 'Travel', 'Gaming', 'Music', 
    'Health & Wellness', 'E-commerce', 'Entertainment', 'Non-profit',
    'Luxury Goods', 'Personal Care & Beauty', 'Sports & Recreation',
    
    // Style categories
    'Visual Storytelling', 'Naturalistic', 'Abstract', 'Performance-driven',
    'Indie', 'Drama', 'Visual', 'Action',
    
    // Technical skills
    'Natural Light', 'Performance Capture', 'CGI Integration', 'Studio',
    
    // Major brands
    'Nike', 'Adidas', 'Coca-Cola', 'Mercedes-Benz', 'Apple', 'Samsung',
    
    // Major locations
    'Los Angeles', 'New York', 'London', 'Paris', 'Tokyo', 'Berlin'
  ];

  console.log('🔄 Tags that should be added to missing roles:');
  
  let addCount = 0;
  categories.forEach((tags, category) => {
    const needsHarmony = tags.filter(t => 
      t.missingRoles.length > 0 && 
      (coreSharedTags.includes(t.tagName) || 
       ['Industry', 'Location', 'Brand', 'Style'].includes(category))
    );
    
    if (needsHarmony.length > 0) {
      console.log(`\n${category}:`);
      needsHarmony.forEach(tag => {
        console.log(`  "${tag.tagName}" missing from: ${tag.missingRoles.join(', ')}`);
        addCount += tag.missingRoles.length;
      });
    }
  });

  console.log(`\n📝 Total tag additions needed: ${addCount}`);
  
  return uniqueTags;
}

async function addMissingTags() {
  console.log('\n🚀 Starting to add missing tags for harmony...\n');
  
  const analysis = await analyzeTagHarmony();
  
  // Core tags that every role should have
  const universalTags = [
    // Essential industries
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
    
    // Essential styles
    { name: 'Visual Storytelling', category: 'Style', type: 'Self' },
    { name: 'Naturalistic', category: 'Style', type: 'Self' },
    { name: 'Abstract', category: 'Style', type: 'Self' },
    { name: 'Performance-driven', category: 'Style', type: 'Self' },
    { name: 'Indie', category: 'Style', type: 'Self' },
    { name: 'Drama', category: 'Style', type: 'Self' },
    { name: 'Visual', category: 'Style', type: 'Self' },
    
    // Essential technical
    { name: 'Natural Light', category: 'Technical', type: 'Self' },
    { name: 'Studio', category: 'Technical', type: 'Self' },
    
    // Major brands
    { name: 'Nike', category: 'Brand', type: 'Curator' },
    { name: 'Adidas', category: 'Brand', type: 'Curator' },
    { name: 'Coca-Cola', category: 'Brand', type: 'Curator' },
    { name: 'Mercedes-Benz', category: 'Brand', type: 'Curator' },
    { name: 'Samsung', category: 'Brand', type: 'Curator' },
    
    // Major locations
    { name: 'Los Angeles', category: 'Location', type: 'location' },
    { name: 'New York', category: 'Location', type: 'location' },
    { name: 'London', category: 'Location', type: 'location' },
    { name: 'Paris', category: 'Location', type: 'location' },
    { name: 'Tokyo', category: 'Location', type: 'location' },
  ];

  let totalAdded = 0;

  for (const role of ALL_ROLES) {
    console.log(`\n📝 Adding missing tags for ${role}s...`);
    
    for (const tag of universalTags) {
      try {
        // First, ensure the tag exists in the tags table
        const tagResult = await pool.query(
          'INSERT INTO tags (name, category, type) VALUES ($1, $2, $3) ON CONFLICT (name, category) DO UPDATE SET type = $3 RETURNING id',
          [tag.name, tag.category, tag.type]
        );
        
        const tagId = tagResult.rows[0].id;
        
        // Then add to role-specific table if not exists
        await pool.query(
          `INSERT INTO ${role}_tags (tag_id, ${role}_id) 
           SELECT $1, 1 
           WHERE NOT EXISTS (
             SELECT 1 FROM ${role}_tags WHERE tag_id = $1
           )`,
          [tagId]
        );
        
        totalAdded++;
        console.log(`  ✓ Added "${tag.name}" to ${role}s`);
      } catch (error) {
        // Tag might already exist for this role
        continue;
      }
    }
  }

  console.log(`\n🎉 Tag harmony process complete! Added ${totalAdded} tag associations.`);
  
  // Final verification
  console.log('\n🔍 Final verification...');
  await analyzeTagHarmony();
}

// Run the analysis and harmony fix
addMissingTags()
  .then(() => {
    console.log('\n✅ Tag harmony analysis and fixes completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error during tag harmony process:', error);
    process.exit(1);
  });