import { setupTestEnvironment } from './test-helpers';

// Setup test environment
setupTestEnvironment();

// Set longer timeout for integration tests
jest.setTimeout(60000);

// Mock console output to reduce noise
const originalConsole = console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: process.env.DEBUG_TESTS ? originalConsole.error : jest.fn(),
  debug: process.env.DEBUG_TESTS ? originalConsole.debug : jest.fn()
};

// Mock process.env for tests
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db';

// Mock external services
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' })
  })
}));

jest.mock('redis', () => ({
  createClient: jest.fn().mockReturnValue({
    connect: jest.fn().mockResolvedValue(undefined),
    disconnect: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    flushall: jest.fn().mockResolvedValue('OK')
  })
}));

// Mock file system operations
jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  existsSync: jest.fn().mockReturnValue(true),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
  readFileSync: jest.fn().mockReturnValue('test file content'),
  unlinkSync: jest.fn()
}));

// Mock multer for file uploads
jest.mock('multer', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    single: jest.fn(() => (req: any, res: any, next: any) => {
      req.file = {
        fieldname: 'file',
        originalname: 'test.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        buffer: Buffer.from('test file content'),
        size: 1024,
        filename: 'test-file.pdf'
      };
      next();
    }),
    array: jest.fn(() => (req: any, res: any, next: any) => {
      req.files = [
        {
          fieldname: 'files',
          originalname: 'test1.pdf',
          encoding: '7bit',
          mimetype: 'application/pdf',
          buffer: Buffer.from('test file content 1'),
          size: 1024,
          filename: 'test-file-1.pdf'
        },
        {
          fieldname: 'files',
          originalname: 'test2.pdf',
          encoding: '7bit',
          mimetype: 'application/pdf',
          buffer: Buffer.from('test file content 2'),
          size: 1024,
          filename: 'test-file-2.pdf'
        }
      ];
      next();
    })
  })),
  diskStorage: jest.fn(),
  memoryStorage: jest.fn()
}));

// Mock bull queue
jest.mock('bull', () => {
  const mockQueue = {
    process: jest.fn(),
    add: jest.fn().mockResolvedValue({ id: 'test-job-id' }),
    getJob: jest.fn().mockResolvedValue({
      id: 'test-job-id',
      progress: jest.fn(),
      remove: jest.fn()
    }),
    pause: jest.fn().mockResolvedValue(undefined),
    resume: jest.fn().mockResolvedValue(undefined),
    clean: jest.fn().mockResolvedValue([]),
    getJobCounts: jest.fn().mockResolvedValue({
      active: 0,
      completed: 0,
      failed: 0,
      delayed: 0,
      waiting: 0
    })
  };
  
  return jest.fn().mockImplementation(() => mockQueue);
});

// Mock Chart.js (if needed for analytics)
jest.mock('chart.js', () => ({
  Chart: jest.fn(),
  registerables: []
}));

// Mock date-fns for consistent date handling
jest.mock('date-fns', () => ({
  ...jest.requireActual('date-fns'),
  format: jest.fn((date, formatStr) => {
    if (formatStr === 'yyyy-MM-dd') return '2024-01-15';
    if (formatStr === 'yyyy-MM') return '2024-01';
    return '2024-01-15T12:00:00Z';
  })
}));

// Global test utilities
global.testUtils = {
  // Wait for async operations
  waitFor: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Create test delay
  delay: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Assert function throws
  expectToThrow: async (fn: Function, expectedError?: string) => {
    let error: Error | null = null;
    try {
      await fn();
    } catch (e) {
      error = e as Error;
    }
    expect(error).toBeTruthy();
    if (expectedError) {
      expect(error?.message).toContain(expectedError);
    }
  },
  
  // Generate random test data
  randomString: (length: number = 10) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },
  
  // Generate random number
  randomNumber: (min: number = 0, max: number = 100) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },
  
  // Generate random email
  randomEmail: () => {
    const username = global.testUtils.randomString(8);
    const domain = global.testUtils.randomString(6);
    return `${username}@${domain}.com`;
  }
};

// Performance monitoring
if (process.env.MONITOR_PERFORMANCE) {
  const originalIt = global.it;
  global.it = (name: string, fn: Function, timeout?: number) => {
    return originalIt(name, async () => {
      const start = Date.now();
      try {
        await fn();
        const duration = Date.now() - start;
        if (duration > 5000) {
          console.warn(`⚠️  Slow test: "${name}" took ${duration}ms`);
        }
      } catch (error) {
        const duration = Date.now() - start;
        console.error(`❌ Test "${name}" failed after ${duration}ms`);
        throw error;
      }
    }, timeout);
  };
}

// Cleanup function
afterEach(() => {
  // Clear any remaining timers
  jest.clearAllTimers();
  
  // Reset modules
  jest.resetModules();
});

// Add type declarations for global test utilities
declare global {
  var testUtils: {
    waitFor: (ms: number) => Promise<void>;
    delay: (ms: number) => Promise<void>;
    expectToThrow: (fn: Function, expectedError?: string) => Promise<void>;
    randomString: (length?: number) => string;
    randomNumber: (min?: number, max?: number) => number;
    randomEmail: () => string;
  };
}