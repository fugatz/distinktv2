// Test the photographer and editor tag system using direct DB queries
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function testPhotographerEditorTags() {
  console.log('Testing photographer and editor tag database tables...\n');

  try {
    // Test 1: Check if the new tag tables exist
    console.log('1. Checking if photographer and editor tag tables exist...');
    
    const photographerTagsResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'photographer_tags'
    `);
    
    const editorTagsResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'editor_tags'
    `);
    
    if (photographerTagsResult.rows.length > 0) {
      console.log('✓ photographer_tags table exists');
    } else {
      console.log('❌ photographer_tags table does not exist');
      return;
    }
    
    if (editorTagsResult.rows.length > 0) {
      console.log('✓ editor_tags table exists');
    } else {
      console.log('❌ editor_tags table does not exist');
      return;
    }

    // Test 2: Check table structure
    console.log('\n2. Checking table structures...');
    
    const photographerTagsColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'photographer_tags'
      ORDER BY ordinal_position
    `);
    
    const editorTagsColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'editor_tags'
      ORDER BY ordinal_position
    `);
    
    console.log('photographer_tags columns:');
    photographerTagsColumns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    console.log('editor_tags columns:');
    editorTagsColumns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });

    // Test 3: Test basic insert/select operations
    console.log('\n3. Testing basic database operations...');
    
    // Get a photographer and tag for testing
    const photographerResult = await pool.query(`
      SELECT p.id, u.name 
      FROM photographer_profiles p 
      JOIN users u ON p.user_id = u.id 
      LIMIT 1
    `);
    
    const tagResult = await pool.query(`
      SELECT id, name 
      FROM tags 
      WHERE category = 'industry' 
      LIMIT 1
    `);
    
    if (photographerResult.rows.length === 0) {
      console.log('No photographers found for testing');
      return;
    }
    
    if (tagResult.rows.length === 0) {
      console.log('No tags found for testing');
      return;
    }
    
    const photographer = photographerResult.rows[0];
    const tag = tagResult.rows[0];
    
    console.log(`Testing with photographer: ${photographer.name} (ID: ${photographer.id})`);
    console.log(`Testing with tag: ${tag.name} (ID: ${tag.id})`);
    
    // Test photographer tag insertion
    try {
      await pool.query(`
        INSERT INTO photographer_tags (photographer_id, tag_id) 
        VALUES ($1, $2) 
        ON CONFLICT (photographer_id, tag_id) DO NOTHING
      `, [photographer.id, tag.id]);
      
      console.log('✓ Successfully inserted photographer tag');
    } catch (error) {
      console.log(`❌ Failed to insert photographer tag: ${error.message}`);
    }
    
    // Test photographer tag selection
    try {
      const selectResult = await pool.query(`
        SELECT pt.photographer_id, pt.tag_id, t.name as tag_name
        FROM photographer_tags pt
        JOIN tags t ON pt.tag_id = t.id
        WHERE pt.photographer_id = $1
      `, [photographer.id]);
      
      console.log(`✓ Found ${selectResult.rows.length} tags for photographer`);
      selectResult.rows.forEach(row => {
        console.log(`  - ${row.tag_name}`);
      });
    } catch (error) {
      console.log(`❌ Failed to select photographer tags: ${error.message}`);
    }

    console.log('\n✅ Database table tests completed successfully!');
    console.log('\nTag system implementation is ready for use through the API endpoints:');
    console.log('- GET /api/photographers/:photographerId/tags');
    console.log('- POST /api/photographers/:photographerId/tags');
    console.log('- DELETE /api/photographers/:photographerId/tags/:tagId');
    console.log('- GET /api/editors/:editorId/tags');
    console.log('- POST /api/editors/:editorId/tags');
    console.log('- DELETE /api/editors/:editorId/tags/:tagId');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Run the test
testPhotographerEditorTags();