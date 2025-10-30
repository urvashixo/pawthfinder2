# Comprehensive Test Suite Documentation

This document describes the comprehensive test suite for the Pawthfinder Devvit game, covering all aspects of testing from unit tests to performance testing.

## Test Structure

```
tests/
├── client/                 # Client-side tests
│   ├── components/         # React component tests
│   ├── integration/        # Client integration tests
│   ├── performance/        # Client performance tests
│   └── utils/             # Client utility tests
├── server/                # Server-side tests
│   ├── routes/            # API endpoint tests
│   ├── integration/       # Server integration tests
│   └── utils/             # Server utility tests
├── shared/                # Shared code tests
├── e2e/                   # End-to-end tests
├── integration/           # Full-stack integration tests
├── performance/           # Load and performance tests
├── scoring/               # Scoring system edge cases
├── fixtures/              # Test data and mocks
├── coverage/              # Coverage reporting
└── README.md             # This file
```

## Test Types

### 1. Unit Tests
**Location**: `tests/client/`, `tests/server/`, `tests/shared/`
**Purpose**: Test individual components, functions, and modules in isolation
**Coverage**: 85% minimum for lines, statements, functions; 80% for branches

**Key Areas**:
- React components (rendering, props, state)
- API endpoints (request/response handling)
- Scoring algorithms (all edge cases)
- Validation functions
- Utility functions

**Run Command**: `npm run test:unit`

### 2. Integration Tests
**Location**: `tests/integration/`, `tests/client/integration/`, `tests/server/integration/`
**Purpose**: Test interactions between different components and systems
**Coverage**: Focus on data flow and component interactions

**Key Areas**:
- Client-server communication
- API endpoint integration
- Database operations with Redis
- Session management
- Error handling flows

**Run Command**: `npm run test:integration`

### 3. End-to-End Tests
**Location**: `tests/e2e/`
**Purpose**: Test complete user journeys and scenarios
**Coverage**: Critical user paths and business logic

**Key Scenarios**:
- Perfect game completion
- Game with hints and multiple attempts
- Session persistence and restoration
- Error recovery
- Leaderboard integration

**Run Command**: `npm run test:e2e`

### 4. Performance Tests
**Location**: `tests/performance/`
**Purpose**: Test system performance under various load conditions
**Coverage**: Response times, throughput, memory usage

**Key Areas**:
- Single user performance
- Concurrent user load testing
- Memory leak detection
- Stress testing
- Resource cleanup

**Run Command**: `npm run test:performance`

### 5. Scoring Edge Cases
**Location**: `tests/scoring/`
**Purpose**: Comprehensive testing of scoring algorithm edge cases
**Coverage**: All possible scoring scenarios and boundary conditions

**Key Areas**:
- Perfect game scoring
- Hint penalty calculations
- Attempt-based scoring
- Minimum score enforcement
- Floating point precision

## Test Data and Fixtures

### Test Data (`tests/fixtures/testData.js`)
Provides standardized test data including:
- **Test Ladders**: Easy, medium, and hard difficulty levels
- **Test Sessions**: New, partial, completed, and perfect game states
- **Test Leaderboard**: Sample leaderboard data
- **Scoring Test Cases**: Predefined scenarios for scoring validation
- **Error Test Cases**: Various error conditions
- **Performance Test Data**: Load testing parameters

### Mock API Client (`tests/fixtures/mockApiClient.js`)
Controllable mock for API testing:
- Configurable responses
- Network error simulation
- State management
- Request tracking

### Test Server (`tests/fixtures/testServer.js`)
Full test server implementation:
- Express server with all API endpoints
- Mock Redis implementation
- Test data initialization
- Error simulation capabilities

## Coverage Requirements

### Global Thresholds
- **Lines**: 85%
- **Statements**: 85%
- **Functions**: 85%
- **Branches**: 80%

### Critical Files (95% coverage required)
- `src/shared/scoring.ts` - Scoring algorithms
- `src/server/redis.ts` - Redis operations
- `src/client/utils/apiClient.js` - API communication
- `src/shared/validation.ts` - Input validation

### Coverage Reporting
The test suite includes a custom coverage reporter (`tests/coverage/coverageReporter.js`) that provides:
- Detailed coverage analysis
- Component-wise breakdown
- Quality gate validation
- Actionable recommendations

## Running Tests

### Individual Test Suites
```bash
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only
npm run test:e2e          # End-to-end tests only
npm run test:performance  # Performance tests only
```

### Comprehensive Testing
```bash
npm run test:all          # All test suites with reporting
npm run test:ci           # CI mode with fail-fast
npm run test:coverage     # Coverage-focused run
npm run test:watch        # Watch mode for development
```

### Custom Test Runner
The comprehensive test runner (`tests/testRunner.js`) provides:
- Sequential execution of all test suites
- Detailed reporting and summaries
- Coverage analysis
- CI/CD integration
- Failure handling options

## Quality Gates

The test suite enforces several quality gates:

1. **Overall Coverage Thresholds**: Must meet global coverage requirements
2. **Critical Files Coverage**: Critical files must meet 95% coverage
3. **No Uncovered Critical Paths**: All error handling and scoring logic must be covered
4. **Performance Benchmarks**: Response times and throughput must meet thresholds
5. **Zero Test Failures**: All tests must pass in CI environment

## CI/CD Integration

### Environment Variables
- `CI=true`: Enables CI mode with strict error handling
- `FAIL_FAST=true`: Stops execution on first test suite failure

### Exit Codes
- `0`: All tests passed
- `1`: One or more test suites failed

### Artifacts
The test suite generates several artifacts:
- `coverage/lcov-report/index.html`: HTML coverage report
- `coverage/coverage-final.json`: Machine-readable coverage data
- `coverage/quality-report.json`: Quality gate analysis
- `coverage/test-report.json`: Comprehensive test execution report

## Best Practices

### Writing Tests
1. **Descriptive Names**: Use clear, descriptive test names
2. **Arrange-Act-Assert**: Follow the AAA pattern
3. **Single Responsibility**: Each test should verify one behavior
4. **Test Data**: Use fixtures for consistent test data
5. **Cleanup**: Properly clean up resources after tests

### Test Organization
1. **Group Related Tests**: Use `describe` blocks for logical grouping
2. **Setup and Teardown**: Use `beforeEach`/`afterEach` for test setup
3. **Shared Utilities**: Extract common test utilities
4. **Mock Management**: Properly reset mocks between tests

### Performance Considerations
1. **Parallel Execution**: Tests run in parallel where possible
2. **Resource Limits**: Tests respect memory and CPU limits
3. **Timeout Management**: Appropriate timeouts for different test types
4. **Cleanup**: Proper resource cleanup to prevent leaks

## Troubleshooting

### Common Issues
1. **Test Timeouts**: Increase timeout for slow operations
2. **Mock Issues**: Ensure mocks are properly reset
3. **Coverage Gaps**: Use coverage reports to identify untested code
4. **Flaky Tests**: Investigate timing issues and race conditions

### Debug Mode
```bash
# Run tests with debug output
DEBUG=* npm run test:all

# Run specific test file
npm test -- tests/specific/test.js

# Run tests matching pattern
npm test -- --testNamePattern="specific test"
```

## Maintenance

### Regular Tasks
1. **Update Test Data**: Keep test fixtures current with application changes
2. **Review Coverage**: Regularly review coverage reports for gaps
3. **Performance Baselines**: Update performance thresholds as needed
4. **Dependency Updates**: Keep testing dependencies up to date

### Adding New Tests
1. **Follow Structure**: Place tests in appropriate directories
2. **Use Fixtures**: Leverage existing test data and mocks
3. **Update Documentation**: Document new test scenarios
4. **Verify Coverage**: Ensure new code is properly tested

This comprehensive test suite ensures the reliability, performance, and quality of the Pawthfinder game across all components and user scenarios.