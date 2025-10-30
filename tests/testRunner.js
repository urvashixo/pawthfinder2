#!/usr/bin/env node

/**
 * Comprehensive Test Runner
 * Orchestrates different types of tests and generates reports
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class TestRunner {
  constructor() {
    this.results = {
      unit: null,
      integration: null,
      e2e: null,
      performance: null,
      coverage: null
    };
    
    this.startTime = Date.now();
  }

  async runAllTests() {
    console.log('🚀 Starting Comprehensive Test Suite');
    console.log('=' .repeat(50));

    try {
      // Run different test suites
      await this.runUnitTests();
      await this.runIntegrationTests();
      await this.runE2ETests();
      await this.runPerformanceTests();
      
      // Generate final report
      this.generateFinalReport();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
      process.exit(1);
    }
  }

  async runUnitTests() {
    console.log('\n🧪 Running Unit Tests...');
    try {
      const output = execSync('npm test -- --selectProjects unit --coverage', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.unit = {
        status: 'passed',
        output: output,
        duration: this.getDuration()
      };
      
      console.log('✅ Unit tests passed');
    } catch (error) {
      this.results.unit = {
        status: 'failed',
        output: error.stdout || error.message,
        error: error.stderr || error.message,
        duration: this.getDuration()
      };
      
      console.log('❌ Unit tests failed');
      if (process.env.FAIL_FAST === 'true') {
        throw error;
      }
    }
  }

  async runIntegrationTests() {
    console.log('\n🔗 Running Integration Tests...');
    try {
      const output = execSync('npm test -- --selectProjects integration', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.integration = {
        status: 'passed',
        output: output,
        duration: this.getDuration()
      };
      
      console.log('✅ Integration tests passed');
    } catch (error) {
      this.results.integration = {
        status: 'failed',
        output: error.stdout || error.message,
        error: error.stderr || error.message,
        duration: this.getDuration()
      };
      
      console.log('❌ Integration tests failed');
      if (process.env.FAIL_FAST === 'true') {
        throw error;
      }
    }
  }

  async runE2ETests() {
    console.log('\n🎭 Running End-to-End Tests...');
    try {
      const output = execSync('npm test -- --selectProjects e2e', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.e2e = {
        status: 'passed',
        output: output,
        duration: this.getDuration()
      };
      
      console.log('✅ E2E tests passed');
    } catch (error) {
      this.results.e2e = {
        status: 'failed',
        output: error.stdout || error.message,
        error: error.stderr || error.message,
        duration: this.getDuration()
      };
      
      console.log('❌ E2E tests failed');
      if (process.env.FAIL_FAST === 'true') {
        throw error;
      }
    }
  }

  async runPerformanceTests() {
    console.log('\n⚡ Running Performance Tests...');
    try {
      const output = execSync('npm test -- --selectProjects performance', { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      this.results.performance = {
        status: 'passed',
        output: output,
        duration: this.getDuration()
      };
      
      console.log('✅ Performance tests passed');
    } catch (error) {
      this.results.performance = {
        status: 'failed',
        output: error.stdout || error.message,
        error: error.stderr || error.message,
        duration: this.getDuration()
      };
      
      console.log('❌ Performance tests failed');
      // Performance tests are non-blocking by default
    }
  }

  getDuration() {
    return Date.now() - this.startTime;
  }

  generateFinalReport() {
    const totalDuration = this.getDuration();
    
    console.log('\n📊 Final Test Report');
    console.log('=' .repeat(50));
    
    // Summary table
    const summary = [
      ['Test Suite', 'Status', 'Duration'],
      ['Unit Tests', this.getStatusIcon(this.results.unit?.status), this.formatDuration(this.results.unit?.duration)],
      ['Integration Tests', this.getStatusIcon(this.results.integration?.status), this.formatDuration(this.results.integration?.duration)],
      ['E2E Tests', this.getStatusIcon(this.results.e2e?.status), this.formatDuration(this.results.e2e?.duration)],
      ['Performance Tests', this.getStatusIcon(this.results.performance?.status), this.formatDuration(this.results.performance?.duration)]
    ];

    this.printTable(summary);
    
    // Overall status
    const allPassed = Object.values(this.results).every(result => 
      !result || result.status === 'passed'
    );
    
    console.log(`\n🎯 Overall Status: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    console.log(`⏱️  Total Duration: ${this.formatDuration(totalDuration)}`);
    
    // Coverage summary
    this.displayCoverageSummary();
    
    // Save detailed report
    this.saveDetailedReport(allPassed, totalDuration);
    
    // Exit with appropriate code
    if (!allPassed && process.env.CI === 'true') {
      process.exit(1);
    }
  }

  getStatusIcon(status) {
    switch (status) {
      case 'passed': return '✅ PASSED';
      case 'failed': return '❌ FAILED';
      default: return '⏭️  SKIPPED';
    }
  }

  formatDuration(duration) {
    if (!duration) return 'N/A';
    
    const seconds = Math.floor(duration / 1000);
    const minutes = Math.floor(seconds / 60);
    
    if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    }
    return `${seconds}s`;
  }

  printTable(rows) {
    const colWidths = rows[0].map((_, colIndex) => 
      Math.max(...rows.map(row => String(row[colIndex]).length))
    );

    rows.forEach((row, rowIndex) => {
      const formattedRow = row.map((cell, colIndex) => 
        String(cell).padEnd(colWidths[colIndex])
      ).join(' | ');
      
      console.log(`| ${formattedRow} |`);
      
      if (rowIndex === 0) {
        console.log('|' + colWidths.map(width => '-'.repeat(width + 2)).join('|') + '|');
      }
    });
  }

  displayCoverageSummary() {
    const coveragePath = path.join(process.cwd(), 'coverage', 'coverage-summary.json');
    
    if (fs.existsSync(coveragePath)) {
      try {
        const coverageData = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        const total = coverageData.total;
        
        console.log('\n📈 Coverage Summary:');
        console.log(`   Lines: ${total.lines.pct.toFixed(2)}% (${total.lines.covered}/${total.lines.total})`);
        console.log(`   Statements: ${total.statements.pct.toFixed(2)}% (${total.statements.covered}/${total.statements.total})`);
        console.log(`   Functions: ${total.functions.pct.toFixed(2)}% (${total.functions.covered}/${total.functions.total})`);
        console.log(`   Branches: ${total.branches.pct.toFixed(2)}% (${total.branches.covered}/${total.branches.total})`);
        
      } catch (error) {
        console.log('\n📈 Coverage Summary: Unable to read coverage data');
      }
    }
  }

  saveDetailedReport(allPassed, totalDuration) {
    const report = {
      timestamp: new Date().toISOString(),
      duration: totalDuration,
      status: allPassed ? 'passed' : 'failed',
      results: this.results,
      environment: {
        node: process.version,
        platform: process.platform,
        ci: process.env.CI === 'true'
      }
    };

    const reportPath = path.join(process.cwd(), 'coverage', 'test-report.json');
    
    try {
      // Ensure coverage directory exists
      const coverageDir = path.dirname(reportPath);
      if (!fs.existsSync(coverageDir)) {
        fs.mkdirSync(coverageDir, { recursive: true });
      }

      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
      console.log(`\n📄 Detailed report saved to: ${reportPath}`);
    } catch (error) {
      console.error('Failed to save test report:', error.message);
    }
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const runner = new TestRunner();
  
  if (args.includes('--help')) {
    console.log(`
Usage: node testRunner.js [options]

Options:
  --help          Show this help message
  --fail-fast     Stop on first test suite failure
  --unit-only     Run only unit tests
  --integration-only  Run only integration tests
  --e2e-only      Run only E2E tests
  --performance-only  Run only performance tests

Environment Variables:
  CI=true         Enable CI mode (exit with error code on failure)
  FAIL_FAST=true  Stop on first failure
    `);
    process.exit(0);
  }

  if (args.includes('--fail-fast')) {
    process.env.FAIL_FAST = 'true';
  }

  // Run specific test suites
  if (args.includes('--unit-only')) {
    runner.runUnitTests().then(() => runner.generateFinalReport());
  } else if (args.includes('--integration-only')) {
    runner.runIntegrationTests().then(() => runner.generateFinalReport());
  } else if (args.includes('--e2e-only')) {
    runner.runE2ETests().then(() => runner.generateFinalReport());
  } else if (args.includes('--performance-only')) {
    runner.runPerformanceTests().then(() => runner.generateFinalReport());
  } else {
    runner.runAllTests();
  }
}

module.exports = TestRunner;