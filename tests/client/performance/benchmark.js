/**
 * Performance benchmark script for measuring component performance
 * Run with: node tests/client/performance/benchmark.js
 */

const { performance } = require('perf_hooks');

// Mock React and DOM environment for Node.js
global.React = {
  memo: (component) => component,
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  useState: (initial) => [initial, () => {}],
  useEffect: () => {},
  useRef: () => ({ current: null }),
  createElement: () => ({}),
  Component: class {}
};

global.navigator = {
  onLine: true,
  userAgent: 'Node.js Test Environment'
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  localStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
  }
};

global.document = {
  createElement: () => ({
    style: {},
    addEventListener: () => {},
    removeEventListener: () => {}
  })
};

global.fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ data: 'mock' })
});

// Import modules after setting up globals
const { ApiCache } = require('../../../src/client/utils/cache');
const { PerformanceMonitor } = require('../../../src/client/utils/performance');

class Benchmark {
  constructor() {
    this.results = {};
  }

  async run(name, fn, iterations = 1000) {
    console.log(`Running benchmark: ${name} (${iterations} iterations)`);
    
    const times = [];
    let totalMemoryUsed = 0;
    
    // Warm up
    for (let i = 0; i < Math.min(10, iterations); i++) {
      await fn();
    }
    
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }
    
    const initialMemory = process.memoryUsage().heapUsed;
    
    // Run benchmark
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await fn();
      const end = performance.now();
      times.push(end - start);
      
      // Sample memory usage every 100 iterations
      if (i % 100 === 0) {
        totalMemoryUsed += process.memoryUsage().heapUsed;
      }
    }
    
    const finalMemory = process.memoryUsage().heapUsed;
    const avgMemoryUsed = totalMemoryUsed / Math.floor(iterations / 100);
    
    // Calculate statistics
    times.sort((a, b) => a - b);
    const sum = times.reduce((a, b) => a + b, 0);
    
    const results = {
      name,
      iterations,
      min: times[0].toFixed(4),
      max: times[times.length - 1].toFixed(4),
      avg: (sum / times.length).toFixed(4),
      median: times[Math.floor(times.length / 2)].toFixed(4),
      p95: times[Math.floor(times.length * 0.95)].toFixed(4),
      p99: times[Math.floor(times.length * 0.99)].toFixed(4),
      memoryDelta: ((finalMemory - initialMemory) / 1024 / 1024).toFixed(2),
      avgMemoryUsed: (avgMemoryUsed / 1024 / 1024).toFixed(2)
    };
    
    this.results[name] = results;
    this.printResults(results);
    
    return results;
  }

  printResults(results) {
    console.log(`\n📊 ${results.name} Results:`);
    console.log(`   Iterations: ${results.iterations}`);
    console.log(`   Min:        ${results.min}ms`);
    console.log(`   Max:        ${results.max}ms`);
    console.log(`   Average:    ${results.avg}ms`);
    console.log(`   Median:     ${results.median}ms`);
    console.log(`   95th %ile:  ${results.p95}ms`);
    console.log(`   99th %ile:  ${results.p99}ms`);
    console.log(`   Memory Δ:   ${results.memoryDelta}MB`);
    console.log(`   Avg Memory: ${results.avgMemoryUsed}MB`);
    console.log('');
  }

  printSummary() {
    console.log('\n🏆 Benchmark Summary:');
    console.log('=' .repeat(60));
    
    Object.values(this.results).forEach(result => {
      console.log(`${result.name.padEnd(30)} ${result.avg.padStart(8)}ms avg`);
    });
    
    console.log('=' .repeat(60));
  }

  exportResults() {
    const timestamp = new Date().toISOString();
    const report = {
      timestamp,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage()
      },
      results: this.results
    };
    
    const fs = require('fs');
    const path = require('path');
    
    const reportPath = path.join(__dirname, `benchmark-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(`\n📄 Results exported to: ${reportPath}`);
    
    return report;
  }
}

async function runBenchmarks() {
  console.log('🚀 Starting Performance Benchmarks\n');
  
  const benchmark = new Benchmark();
  
  // Cache Performance Benchmarks
  await benchmark.run('Cache Set Operation', () => {
    const cache = new ApiCache(1000);
    const key = Math.random().toString(36);
    cache.set(`/api/${key}`, {}, { data: key });
  }, 10000);
  
  await benchmark.run('Cache Get Operation', (() => {
    const cache = new ApiCache(1000);
    // Pre-populate cache
    for (let i = 0; i < 100; i++) {
      cache.set(`/api/test${i}`, {}, { data: i });
    }
    
    return () => {
      const randomKey = Math.floor(Math.random() * 100);
      cache.get(`/api/test${randomKey}`, {});
    };
  })(), 10000);
  
  await benchmark.run('Cache Eviction (LRU)', (() => {
    const cache = new ApiCache(50); // Small cache to trigger eviction
    let counter = 0;
    
    return () => {
      cache.set(`/api/test${counter++}`, {}, { data: counter });
    };
  })(), 1000);
  
  // Performance Monitor Benchmarks
  await benchmark.run('Performance Monitor Timing', () => {
    const monitor = new PerformanceMonitor();
    const timer = monitor.startTiming('test-operation');
    
    // Simulate some work
    const start = performance.now();
    while (performance.now() - start < 1) {
      // Busy wait for 1ms
    }
    
    timer.end();
  }, 1000);
  
  await benchmark.run('Performance Monitor Stats Calculation', (() => {
    const monitor = new PerformanceMonitor();
    
    // Pre-populate with data
    for (let i = 0; i < 100; i++) {
      const timer = monitor.startTiming('test-op');
      setTimeout(() => timer?.end(), Math.random() * 10);
    }
    
    return () => {
      monitor.getStats();
    };
  })(), 1000);
  
  // Memory Management Benchmarks
  await benchmark.run('Large Object Creation', () => {
    const largeArray = new Array(1000).fill(0).map((_, i) => ({
      id: i,
      data: `item-${i}`,
      timestamp: Date.now(),
      metadata: {
        processed: false,
        priority: Math.random(),
        tags: [`tag-${i % 10}`, `category-${i % 5}`]
      }
    }));
    
    // Process the array
    largeArray.forEach(item => {
      item.metadata.processed = true;
    });
  }, 100);
  
  await benchmark.run('String Manipulation', () => {
    const baseString = 'test-string-for-manipulation';
    let result = baseString;
    
    for (let i = 0; i < 100; i++) {
      result = result.replace(/test/, 'modified');
      result = result.toUpperCase();
      result = result.toLowerCase();
      result = result.split('-').join('_');
    }
    
    return result;
  }, 1000);
  
  // JSON Operations Benchmarks
  await benchmark.run('JSON Stringify/Parse', () => {
    const complexObject = {
      id: Math.random().toString(36),
      timestamp: Date.now(),
      data: new Array(50).fill(0).map((_, i) => ({
        index: i,
        value: Math.random(),
        nested: {
          a: i * 2,
          b: i * 3,
          c: `string-${i}`
        }
      }))
    };
    
    const jsonString = JSON.stringify(complexObject);
    const parsed = JSON.parse(jsonString);
    
    return parsed;
  }, 1000);
  
  // Array Operations Benchmarks
  await benchmark.run('Array Operations', () => {
    const arr = new Array(1000).fill(0).map((_, i) => i);
    
    // Various array operations
    const filtered = arr.filter(x => x % 2 === 0);
    const mapped = filtered.map(x => x * 2);
    const reduced = mapped.reduce((sum, x) => sum + x, 0);
    const sorted = [...mapped].sort((a, b) => b - a);
    
    return { filtered, mapped, reduced, sorted };
  }, 1000);
  
  // Async Operations Benchmarks
  await benchmark.run('Promise Resolution', async () => {
    const promises = Array.from({ length: 10 }, (_, i) => 
      new Promise(resolve => setTimeout(() => resolve(i), 1))
    );
    
    const results = await Promise.all(promises);
    return results;
  }, 100);
  
  benchmark.printSummary();
  benchmark.exportResults();
  
  console.log('\n✅ Benchmarks completed!');
}

// Run benchmarks if this file is executed directly
if (require.main === module) {
  runBenchmarks().catch(console.error);
}

module.exports = { Benchmark, runBenchmarks };