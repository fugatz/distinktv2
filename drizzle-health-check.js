#!/usr/bin/env node

/**
 * Drizzle Health Check Script
 * 
 * This script provides comprehensive diagnostics for Drizzle ORM schema alignment
 * and database connection health. Run it anytime to check for schema drift.
 * 
 * SECURITY NOTE: This script executes system commands and should only be run
 * in development environments by authorized users.
 */

import { spawn } from 'child_process';
import { readFileSync } from 'fs';

// Security check: Only run in development
if (process.env.NODE_ENV === 'production') {
  console.error('🚫 Health check script disabled in production for security reasons');
  process.exit(1);
}

console.log('🏥 DRIZZLE HEALTH CHECK STARTING...\n');

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runCommand(command, args = []) {
  return new Promise((resolve, reject) => {
    // Security: Validate command whitelist
    const allowedCommands = ['npx'];
    if (!allowedCommands.includes(command)) {
      reject(new Error(`Security: Command '${command}' not allowed`));
      return;
    }

    // Security: Validate drizzle-kit args
    if (command === 'npx' && args.length > 0) {
      const allowedDrizzleCommands = ['drizzle-kit'];
      if (!allowedDrizzleCommands.includes(args[0])) {
        reject(new Error(`Security: npx command '${args[0]}' not allowed`));
        return;
      }
    }

    const process = spawn(command, args, { 
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 30000 // 30 second timeout
    });
    let stdout = '';
    let stderr = '';

    process.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    process.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    process.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });

    process.on('error', (error) => {
      reject(error);
    });
  });
}

async function checkDatabaseConnection() {
  log('📡 Checking database connection...', 'blue');
  
  try {
    const result = await runCommand('npx', ['drizzle-kit', 'pull', '--config=drizzle.config.ts']);
    
    if (result.stdout.includes('✓')) {
      const tablesMatch = result.stdout.match(/\[✓\]\s+(\d+)\s+tables fetched/);
      const columnsMatch = result.stdout.match(/\[✓\]\s+(\d+)\s+columns fetched/);
      const indexesMatch = result.stdout.match(/\[✓\]\s+(\d+)\s+indexes fetched/);
      
      log('✅ Database connection: HEALTHY', 'green');
      if (tablesMatch) log(`   📊 Tables: ${tablesMatch[1]}`, 'green');
      if (columnsMatch) log(`   📋 Columns: ${columnsMatch[1]}`, 'green');
      if (indexesMatch) log(`   🔍 Indexes: ${indexesMatch[1]}`, 'green');
      return true;
    } else {
      log('❌ Database connection: FAILED', 'red');
      if (result.stderr) log(`   Error: ${result.stderr}`, 'red');
      return false;
    }
  } catch (error) {
    log('❌ Database connection: ERROR', 'red');
    log(`   ${error.message}`, 'red');
    return false;
  }
}

async function checkSchemaAlignment() {
  log('\n🔄 Checking schema alignment...', 'blue');
  
  try {
    // Use a timeout to prevent hanging on interactive prompts
    const result = await Promise.race([
      runCommand('npx', ['drizzle-kit', 'push', '--config=drizzle.config.ts']),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout - schema check taking too long')), 15000)
      )
    ]);
    
    const output = result.stdout + result.stderr;
    
    // Check for schema drift indicators
    const schemaDriftPatterns = [
      /Is .+ column .+ created or renamed/,
      /Do you want to create/,
      /Do you want to rename/,
      /Do you want to drop/
    ];
    
    const hasSchemaDrift = schemaDriftPatterns.some(pattern => pattern.test(output));
    
    if (hasSchemaDrift) {
      log('⚠️  Schema alignment: DRIFT DETECTED', 'yellow');
      log('   Schema definitions don\'t match database structure', 'yellow');
      
      // Extract specific issues
      const columnIssues = output.match(/Is (.+) column in (.+) table created or renamed/g);
      if (columnIssues) {
        log('   🔧 Column issues found:', 'yellow');
        columnIssues.forEach(issue => log(`     - ${issue}`, 'yellow'));
      }
      
      return false;
    } else if (output.includes('No schema changes')) {
      log('✅ Schema alignment: PERFECT', 'green');
      log('   Database schema matches code definitions', 'green');
      return true;
    } else {
      log('⚠️  Schema alignment: UNKNOWN', 'yellow');
      log('   Unable to determine schema status', 'yellow');
      return null;
    }
  } catch (error) {
    if (error.message.includes('Timeout')) {
      log('⚠️  Schema alignment: INTERACTIVE PROMPT DETECTED', 'yellow');
      log('   Drizzle is waiting for user input to resolve schema drift', 'yellow');
      log('   Run: npm run db:push (and answer the prompts)', 'yellow');
      return false;
    } else {
      log('❌ Schema alignment: ERROR', 'red');
      log(`   ${error.message}`, 'red');
      return false;
    }
  }
}

async function checkEnvironmentVariables() {
  log('\n🔧 Checking environment variables...', 'blue');
  
  const dbUrl = process.env.DATABASE_URL;
  
  if (!dbUrl) {
    log('❌ DATABASE_URL is not set', 'red');
    log('   Make sure you\'re using Replit\'s PostgreSQL add-on or set it manually', 'red');
    return false;
  } else {
    log('✅ DATABASE_URL: CONFIGURED', 'green');
    // Mask the connection string for security
    const maskedUrl = dbUrl.replace(/([^:]+:\/\/[^:]+:)[^@]+(@.+)/, '$1***$2');
    log(`   Connection: ${maskedUrl}`, 'green');
    return true;
  }
}

async function checkDrizzleConfig() {
  log('\n⚙️  Checking Drizzle configuration...', 'blue');
  
  try {
    const config = readFileSync('drizzle.config.ts', 'utf8');
    
    const checks = [
      { pattern: /schema:\s*["']\.\/shared\/schema\.ts["']/, name: 'Schema path' },
      { pattern: /dialect:\s*["']postgresql["']/, name: 'PostgreSQL dialect' },
      { pattern: /dbCredentials/, name: 'Database credentials' }
    ];
    
    let allGood = true;
    checks.forEach(check => {
      if (check.pattern.test(config)) {
        log(`   ✅ ${check.name}: configured`, 'green');
      } else {
        log(`   ❌ ${check.name}: missing or incorrect`, 'red');
        allGood = false;
      }
    });
    
    if (allGood) {
      log('✅ Drizzle configuration: VALID', 'green');
    } else {
      log('❌ Drizzle configuration: ISSUES FOUND', 'red');
    }
    
    return allGood;
  } catch (error) {
    log('❌ Drizzle configuration: FILE NOT FOUND', 'red');
    return false;
  }
}

async function generateHealthReport() {
  log('\n📋 HEALTH REPORT', 'bold');
  log('================', 'bold');
  
  const dbConnection = await checkDatabaseConnection();
  const envVars = await checkEnvironmentVariables();
  const drizzleConfig = await checkDrizzleConfig();
  const schemaAlignment = await checkSchemaAlignment();
  
  log('\n📊 SUMMARY', 'bold');
  log('==========', 'bold');
  
  const checks = [
    { name: 'Database Connection', status: dbConnection },
    { name: 'Environment Variables', status: envVars },
    { name: 'Drizzle Configuration', status: drizzleConfig },
    { name: 'Schema Alignment', status: schemaAlignment }
  ];
  
  checks.forEach(check => {
    const icon = check.status === true ? '✅' : check.status === false ? '❌' : '⚠️ ';
    const statusText = check.status === true ? 'PASS' : check.status === false ? 'FAIL' : 'WARN';
    log(`${icon} ${check.name}: ${statusText}`);
  });
  
  const overallHealth = checks.every(check => check.status === true);
  
  log('\n🎯 OVERALL HEALTH', 'bold');
  if (overallHealth) {
    log('✅ EXCELLENT - All systems operational', 'green');
  } else {
    log('⚠️  NEEDS ATTENTION - Some issues detected', 'yellow');
    log('\n🔧 RECOMMENDED ACTIONS:', 'blue');
    log('1. Fix any failed checks above', 'blue');
    log('2. Run: npm run db:push (to resolve schema drift)', 'blue');
    log('3. Re-run this health check to verify fixes', 'blue');
  }
  
  log('\n💡 TIP: Run this script regularly to catch schema drift early!', 'blue');
}

// Run the health check
generateHealthReport().catch(error => {
  log('\n💥 HEALTH CHECK FAILED', 'red');
  log(error.message, 'red');
  process.exit(1);
});