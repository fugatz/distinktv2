module.exports = {
  // Test environment
  testEnvironment: 'node',
  
  // Test file patterns
  testMatch: [
    '**/workflow-integration.test.ts',
    '**/workflow-performance.test.ts'
  ],
  
  // Setup and teardown
  setupFilesAfterEnv: ['<rootDir>/test-setup.ts'],
  
  // TypeScript support
  preset: 'ts-jest',
  
  // Module resolution
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/$1'
  },
  
  // Coverage configuration
  collectCoverageFrom: [
    'ai-matching.ts',
    'matching-status-api.ts',
    'admin-curation-api.ts',
    'availability-check-api.ts',
    'client-shortlisting-api.ts',
    'treatment-submission-api.ts',
    'selection-award-api.ts',
    'analytics-reporting.ts',
    'workflow-state-machine.ts'
  ],
  
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  },
  
  // Test timeout for integration tests
  testTimeout: 60000, // 60 seconds
  
  // Logging configuration
  verbose: true,
  
  // Prevent hanging tests
  forceExit: true,
  
  // Clear mocks between tests
  clearMocks: true,
  
  // Report configuration
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: './test-results',
      outputName: 'integration-test-results.xml'
    }]
  ],
  
  // Global setup and teardown
  globalSetup: '<rootDir>/test-global-setup.ts',
  globalTeardown: '<rootDir>/test-global-teardown.ts',
  
  // Performance monitoring
  maxWorkers: 4,
  
  // Error handling
  errorOnDeprecated: true,
  
  // Transform configuration
  transform: {
    '^.+\\.ts$': 'ts-jest'
  },
  
  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build/'
  ],
  
  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  
  // Environment variables
  testEnvironmentOptions: {
    NODE_ENV: 'test'
  }
};