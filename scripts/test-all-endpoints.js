#!/usr/bin/env node

/**
 * Comprehensive API endpoint testing script
 * Tests all Pawthfinder API endpoints with example data
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api`;

// Test configuration
const TESTS = [
  {
    name: 'Health Check',
    method: 'GET',
    url: `${BASE_URL}/health`,
    expectedStatus: 200
  },
  {
    name: 'API Info',
    method: 'GET',
    url: `${API_BASE}`,
    expectedStatus: 200
  },
  {
    name: 'Examples Overview',
    method: 'GET',
    url: `${API_BASE}/examples`,
    expectedStatus: 200
  },
  {
    name: 'Example Ladders',
    method: 'GET',
    url: `${API_BASE}/examples/ladders`,
    expectedStatus: 200
  },
  {
    name: 'Example Sessions',
    method: 'GET',
    url: `${API_BASE}/examples/sessions`,
    expectedStatus: 200
  },
  {
    name: 'Example Leaderboard',
    method: 'GET',
    url: `${API_BASE}/examples/leaderboard`,
    expectedStatus: 200
  },
  {
    name: 'Demo Game Scenario',
    method: 'GET',
    url: `${API_BASE}/examples/demo-game`,
    expectedStatus: 200
  },
  {
    name: 'Get Current Ladder',
    method: 'GET',
    url: `${API_BASE}/ladder`,
    expectedStatus: 200
  },
  {
    name: 'Get Demo User Session',
    method: 'GET',
    url: `${API_BASE}/session/demo-user-1`,
    expectedStatus: 200
  },
  {
    name: 'Get Non-existent Session',
    method: 'GET',
    url: `${API_BASE}/session/non-existent-user`,
    expectedStatus: 404
  },
  {
    name: 'Get Leaderboard',
    method: 'GET',
    url: `${API_BASE}/leaderboard`,
    expectedStatus: 200
  },
  {
    name: 'Get Leaderboard with Limit',
    method: 'GET',
    url: `${API_BASE}/leaderboard?limit=5`,
    expectedStatus: 200
  },
  {
    name: 'Get Player Rank',
    method: 'GET',
    url: `${API_BASE}/leaderboard/rank/demo-user-2`,
    expectedStatus: 200
  },
  {
    name: 'Create New Session',
    method: 'POST',
    url: `${API_BASE}/session`,
    data: {
      userId: 'test-user-' + Date.now(),
      ladderId: 'easy-001'
    },
    expectedStatus: 201
  },
  {
    name: 'Submit Valid Guess',
    method: 'POST',
    url: `${API_BASE}/guess`,
    data: {
      userId: 'test-user-guess',
      ladderId: 'easy-001',
      index: 0,
      word: 'SUN'
    },
    expectedStatus: 200
  },
  {
    name: 'Request Hint',
    method: 'POST',
    url: `${API_BASE}/hint`,
    data: {
      userId: 'test-user-hint',
      ladderId: 'easy-001',
      index: 0
    },
    expectedStatus: 200
  },
  {
    name: 'Add Score to Leaderboard',
    method: 'POST',
    url: `${API_BASE}/leaderboard`,
    data: {
      userId: 'test-player-' + Date.now(),
      score: 750,
      completedAt: Date.now(),
      perfectGame: false,
      hintsUsed: 3,
      totalAttempts: 18
    },
    expectedStatus: 201
  }
];

// Utility function to make HTTP requests
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(options.url);
    const requestOptions = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method: options.method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Pawthfinder-Test-Script/1.0'
      }
    };

    const req = http.request(requestOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsedBody = body ? JSON.parse(body) : null;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsedBody
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Test runner
async function runTests() {
  console.log('🚀 Starting Pawthfinder API Tests');
  console.log('=====================================\n');

  let passed = 0;
  let failed = 0;
  const results = [];

  for (const test of TESTS) {
    try {
      console.log(`Testing: ${test.name}...`);
      
      const startTime = Date.now();
      const response = await makeRequest(test, test.data);
      const duration = Date.now() - startTime;

      const success = response.statusCode === test.expectedStatus;
      
      if (success) {
        console.log(`✅ PASS - ${test.name} (${duration}ms)`);
        passed++;
      } else {
        console.log(`❌ FAIL - ${test.name} (${duration}ms)`);
        console.log(`   Expected: ${test.expectedStatus}, Got: ${response.statusCode}`);
        if (response.body && typeof response.body === 'object' && response.body.error) {
          console.log(`   Error: ${response.body.error.message}`);
        }
        failed++;
      }

      results.push({
        name: test.name,
        success,
        duration,
        statusCode: response.statusCode,
        expectedStatus: test.expectedStatus,
        responseSize: JSON.stringify(response.body || '').length
      });

    } catch (error) {
      console.log(`❌ ERROR - ${test.name}: ${error.message}`);
      failed++;
      results.push({
        name: test.name,
        success: false,
        error: error.message
      });
    }
  }

  // Summary
  console.log('\n=====================================');
  console.log('📊 Test Results Summary');
  console.log('=====================================');
  console.log(`Total Tests: ${TESTS.length}`);
  console.log(`Passed: ${passed} ✅`);
  console.log(`Failed: ${failed} ❌`);
  console.log(`Success Rate: ${((passed / TESTS.length) * 100).toFixed(1)}%`);

  // Performance summary
  const successfulTests = results.filter(r => r.success && r.duration);
  if (successfulTests.length > 0) {
    const avgDuration = successfulTests.reduce((sum, r) => sum + r.duration, 0) / successfulTests.length;
    const maxDuration = Math.max(...successfulTests.map(r => r.duration));
    const minDuration = Math.min(...successfulTests.map(r => r.duration));
    
    console.log('\n📈 Performance Summary:');
    console.log(`Average Response Time: ${avgDuration.toFixed(1)}ms`);
    console.log(`Fastest Response: ${minDuration}ms`);
    console.log(`Slowest Response: ${maxDuration}ms`);
  }

  // Failed tests details
  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`- ${r.name}: ${r.error || `Expected ${r.expectedStatus}, got ${r.statusCode}`}`);
    });
  }

  console.log('\n=====================================');
  
  // Exit with appropriate code
  process.exit(failed > 0 ? 1 : 0);
}

// Check if server is running
async function checkServer() {
  try {
    await makeRequest({ method: 'GET', url: `${BASE_URL}/health` });
    console.log('✅ Server is running on http://localhost:3000\n');
    return true;
  } catch (error) {
    console.log('❌ Server is not running on http://localhost:3000');
    console.log('Please start the server with: npm start');
    console.log('Error:', error.message);
    return false;
  }
}

// Main execution
async function main() {
  const serverRunning = await checkServer();
  if (!serverRunning) {
    process.exit(1);
  }
  
  await runTests();
}

// Handle script arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Pawthfinder API Test Script');
  console.log('Usage: node test-all-endpoints.js [options]');
  console.log('');
  console.log('Options:');
  console.log('  --help, -h    Show this help message');
  console.log('');
  console.log('Make sure the server is running on http://localhost:3000 before running tests.');
  process.exit(0);
}

// Run the tests
main().catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});