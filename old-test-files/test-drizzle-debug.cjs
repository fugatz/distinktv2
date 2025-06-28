const { spawn } = require('child_process');
const fs = require('fs');

const testScript = `
import { db } from './server/db.js';
import { sql } from 'drizzle-orm';

async function debugDrizzle() {
  console.log('🔍 Debugging Drizzle ORM Issues...\\n');
  
  try {
    console.log('Step 1: Testing db object...');
    console.log('db object type:', typeof db);
    console.log('db object keys:', Object.keys(db));
    
    console.log('\\nStep 2: Testing basic SQL execution...');
    const result = await db.execute(sql\`SELECT 1 as test_number\`);
    console.log('Execute result type:', typeof result);
    console.log('Execute result length:', result?.length);
    console.log('Execute result structure:', JSON.stringify(result, null, 2));
    
    if (result && result.length > 0) {
      console.log('First row:', result[0]);
      console.log('First row keys:', Object.keys(result[0] || {}));
    }
    
    console.log('\\nStep 3: Testing different query methods...');
    
    // Try with .query method if it exists
    if (typeof db.query === 'function') {
      console.log('Testing db.query method...');
      const queryResult = await db.query.execute(sql\`SELECT 2 as test_number\`);
      console.log('Query result:', JSON.stringify(queryResult, null, 2));
    }
    
    // Try accessing schema
    console.log('\\nStep 4: Testing schema import...');
    const schema = await import('./shared/schema.js');
    console.log('Schema keys:', Object.keys(schema).slice(0, 10));
    
    if (schema.users) {
      console.log('\\nStep 5: Testing table queries...');
      try {
        const userQuery = db.select().from(schema.users).limit(1);
        console.log('Query object created successfully');
        
        const users = await userQuery;
        console.log('Users query result type:', typeof users);
        console.log('Users query result length:', users?.length);
        console.log('First user structure:', users?.[0] ? Object.keys(users[0]) : 'No users found');
      } catch (tableError) {
        console.log('Table query error:', tableError.message);
      }
    }
    
    console.log('\\n✅ Drizzle debugging completed');
    
  } catch (error) {
    console.error('💥 Drizzle error details:');
    console.error('Message:', error.message);
    console.error('Stack:', error.stack);
    console.error('Error type:', error.constructor.name);
  }
}

debugDrizzle();
`;

const tempFile = 'temp-drizzle-debug.ts';
fs.writeFileSync(tempFile, testScript);

console.log('🔍 Debugging Drizzle ORM...\n');

const child = spawn('npx', ['tsx', tempFile], {
  stdio: 'inherit',
  env: { ...process.env }
});

child.on('close', (code) => {
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {}
  
  console.log(`\nDrizzle debug completed with code: ${code}`);
});

child.on('error', (error) => {
  console.error('Debug process error:', error);
  try {
    fs.unlinkSync(tempFile);
  } catch (e) {}
});