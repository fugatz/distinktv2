const { Pool } = require('pg');

async function testDirectConnection() {
  console.log('Testing direct PostgreSQL connection...\n');
  
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL environment variable not found');
    process.exit(1);
  }
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });
  
  try {
    // Test basic connection
    console.log('🔗 Testing raw PostgreSQL connection...');
    const client = await pool.connect();
    
    const timeResult = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log(`✅ Connection successful`);
    console.log(`⏰ Database time: ${timeResult.rows[0].current_time}`);
    console.log(`🐘 PostgreSQL: ${timeResult.rows[0].pg_version.split(',')[0]}\n`);
    
    // Test table existence
    console.log('📋 Checking table existence...');
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log(`✅ Found ${tablesResult.rows.length} tables:`);
    tablesResult.rows.slice(0, 10).forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    if (tablesResult.rows.length > 10) {
      console.log(`   ... and ${tablesResult.rows.length - 10} more`);
    }
    
    // Test specific tables from schema
    console.log('\n🔍 Testing specific tables...');
    const criticalTables = ['users', 'director_profiles', 'projects', 'tags'];
    
    for (const tableName of criticalTables) {
      try {
        const countResult = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
        console.log(`✅ ${tableName}: ${countResult.rows[0].count} records`);
      } catch (error) {
        console.log(`❌ ${tableName}: ${error.message}`);
      }
    }
    
    client.release();
    
    console.log('\n🎉 Direct PostgreSQL connection working correctly');
    
  } catch (error) {
    console.error(`💥 Connection failed: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testDirectConnection();