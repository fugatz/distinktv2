const { spawn } = require('child_process');
const path = require('path');

// Simple test using tsx to run TypeScript directly
const testScript = `
import { db } from './server/db.js';
import { sql, eq, count } from 'drizzle-orm';
import { users, directorProfiles, projects, tags } from './shared/schema.js';

async function testDrizzle() {
  console.log('🔍 Testing Drizzle ORM Connection...\\n');
  
  const results = [];
  
  try {
    // Test 1: Basic connection
    console.log('🔗 Testing Basic Database Connection...');
    const timeResult = await db.execute(sql\`SELECT NOW() as current_time\`);
    console.log(\`✅ Connection successful - Time: \${timeResult[0].current_time}\`);
    results.push({ test: 'Connection', status: 'PASS' });
    
    // Test 2: Schema access
    console.log('\\n📋 Testing Schema Access...');
    const userCount = await db.select({ count: count() }).from(users);
    console.log(\`✅ Users table: \${userCount[0].count} records\`);
    
    const directorCount = await db.select({ count: count() }).from(directorProfiles);
    console.log(\`✅ Director profiles: \${directorCount[0].count} records\`);
    
    const projectCount = await db.select({ count: count() }).from(projects);
    console.log(\`✅ Projects: \${projectCount[0].count} records\`);
    
    const tagCount = await db.select({ count: count() }).from(tags);
    console.log(\`✅ Tags: \${tagCount[0].count} records\`);
    
    results.push({ test: 'Schema Access', status: 'PASS' });
    
    // Test 3: Complex query with joins
    console.log('\\n🔗 Testing JOIN Operations...');
    const usersWithProfiles = await db.select({
      userId: users.id,
      userName: users.name,
      userRole: users.role,
      directorBio: directorProfiles.bio
    })
    .from(users)
    .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
    .limit(3);
    
    console.log(\`✅ JOIN query successful - Retrieved \${usersWithProfiles.length} records\`);
    usersWithProfiles.forEach(user => {
      console.log(\`   User: \${user.userName} (\${user.userRole}) - Bio: \${user.directorBio ? 'Has bio' : 'No bio'}\`);
    });
    
    results.push({ test: 'JOIN Operations', status: 'PASS' });
    
    // Test 4: Transaction
    console.log('\\n💳 Testing Transactions...');
    await db.transaction(async (tx) => {
      const testResult = await tx.execute(sql\`SELECT 1 as test_value\`);
      if (testResult[0].test_value !== 1) {
        throw new Error('Transaction test failed');
      }
    });
    console.log(\`✅ Transaction test successful\`);
    results.push({ test: 'Transactions', status: 'PASS' });
    
    // Test 5: Error handling
    console.log('\\n🚨 Testing Error Handling...');
    try {
      await db.execute(sql\`SELECT * FROM non_existent_table\`);
      console.log(\`❌ Error handling test failed - should have thrown error\`);
      results.push({ test: 'Error Handling', status: 'FAIL' });
    } catch (error) {
      console.log(\`✅ Error handling works - caught: \${error.message.substring(0, 50)}...\`);
      results.push({ test: 'Error Handling', status: 'PASS' });
    }
    
    // Summary
    console.log('\\n📊 Test Results Summary');
    console.log('=' .repeat(50));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    
    results.forEach(result => {
      const status = result.status === 'PASS' ? '✅' : '❌';
      console.log(\`\${status} \${result.test}: \${result.status}\`);
    });
    
    console.log('=' .repeat(50));
    console.log(\`Total Tests: \${results.length}\`);
    console.log(\`Passed: \${passed}\`);
    console.log(\`Failed: \${failed}\`);
    console.log(\`Success Rate: \${((passed / results.length) * 100).toFixed(1)}%\`);
    
    if (failed > 0) {
      console.log('\\n❌ Some tests failed. Drizzle ORM has issues.');
      process.exit(1);
    } else {
      console.log('\\n🎉 All tests passed! Drizzle ORM is working correctly.');
      process.exit(0);
    }
    
  } catch (error) {
    console.error(\`\\n💥 Critical error: \${error.message}\`);
    console.error(error.stack);
    process.exit(1);
  }
}

testDrizzle().catch(console.error);
`;

// Write the test script to a temporary file and run it
const fs = require('fs');
const tempFile = 'temp-drizzle-test.ts';

fs.writeFileSync(tempFile, testScript);

console.log('🚀 Running Drizzle ORM tests...\n');

// Run the test using tsx
const child = spawn('npx', ['tsx', tempFile], {
  stdio: 'inherit',
  env: { ...process.env }
});

child.on('close', (code) => {
  // Clean up temp file
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {
    // Ignore cleanup errors
  }
  
  if (code === 0) {
    console.log('\n✅ Drizzle ORM tests completed successfully');
  } else {
    console.log('\n❌ Drizzle ORM tests failed');
  }
  process.exit(code);
});

child.on('error', (error) => {
  console.error('Failed to start test process:', error);
  // Clean up temp file
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {
    // Ignore cleanup errors
  }
  process.exit(1);
});