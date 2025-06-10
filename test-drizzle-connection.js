#!/usr/bin/env node

const { drizzle } = require('drizzle-orm/node-postgres');
const { Pool } = require('pg');
const { sql, eq, count } = require('drizzle-orm');
const schema = require('./shared/schema.ts');

// Test configuration
const TEST_CONFIG = {
  timeoutMs: 10000,
  retryAttempts: 3,
  testUser: {
    email: 'test-drizzle@example.com',
    password: 'test123456',
    name: 'Drizzle Test User',
    role: 'client'
  }
};

class DrizzleConnectionTester {
  constructor() {
    this.results = [];
    this.pool = null;
    this.db = null;
  }

  async initialize() {
    console.log('🔍 Testing Drizzle ORM Connection...\n');

    // Check environment variables
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    console.log('✅ DATABASE_URL found');
    console.log(`📍 Database URL: ${process.env.DATABASE_URL.replace(/:[^:@]*@/, ':****@')}\n`);

    // Initialize connection
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: TEST_CONFIG.timeoutMs,
      idleTimeoutMillis: 30000,
      max: 5,
    });

    this.db = drizzle(this.pool, { schema });
    console.log('✅ Drizzle ORM initialized\n');
  }

  async testBasicConnection() {
    console.log('🔗 Testing Basic Database Connection...');
    
    try {
      const result = await this.db.execute(sql`SELECT NOW() as current_time, version() as pg_version`);
      const { current_time, pg_version } = result[0];
      
      console.log(`✅ Connection successful`);
      console.log(`⏰ Database time: ${current_time}`);
      console.log(`🐘 PostgreSQL version: ${pg_version.split(',')[0]}\n`);
      
      this.results.push({ test: 'Basic Connection', status: 'PASS' });
    } catch (error) {
      console.log(`❌ Connection failed: ${error.message}\n`);
      this.results.push({ test: 'Basic Connection', status: 'FAIL', error: error.message });
      throw error;
    }
  }

  async testSchemaAccess() {
    console.log('📋 Testing Schema Access...');
    
    try {
      // Test accessing multiple tables to verify schema is properly loaded
      const tableTests = [
        { name: 'users', table: schema.users },
        { name: 'director_profiles', table: schema.directorProfiles },
        { name: 'projects', table: schema.projects },
        { name: 'tags', table: schema.tags },
        { name: 'companies', table: schema.companies }
      ];

      for (const { name, table } of tableTests) {
        const result = await this.db.select({ count: count() }).from(table);
        console.log(`✅ ${name}: ${result[0].count} records`);
      }
      
      console.log('');
      this.results.push({ test: 'Schema Access', status: 'PASS' });
    } catch (error) {
      console.log(`❌ Schema access failed: ${error.message}\n`);
      this.results.push({ test: 'Schema Access', status: 'FAIL', error: error.message });
    }
  }

  async testCRUDOperations() {
    console.log('🔄 Testing CRUD Operations...');
    
    let testUserId = null;
    
    try {
      // CREATE: Insert a test user
      console.log('📝 Testing INSERT...');
      const [newUser] = await this.db.insert(schema.users)
        .values({
          email: TEST_CONFIG.testUser.email,
          password: TEST_CONFIG.testUser.password,
          name: TEST_CONFIG.testUser.name,
          role: TEST_CONFIG.testUser.role
        })
        .returning();
      
      testUserId = newUser.id;
      console.log(`✅ INSERT successful - User ID: ${testUserId}`);

      // READ: Select the test user
      console.log('📖 Testing SELECT...');
      const users = await this.db.select()
        .from(schema.users)
        .where(eq(schema.users.id, testUserId));
      
      if (users.length === 1 && users[0].email === TEST_CONFIG.testUser.email) {
        console.log(`✅ SELECT successful - Found user: ${users[0].name}`);
      } else {
        throw new Error('SELECT returned unexpected results');
      }

      // UPDATE: Modify the test user
      console.log('✏️ Testing UPDATE...');
      const updatedName = 'Updated Drizzle Test User';
      await this.db.update(schema.users)
        .set({ name: updatedName })
        .where(eq(schema.users.id, testUserId));

      const [updatedUser] = await this.db.select()
        .from(schema.users)
        .where(eq(schema.users.id, testUserId));

      if (updatedUser.name === updatedName) {
        console.log(`✅ UPDATE successful - Name changed to: ${updatedUser.name}`);
      } else {
        throw new Error('UPDATE did not modify the record correctly');
      }

      this.results.push({ test: 'CRUD Operations', status: 'PASS' });
      console.log('');
      
    } catch (error) {
      console.log(`❌ CRUD operations failed: ${error.message}\n`);
      this.results.push({ test: 'CRUD Operations', status: 'FAIL', error: error.message });
    } finally {
      // DELETE: Clean up test user
      if (testUserId) {
        try {
          console.log('🗑️ Cleaning up test data...');
          await this.db.delete(schema.users)
            .where(eq(schema.users.id, testUserId));
          console.log(`✅ DELETE successful - Cleaned up user ID: ${testUserId}\n`);
        } catch (cleanupError) {
          console.log(`⚠️ Cleanup failed: ${cleanupError.message}\n`);
        }
      }
    }
  }

  async testComplexQueries() {
    console.log('🔍 Testing Complex Queries...');
    
    try {
      // Test JOIN operations
      console.log('🔗 Testing JOIN queries...');
      const usersWithProfiles = await this.db.select({
        userId: schema.users.id,
        userName: schema.users.name,
        userRole: schema.users.role,
        directorBio: schema.directorProfiles.bio,
        directorLocation: schema.directorProfiles.location
      })
      .from(schema.users)
      .leftJoin(schema.directorProfiles, eq(schema.users.id, schema.directorProfiles.userId))
      .limit(5);
      
      console.log(`✅ JOIN query successful - Retrieved ${usersWithProfiles.length} records`);

      // Test aggregation
      console.log('📊 Testing aggregation queries...');
      const userStats = await this.db.select({
        role: schema.users.role,
        count: count()
      })
      .from(schema.users)
      .groupBy(schema.users.role);
      
      console.log(`✅ Aggregation successful - Found ${userStats.length} user roles:`);
      userStats.forEach(stat => {
        console.log(`   ${stat.role}: ${stat.count} users`);
      });

      // Test transactions
      console.log('💳 Testing transactions...');
      await this.db.transaction(async (tx) => {
        const testResult = await tx.execute(sql`SELECT 1 as test_value`);
        if (testResult[0].test_value !== 1) {
          throw new Error('Transaction test failed');
        }
      });
      
      console.log(`✅ Transaction test successful`);
      console.log('');
      
      this.results.push({ test: 'Complex Queries', status: 'PASS' });
    } catch (error) {
      console.log(`❌ Complex queries failed: ${error.message}\n`);
      this.results.push({ test: 'Complex Queries', status: 'FAIL', error: error.message });
    }
  }

  async testPerformance() {
    console.log('⚡ Testing Performance...');
    
    try {
      const startTime = Date.now();
      
      // Run multiple concurrent queries to test connection pooling
      const promises = Array(10).fill().map(async (_, i) => {
        return await this.db.execute(sql`SELECT ${i} as query_num, pg_sleep(0.1)`);
      });
      
      await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      console.log(`✅ Performance test completed in ${duration}ms`);
      console.log(`📊 Average query time: ${(duration / 10).toFixed(2)}ms`);
      console.log('');
      
      this.results.push({ test: 'Performance', status: 'PASS', duration });
    } catch (error) {
      console.log(`❌ Performance test failed: ${error.message}\n`);
      this.results.push({ test: 'Performance', status: 'FAIL', error: error.message });
    }
  }

  async cleanup() {
    console.log('🧹 Cleaning up connections...');
    
    if (this.pool) {
      await this.pool.end();
      console.log('✅ Database pool closed');
    }
  }

  generateReport() {
    console.log('\n📊 Test Results Summary');
    console.log('=' .repeat(50));
    
    const passed = this.results.filter(r => r.status === 'PASS').length;
    const failed = this.results.filter(r => r.status === 'FAIL').length;
    
    this.results.forEach(result => {
      const status = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${status} ${result.test}: ${result.status}`);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
      if (result.duration) {
        console.log(`   Duration: ${result.duration}ms`);
      }
    });
    
    console.log('=' .repeat(50));
    console.log(`Total Tests: ${this.results.length}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Success Rate: ${((passed / this.results.length) * 100).toFixed(1)}%`);
    
    if (failed > 0) {
      console.log('\n❌ Some tests failed. Check the errors above for details.');
      process.exit(1);
    } else {
      console.log('\n🎉 All tests passed! Drizzle ORM is working correctly.');
    }
  }
}

// Main execution
async function runTests() {
  const tester = new DrizzleConnectionTester();
  
  try {
    await tester.initialize();
    await tester.testBasicConnection();
    await tester.testSchemaAccess();
    await tester.testCRUDOperations();
    await tester.testComplexQueries();
    await tester.testPerformance();
    
  } catch (error) {
    console.error(`\n💥 Critical error: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await tester.cleanup();
    tester.generateReport();
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('\n💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('\n💥 Uncaught Exception:', error);
  process.exit(1);
});

// Run the tests
runTests().catch(console.error);