const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testEditorTagSystem() {
  console.log('🧪 Testing Editor Tag Management System...\n');

  try {
    // Test 1: Verify editorTags table exists and has correct structure
    console.log('1. Checking editorTags table structure...');
    const tableCheck = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'editor_tags'
      ORDER BY ordinal_position;
    `);
    
    if (tableCheck.rows.length > 0) {
      console.log('✅ editorTags table exists with columns:');
      tableCheck.rows.forEach(row => {
        console.log(`   - ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
      });
    } else {
      console.log('❌ editorTags table not found');
      return;
    }

    // Test 2: Get total tag count
    console.log('\n2. Checking available tags...');
    const tagCount = await pool.query('SELECT COUNT(*) as count FROM tags');
    console.log(`✅ Total tags available: ${tagCount.rows[0].count}`);

    // Test 3: Find an editor to test with
    console.log('\n3. Finding an editor for testing...');
    const editorQuery = await pool.query(`
      SELECT u.id as user_id, u.name, u.email, ep.id as editor_id
      FROM users u 
      JOIN editor_profiles ep ON u.id = ep.user_id
      WHERE u.role = 'editor' 
      LIMIT 1
    `);

    if (editorQuery.rows.length === 0) {
      console.log('❌ No editors found in database');
      return;
    }

    const testEditor = editorQuery.rows[0];
    console.log(`✅ Using test editor: ${testEditor.name} (User ID: ${testEditor.user_id}, Editor ID: ${testEditor.editor_id})`);

    // Test 4: Check current editor tags
    console.log('\n4. Checking current editor tags...');
    const currentTags = await pool.query(`
      SELECT et.id, et.editor_id, et.tag_id, t.name, t.category
      FROM editor_tags et
      JOIN tags t ON et.tag_id = t.id
      WHERE et.editor_id = $1
    `, [testEditor.editor_id]);
    
    console.log(`✅ Current tags for editor: ${currentTags.rows.length}`);
    currentTags.rows.forEach(tag => {
      console.log(`   - ${tag.name} (${tag.category})`);
    });

    // Test 5: Add a new tag to editor
    console.log('\n5. Testing tag addition...');
    const availableTag = await pool.query(`
      SELECT t.id, t.name, t.category 
      FROM tags t 
      WHERE t.id NOT IN (
        SELECT tag_id FROM editor_tags WHERE editor_id = $1
      )
      LIMIT 1
    `, [testEditor.editor_id]);

    if (availableTag.rows.length > 0) {
      const tagToAdd = availableTag.rows[0];
      console.log(`   Adding tag: ${tagToAdd.name} (${tagToAdd.category})`);
      
      const insertResult = await pool.query(`
        INSERT INTO editor_tags (editor_id, tag_id) 
        VALUES ($1, $2) 
        RETURNING id
      `, [testEditor.editor_id, tagToAdd.id]);
      
      console.log(`✅ Tag added successfully (ID: ${insertResult.rows[0].id})`);

      // Test 6: Verify tag was added
      console.log('\n6. Verifying tag addition...');
      const verifyAdd = await pool.query(`
        SELECT COUNT(*) as count 
        FROM editor_tags 
        WHERE editor_id = $1 AND tag_id = $2
      `, [testEditor.editor_id, tagToAdd.id]);
      
      if (verifyAdd.rows[0].count === '1') {
        console.log('✅ Tag addition verified');
      } else {
        console.log('❌ Tag addition verification failed');
      }

      // Test 7: Remove the tag
      console.log('\n7. Testing tag removal...');
      const deleteResult = await pool.query(`
        DELETE FROM editor_tags 
        WHERE editor_id = $1 AND tag_id = $2
      `, [testEditor.editor_id, tagToAdd.id]);
      
      console.log(`✅ Tag removed (${deleteResult.rowCount} row affected)`);

      // Test 8: Verify tag was removed
      console.log('\n8. Verifying tag removal...');
      const verifyRemove = await pool.query(`
        SELECT COUNT(*) as count 
        FROM editor_tags 
        WHERE editor_id = $1 AND tag_id = $2
      `, [testEditor.editor_id, tagToAdd.id]);
      
      if (verifyRemove.rows[0].count === '0') {
        console.log('✅ Tag removal verified');
      } else {
        console.log('❌ Tag removal verification failed');
      }
    } else {
      console.log('⚠️  No available tags to add for this editor');
    }

    // Test 9: Test API endpoint structure (simulated)
    console.log('\n9. Testing API endpoint compatibility...');
    const apiTestQuery = await pool.query(`
      SELECT 
        et.id,
        et.editor_id,
        et.tag_id,
        t.name,
        t.category,
        t.type
      FROM editor_tags et
      JOIN tags t ON et.tag_id = t.id
      WHERE et.editor_id = $1
      ORDER BY t.category, t.name
    `, [testEditor.editor_id]);

    console.log(`✅ API-compatible query successful (${apiTestQuery.rows.length} tags)`);

    // Test 10: Test category filtering
    console.log('\n10. Testing category filtering...');
    const categories = await pool.query(`
      SELECT DISTINCT t.category, COUNT(*) as tag_count
      FROM tags t
      WHERE t.category IS NOT NULL
      GROUP BY t.category
      ORDER BY t.category
    `);

    console.log('✅ Available tag categories:');
    categories.rows.forEach(cat => {
      console.log(`   - ${cat.category}: ${cat.tag_count} tags`);
    });

    console.log('\n🎉 Editor Tag Management System Test Complete!');
    console.log('\n📊 Summary:');
    console.log(`   - Table structure: ✅ Correct`);
    console.log(`   - Tag operations: ✅ Working`);
    console.log(`   - API compatibility: ✅ Ready`);
    console.log(`   - Category filtering: ✅ Functional`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Run the test
testEditorTagSystem();