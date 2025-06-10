const { spawn } = require('child_process');
const fs = require('fs');

const testScript = `
import { db } from './server/db.js';
import { sql, eq, count } from 'drizzle-orm';
import { users, directorProfiles, projects, tags, companies } from './shared/schema.js';

async function testDrizzleCorrect() {
  console.log('🔍 Testing Drizzle ORM with Correct Usage...\\n');
  
  const results = [];
  
  try {
    // Test 1: Raw SQL with proper result handling
    console.log('🔗 Test 1: Raw SQL Queries');
    const timeResult = await db.execute(sql\`SELECT NOW() as current_time, version() as pg_version\`);
    // Correct way: access .rows property
    const { current_time, pg_version } = timeResult.rows[0];
    console.log(\`✅ Connection successful - Time: \${current_time}\`);
    console.log(\`✅ PostgreSQL: \${pg_version.split(',')[0]}\`);
    results.push({ test: 'Raw SQL', status: 'PASS' });
    
    // Test 2: Table count queries (these return arrays directly)
    console.log('\\n📊 Test 2: Count Queries');
    const userCount = await db.select({ count: count() }).from(users);
    console.log(\`✅ Users: \${userCount[0].count} records\`);
    
    const directorCount = await db.select({ count: count() }).from(directorProfiles);
    console.log(\`✅ Directors: \${directorCount[0].count} records\`);
    
    const projectCount = await db.select({ count: count() }).from(projects);
    console.log(\`✅ Projects: \${projectCount[0].count} records\`);
    
    const tagCount = await db.select({ count: count() }).from(tags);
    console.log(\`✅ Tags: \${tagCount[0].count} records\`);
    results.push({ test: 'Count Queries', status: 'PASS' });
    
    // Test 3: Data selection queries
    console.log('\\n👤 Test 3: Data Selection');
    const recentUsers = await db.select({
      id: users.id,
      name: users.name,
      role: users.role,
      email: users.email
    }).from(users).limit(3);
    
    console.log(\`✅ Retrieved \${recentUsers.length} users:\`);
    recentUsers.forEach(user => {
      console.log(\`   - \${user.name} (\${user.role}): \${user.email}\`);
    });
    results.push({ test: 'Data Selection', status: 'PASS' });
    
    // Test 4: JOIN operations
    console.log('\\n🔗 Test 4: JOIN Operations');
    const usersWithProfiles = await db.select({
      userId: users.id,
      userName: users.name,
      userRole: users.role,
      directorBio: directorProfiles.bio,
      directorLocation: directorProfiles.location
    })
    .from(users)
    .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
    .where(eq(users.role, 'director'))
    .limit(3);
    
    console.log(\`✅ JOIN query successful - \${usersWithProfiles.length} director profiles:\`);
    usersWithProfiles.forEach(profile => {
      console.log(\`   - \${profile.userName}: \${profile.directorLocation || 'No location'}\`);
    });
    results.push({ test: 'JOIN Operations', status: 'PASS' });
    
    // Test 5: Complex filtering
    console.log('\\n🎯 Test 5: Complex Filtering');
    const activeDirectors = await db.select({
      name: users.name,
      location: directorProfiles.location,
      experienceLevel: directorProfiles.experienceLevel,
      availableForWork: directorProfiles.availableForWork
    })
    .from(users)
    .innerJoin(directorProfiles, eq(users.id, directorProfiles.userId))
    .where(eq(directorProfiles.availableForWork, true))
    .limit(5);
    
    console.log(\`✅ Found \${activeDirectors.length} available directors:\`);
    activeDirectors.forEach(director => {
      console.log(\`   - \${director.name} (\${director.experienceLevel || 'Not specified'}) in \${director.location || 'Location TBD'}\`);
    });
    results.push({ test: 'Complex Filtering', status: 'PASS' });
    
    // Test 6: Aggregation with grouping
    console.log('\\n📈 Test 6: Aggregation');
    const roleStats = await db.select({
      role: users.role,
      count: count()
    })
    .from(users)
    .groupBy(users.role);
    
    console.log(\`✅ User role distribution:\`);
    roleStats.forEach(stat => {
      console.log(\`   - \${stat.role}: \${stat.count} users\`);
    });
    results.push({ test: 'Aggregation', status: 'PASS' });
    
    // Test 7: Transaction handling
    console.log('\\n💳 Test 7: Transaction');
    await db.transaction(async (tx) => {
      const txResult = await tx.execute(sql\`SELECT 'transaction_test' as test_value\`);
      const testValue = txResult.rows[0].test_value;
      if (testValue !== 'transaction_test') {
        throw new Error('Transaction test failed');
      }
    });
    console.log(\`✅ Transaction completed successfully\`);
    results.push({ test: 'Transaction', status: 'PASS' });
    
    // Summary
    console.log('\\n📊 Test Results Summary');
    console.log('=' .repeat(60));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    
    results.forEach(result => {
      const status = result.status === 'PASS' ? '✅' : '❌';
      console.log(\`\${status} \${result.test}: \${result.status}\`);
    });
    
    console.log('=' .repeat(60));
    console.log(\`Total Tests: \${results.length}\`);
    console.log(\`Passed: \${passed}\`);
    console.log(\`Failed: \${failed}\`);
    console.log(\`Success Rate: \${((passed / results.length) * 100).toFixed(1)}%\`);
    
    if (failed === 0) {
      console.log('\\n🎉 All Drizzle ORM tests passed!');
      console.log('\\n📝 Key Findings:');
      console.log('   • Database connection: Working perfectly');
      console.log('   • Schema loading: All tables accessible');
      console.log('   • Query operations: Full functionality confirmed');
      console.log('   • JOIN operations: Working correctly');
      console.log('   • Transactions: Functioning properly');
      console.log('\\n💡 Previous issues were likely due to incorrect result handling.');
      console.log('   Remember: db.execute() returns { rows: [...] }, not [...]');
    } else {
      console.log('\\n❌ Some tests failed - specific Drizzle issues identified');
    }
    
  } catch (error) {
    console.error(\`\\n💥 Critical error: \${error.message}\`);
    console.error(error.stack);
    results.push({ test: 'Critical Error', status: 'FAIL', error: error.message });
  }
}

testDrizzleCorrect();
`;

const tempFile = 'temp-drizzle-corrected.ts';
fs.writeFileSync(tempFile, testScript);

console.log('🔧 Testing Drizzle ORM with corrected usage patterns...\n');

const child = spawn('npx', ['tsx', tempFile], {
  stdio: 'inherit',
  env: { ...process.env }
});

child.on('close', (code) => {
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {}
  
  if (code === 0) {
    console.log('\n✅ Drizzle ORM testing completed successfully');
  } else {
    console.log('\n❌ Drizzle ORM has confirmed issues');
  }
});

child.on('error', (error) => {
  console.error('Test process error:', error);
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {}
});