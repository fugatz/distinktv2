# Integration Tests Documentation

## Overview

This directory contains comprehensive end-to-end integration tests for the AI Talent Matching workflow. The tests verify the complete workflow from project initiation through final award, ensuring all components work together correctly.

## Test Structure

### Main Test Files

- **`workflow-integration.test.ts`** - Complete workflow integration tests
- **`workflow-performance.test.ts`** - Performance and scalability tests
- **`test-helpers.ts`** - Common testing utilities and helpers
- **`test-data-generator.ts`** - Test data generation and management
- **`test-setup.ts`** - Global test environment setup

### Configuration Files

- **`jest.integration.config.js`** - Jest configuration for integration tests
- **`test-global-setup.ts`** - Global test setup (database, environment)
- **`test-global-teardown.ts`** - Global test cleanup
- **`run-integration-tests.ts`** - Test runner script with options

## Running Tests

### Quick Start

```bash
# Run all integration tests
npm run test:integration

# Run performance tests
npm run test:performance

# Run complete end-to-end tests
npm run test:e2e

# Run with coverage
npm run test:integration -- --coverage
```

### Test Runner Options

```bash
# Run integration tests only
ts-node run-integration-tests.ts --integration

# Run performance tests only
ts-node run-integration-tests.ts --performance

# Run all tests
ts-node run-integration-tests.ts --all

# Debug mode with detailed output
ts-node run-integration-tests.ts --debug --bail

# Watch mode for development
ts-node run-integration-tests.ts --integration --watch

# Custom worker count
ts-node run-integration-tests.ts --max-workers 8

# No coverage collection
ts-node run-integration-tests.ts --no-coverage
```

## Test Scenarios

### 1. Complete Workflow - Happy Path

This test verifies the entire talent matching workflow:

1. **AI Matching Initiation** - Start the AI matching process
2. **AI Matching Execution** - Execute matching algorithms
3. **Admin Curation** - Admin reviews and curates matches
4. **Match Approval** - Admin approves matches for client review
5. **Availability Checks** - Create and respond to availability checks
6. **Client Shortlisting** - Client creates shortlist from available talent
7. **Treatment Requests** - Create treatment submission requests
8. **Treatment Submissions** - Talent submits creative treatments
9. **Treatment Reviews** - Client reviews submitted treatments
10. **Winner Selection** - Client selects winning treatment
11. **Project Award** - Award project to selected talent
12. **State Verification** - Verify final workflow state and data integrity

### 2. Error Handling and Edge Cases

Tests for various error conditions:

- Authentication failures
- Authorization violations
- Invalid data validation
- Database errors
- Workflow state conflicts
- Missing resources
- Rate limiting

### 3. Performance and Scalability

Performance tests covering:

- Large batch processing
- Concurrent request handling
- Database query optimization
- Memory usage monitoring
- Response time validation
- Resource cleanup

## Test Data Management

### Test Data Generation

The test suite automatically generates realistic test data:

```typescript
// Generate complete test dataset
const testData = await generateTestData();

// Generate scenario-specific data
const happyPathData = await generateScenarioData('happy-path');
const errorData = await generateScenarioData('error-handling');
const performanceData = await generateScenarioData('performance');
```

### Data Structure

```typescript
interface TestDataSet {
  client: TestUser;      // Client user with auth token
  admin: TestUser;       // Admin user with auth token
  talent: TestTalent[];  // Array of talent profiles
  project: TestProject;  // Test project
  ids: number[];         // IDs for cleanup
}
```

### Cleanup

Test data is automatically cleaned up after each test run:

```typescript
// Cleanup is handled automatically
afterAll(async () => {
  await cleanupTestData(testDataIds);
});
```

## Test Environment Setup

### Prerequisites

1. **Test Database** - Separate test database instance
2. **Environment Variables** - Test-specific configuration
3. **Dependencies** - All required packages installed

### Environment Variables

```bash
NODE_ENV=test
JWT_SECRET=test-jwt-secret-key
TEST_DATABASE_URL=postgresql://test:test@localhost:5432/test_db
DISABLE_RATE_LIMITING=true
DISABLE_NOTIFICATIONS=true
```

### Database Setup

```bash
# Setup test database
npm run db:test:setup

# Reset test database
npm run db:test:reset

# Seed test data
npm run db:test:seed
```

## Test Utilities

### Common Helpers

```typescript
// Authentication helpers
const authToken = generateTestToken(userId, role);
const user = await createTestUser(email, role);

// Data creation helpers
const project = await createTestProject(clientId);
const match = await createTestMatch(projectId, creatorId, role);
const check = await createTestAvailabilityCheck(projectId, userId);

// Performance measurement
const { result, duration } = await measurePerformance(async () => {
  return await someOperation();
}, 'Operation name');

// Workflow state management
await resetWorkflowState(projectId);
await advanceWorkflowToState(projectId, 'client_shortlisting');
```

### Assertions

```typescript
// Validate data structures
expectValidProject(project);
expectValidMatch(match);
expectValidUser(user);

// Check workflow consistency
const validation = await validateWorkflowConsistency(projectId);
expect(validation.isValid).toBe(true);
```

## Performance Benchmarks

### Expected Performance Metrics

| Operation | Expected Time | Threshold |
|-----------|---------------|-----------|
| AI Matching Initiation | < 2s | 5s |
| Match Execution | < 15s | 30s |
| Admin Curation | < 5s | 10s |
| Availability Check Creation | < 3s | 8s |
| Treatment Submission | < 2s | 5s |
| Winner Selection | < 1s | 3s |
| Project Award | < 1s | 3s |

### Load Testing

```typescript
// Sustained load testing
const loadTest = {
  duration: 30000,      // 30 seconds
  requestInterval: 100, // 100ms between requests
  successRate: 0.95,    // 95% success rate required
  avgResponseTime: 1000 // < 1s average response time
};
```

## Debugging Tests

### Debug Mode

```bash
# Enable debug mode
ts-node run-integration-tests.ts --debug --bail

# Environment variable
DEBUG_TESTS=true npm run test:integration
```

### Logging

```typescript
// Debug logging in tests
if (process.env.DEBUG_TESTS) {
  console.log('Debug info:', data);
}
```

### Test Isolation

Each test runs in isolation with:
- Fresh database state
- Clean test data
- Reset workflow states
- Cleared caches

## Continuous Integration

### CI Configuration

```yaml
# GitHub Actions example
- name: Run Integration Tests
  run: |
    npm run test:setup
    npm run workflow:test:ci
  env:
    NODE_ENV: test
    TEST_DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
```

### Test Reports

Tests generate detailed reports:

```bash
# Test results
./test-results/integration-test-results.xml

# Coverage report
./coverage/lcov-report/index.html

# Performance report
./test-results/integration-test-report.json
```

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Check TEST_DATABASE_URL
   - Verify database is running
   - Check connection permissions

2. **Test Timeouts**
   - Increase timeout with `--timeout 120000`
   - Check for slow queries
   - Verify test data size

3. **Memory Issues**
   - Reduce worker count with `--max-workers 2`
   - Check for memory leaks
   - Clear test data between tests

4. **Authentication Failures**
   - Verify JWT_SECRET is set
   - Check token generation
   - Validate user creation

### Debugging Commands

```bash
# Run single test with debug
npm run test:integration:debug

# Check database state
npm run db:test:status

# Clean test environment
npm run test:clean
```

## Best Practices

### Writing Integration Tests

1. **Use realistic data** - Generate data that matches production patterns
2. **Test complete workflows** - Don't just test individual endpoints
3. **Verify state changes** - Check database and workflow state after operations
4. **Handle async operations** - Use proper async/await patterns
5. **Clean up resources** - Always clean up test data

### Performance Testing

1. **Measure consistently** - Use the same environment for performance tests
2. **Test realistic loads** - Use production-like data volumes
3. **Monitor resources** - Check memory and CPU usage
4. **Set thresholds** - Define acceptable performance limits
5. **Test degradation** - Verify graceful handling of overload

### Maintenance

1. **Update test data** - Keep test data current with schema changes
2. **Review thresholds** - Update performance expectations as system improves
3. **Monitor test duration** - Keep test suite execution time reasonable
4. **Document changes** - Update documentation when adding new tests
5. **Regular cleanup** - Periodically clean up obsolete test code

## Contributing

When adding new integration tests:

1. Follow existing patterns and structure
2. Add appropriate test data generation
3. Include both happy path and error scenarios
4. Add performance benchmarks where relevant
5. Update documentation
6. Ensure proper cleanup

For questions or issues, refer to the main project documentation or contact the development team.