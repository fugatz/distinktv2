#!/usr/bin/env ts-node

import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import path from 'path';

// Test runner configuration
interface TestConfig {
  testType: 'integration' | 'performance' | 'all';
  verbose: boolean;
  coverage: boolean;
  parallel: boolean;
  maxWorkers: number;
  timeout: number;
  retries: number;
  bail: boolean;
  watch: boolean;
  updateSnapshots: boolean;
  debugMode: boolean;
  generateReport: boolean;
}

// Default configuration
const defaultConfig: TestConfig = {
  testType: 'all',
  verbose: true,
  coverage: true,
  parallel: true,
  maxWorkers: 4,
  timeout: 60000,
  retries: 2,
  bail: false,
  watch: false,
  updateSnapshots: false,
  debugMode: false,
  generateReport: true
};

// Parse command line arguments
function parseArgs(): TestConfig {
  const args = process.argv.slice(2);
  const config = { ...defaultConfig };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--integration':
        config.testType = 'integration';
        break;
      case '--performance':
        config.testType = 'performance';
        break;
      case '--all':
        config.testType = 'all';
        break;
      case '--no-verbose':
        config.verbose = false;
        break;
      case '--no-coverage':
        config.coverage = false;
        break;
      case '--no-parallel':
        config.parallel = false;
        break;
      case '--max-workers':
        config.maxWorkers = parseInt(args[++i]) || 4;
        break;
      case '--timeout':
        config.timeout = parseInt(args[++i]) || 60000;
        break;
      case '--retries':
        config.retries = parseInt(args[++i]) || 2;
        break;
      case '--bail':
        config.bail = true;
        break;
      case '--watch':
        config.watch = true;
        break;
      case '--update-snapshots':
        config.updateSnapshots = true;
        break;
      case '--debug':
        config.debugMode = true;
        break;
      case '--no-report':
        config.generateReport = false;
        break;
      case '--help':
        printHelp();
        process.exit(0);
        break;
      default:
        console.warn(`Unknown argument: ${arg}`);
        break;
    }
  }
  
  return config;
}

// Print help information
function printHelp() {
  console.log(`
Integration Test Runner

Usage: ts-node run-integration-tests.ts [options]

Options:
  --integration          Run only integration tests
  --performance          Run only performance tests  
  --all                  Run all tests (default)
  --no-verbose           Disable verbose output
  --no-coverage          Disable coverage collection
  --no-parallel          Disable parallel execution
  --max-workers <n>      Set maximum worker processes (default: 4)
  --timeout <ms>         Set test timeout (default: 60000)
  --retries <n>          Set retry attempts (default: 2)
  --bail                 Stop on first failure
  --watch                Watch for file changes
  --update-snapshots     Update test snapshots
  --debug                Enable debug mode
  --no-report            Skip report generation
  --help                 Show this help message

Examples:
  ts-node run-integration-tests.ts --integration
  ts-node run-integration-tests.ts --performance --no-coverage
  ts-node run-integration-tests.ts --all --max-workers 8
  ts-node run-integration-tests.ts --debug --bail
  `);
}

// Setup test environment
function setupTestEnvironment(config: TestConfig) {
  console.log('🔧 Setting up test environment...');
  
  // Create required directories
  const dirs = [
    'test-results',
    'coverage',
    'uploads/test',
    'logs/test'
  ];
  
  for (const dir of dirs) {
    const dirPath = path.join(process.cwd(), dir);
    if (!existsSync(dirPath)) {
      mkdirSync(dirPath, { recursive: true });
    }
  }
  
  // Set environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  process.env.DISABLE_RATE_LIMITING = 'true';
  process.env.DISABLE_NOTIFICATIONS = 'true';
  
  if (config.debugMode) {
    process.env.DEBUG_TESTS = 'true';
    process.env.VERBOSE_LOGS = 'true';
  }
  
  if (config.parallel) {
    process.env.JEST_WORKERS = config.maxWorkers.toString();
  }
  
  console.log('✅ Test environment setup complete');
}

// Run integration tests
async function runIntegrationTests(config: TestConfig): Promise<boolean> {
  console.log('🧪 Running integration tests...');
  
  const jestArgs = [
    '--config', 'jest.integration.config.js',
    '--testTimeout', config.timeout.toString()
  ];
  
  if (config.verbose) {
    jestArgs.push('--verbose');
  }
  
  if (config.coverage) {
    jestArgs.push('--coverage');
  }
  
  if (config.parallel) {
    jestArgs.push('--maxWorkers', config.maxWorkers.toString());
  } else {
    jestArgs.push('--runInBand');
  }
  
  if (config.bail) {
    jestArgs.push('--bail');
  }
  
  if (config.watch) {
    jestArgs.push('--watch');
  }
  
  if (config.updateSnapshots) {
    jestArgs.push('--updateSnapshot');
  }
  
  // Add test pattern based on type
  switch (config.testType) {
    case 'integration':
      jestArgs.push('--testNamePattern', 'integration');
      break;
    case 'performance':
      jestArgs.push('--testNamePattern', 'performance');
      break;
    case 'all':
      // Run all tests
      break;
  }
  
  try {
    const command = `npx jest ${jestArgs.join(' ')}`;
    console.log(`Running: ${command}`);
    
    execSync(command, { 
      stdio: 'inherit',
      cwd: process.cwd(),
      env: { ...process.env }
    });
    
    return true;
  } catch (error) {
    console.error('❌ Integration tests failed:', error);
    return false;
  }
}

// Run performance tests
async function runPerformanceTests(config: TestConfig): Promise<boolean> {
  console.log('⚡ Running performance tests...');
  
  const jestArgs = [
    '--config', 'jest.integration.config.js',
    '--testTimeout', (config.timeout * 2).toString(), // Double timeout for performance tests
    '--testNamePattern', 'Performance'
  ];
  
  if (config.verbose) {
    jestArgs.push('--verbose');
  }
  
  // Performance tests should run in sequence for accurate measurements
  jestArgs.push('--runInBand');
  
  // Set performance monitoring
  process.env.MONITOR_PERFORMANCE = 'true';
  
  try {
    const command = `npx jest ${jestArgs.join(' ')}`;
    console.log(`Running: ${command}`);
    
    execSync(command, { 
      stdio: 'inherit',
      cwd: process.cwd(),
      env: { ...process.env }
    });
    
    return true;
  } catch (error) {
    console.error('❌ Performance tests failed:', error);
    return false;
  }
}

// Generate test report
function generateTestReport(config: TestConfig, success: boolean) {
  if (!config.generateReport) return;
  
  console.log('📊 Generating test report...');
  
  const reportData = {
    timestamp: new Date().toISOString(),
    testType: config.testType,
    success,
    configuration: config,
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      cpus: require('os').cpus().length,
      memory: require('os').totalmem(),
      env: process.env.NODE_ENV
    }
  };
  
  const reportPath = path.join(process.cwd(), 'test-results', 'integration-test-report.json');
  writeFileSync(reportPath, JSON.stringify(reportData, null, 2));
  
  console.log(`📄 Test report generated: ${reportPath}`);
}

// Main execution function
async function main() {
  const config = parseArgs();
  
  console.log('🚀 Starting integration test runner...');
  console.log('📋 Configuration:', JSON.stringify(config, null, 2));
  
  let success = true;
  
  try {
    // Setup test environment
    setupTestEnvironment(config);
    
    // Run tests based on configuration
    switch (config.testType) {
      case 'integration':
        success = await runIntegrationTests(config);
        break;
      case 'performance':
        success = await runPerformanceTests(config);
        break;
      case 'all':
        console.log('🔄 Running all test types...');
        success = await runIntegrationTests(config) && await runPerformanceTests(config);
        break;
    }
    
    // Generate report
    generateTestReport(config, success);
    
    if (success) {
      console.log('✅ All tests completed successfully!');
      process.exit(0);
    } else {
      console.log('❌ Some tests failed!');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Test runner failed:', error);
    generateTestReport(config, false);
    process.exit(1);
  }
}

// Handle process signals
process.on('SIGINT', () => {
  console.log('\n🛑 Test runner interrupted by user');
  process.exit(130);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Test runner terminated');
  process.exit(143);
});

// Run if this file is executed directly
if (require.main === module) {
  main();
}

export { main, parseArgs, setupTestEnvironment, runIntegrationTests, runPerformanceTests };