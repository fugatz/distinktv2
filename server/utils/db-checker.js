
const { Client, Pool } = require('pg');

async function checkDatabaseConnection() {
  console.log('🔍 Checking database connection...');
  
  // Check if DATABASE_URL exists
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL environment variable not found');
    console.log('💡 Make sure you have created a PostgreSQL database in Replit');
    return false;
  }
  
  console.log('✅ DATABASE_URL found');
  console.log(`📍 Database URL: ${process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`);
  
  // Test basic connection
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    console.log('🔌 Attempting to connect...');
    await client.connect();
    console.log('✅ Database connection successful');
    
    // Test query
    const result = await client.query('SELECT NOW() as current_time, version() as postgres_version');
    console.log('✅ Query test successful');
    console.log(`⏰ Current time: ${result.rows[0].current_time}`);
    console.log(`🐘 PostgreSQL version: ${result.rows[0].postgres_version.split(' ')[0]}`);
    
    // Check if tables exist (basic schema check)
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    console.log(`📊 Found ${tablesResult.rows.length} tables in public schema:`);
    tablesResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Database connection failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.code === 'ENOTFOUND') {
      console.log('💡 DNS resolution failed - check if database is properly configured');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('💡 Connection refused - database may be sleeping or unavailable');
    } else if (error.code === '28P01') {
      console.log('💡 Authentication failed - check database credentials');
    } else if (error.code === '3D000') {
      console.log('💡 Database does not exist - check database name');
    }
    
    return false;
    
  } finally {
    await client.end();
  }
}

async function checkConnectionPool() {
  console.log('\n🏊 Testing connection pooling...');
  
  const poolUrl = process.env.DATABASE_URL.replace('.us-east-2', '-pooler.us-east-2');
  const pool = new Pool({
    connectionString: poolUrl,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
  
  try {
    const client = await pool.connect();
    console.log('✅ Connection pool working');
    const result = await client.query('SELECT 1 as test');
    console.log('✅ Pool query successful');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Connection pool failed:');
    console.error(`   Error: ${error.message}`);
    return false;
  } finally {
    await pool.end();
  }
}

async function runDatabaseDiagnostics() {
  console.log('🚀 Starting database diagnostics...\n');
  
  const basicConnectionOk = await checkDatabaseConnection();
  const poolConnectionOk = await checkConnectionPool();
  
  console.log('\n📋 Summary:');
  console.log(`Basic Connection: ${basicConnectionOk ? '✅' : '❌'}`);
  console.log(`Pool Connection: ${poolConnectionOk ? '✅' : '❌'}`);
  
  if (!basicConnectionOk) {
    console.log('\n🔧 Troubleshooting steps:');
    console.log('1. Create a PostgreSQL database in Replit (Database tab)');
    console.log('2. Make sure DATABASE_URL is set in environment variables');
    console.log('3. Check if database is sleeping (it sleeps after 5 minutes of inactivity)');
    console.log('4. Try restarting your Repl');
  }
  
  return basicConnectionOk && poolConnectionOk;
}

module.exports = {
  checkDatabaseConnection,
  checkConnectionPool,
  runDatabaseDiagnostics
};
