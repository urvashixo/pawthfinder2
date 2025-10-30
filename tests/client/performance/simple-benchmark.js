/**
 * Simple performance benchmark for core utilities
 * Run with: node tests/client/performance/simple-benchmark.js
 */

const { performance } = require('perf_hooks');

// Simple benchmark runner
class SimpleBenchmark {
  constructor() {
    this.results = {};
  }

  async run(name, fn, iterations = 1000) {
    console.log(`Running ${name} (${iterations} iterations)...`);
    
    const times = [];
    
    // Warm up
    for (let i = 0; i < 10; i++) {
      await fn();
    }
    
    // Run benchmark
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await fn();
      const end = performance.now();
      times.push(end - start);
    }
    
    // Calculate stats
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
      p99: times[Math.floor(times.length * 0.99)].toFixed(4)
    };
    
    this.results[name] = results;
    this.printResults(results);
    
    return results;
  }

  printResults(results) {
    console.log(`\n📊 ${results.name}:`);
    console.log(`   Min:      ${results.min}ms`);
    console.log(`   Max:      ${results.max}ms`);
    console.log(`   Average:  ${results.avg}ms`);
    console.log(`   Median:   ${results.median}ms`);
    console.log(`   95th %:   ${results.p95}ms`);
    console.log(`   99th %:   ${results.p99}ms`);
    console.log('');
  }

  printSummary() {
    console.log('\n🏆 Summary:');
    console.log('=' .repeat(50));
    
    Object.values(this.results).forEach(result => {
      console.log(`${result.name.padEnd(30)} ${result.avg.padStart(8)}ms avg`);
    });
    
    console.log('=' .repeat(50));
  }
}

// Simple cache implementation for testing
class SimpleCache {
  constructor(maxSize = 100) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  set(key, value) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, { value, timestamp: Date.now() });
  }

  get(key) {
    const entry = this.cache.get(key);
    return entry ? entry.value : null;
  }

  clear() {
    this.cache.clear();
  }
}

// Simple performance monitor
class SimplePerformanceMonitor {
  constructor() {
    this.metrics = new Map();
  }

  startTiming(name) {
    const startTime = performance.now();
    return {
      end: () => {
        const duration = performance.now() - startTime;
        if (!this.metrics.has(name)) {
          this.metrics.set(name, []);
        }
        this.metrics.get(name).push(duration);
      }
    };
  }

  getStats() {
    const stats = {};
    for (const [name, measurements] of this.metrics.entries()) {
      if (measurements.length > 0) {
        const sorted = [...measurements].sort((a, b) => a - b);
        const sum = measurements.reduce((a, b) => a + b, 0);
        stats[name] = {
          count: measurements.length,
          avg: (sum / measurements.length).toFixed(2),
          min: Math.min(...measurements).toFixed(2),
          max: Math.max(...measurements).toFixed(2),
          median: sorted[Math.floor(sorted.length / 2)].toFixed(2)
        };
      }
    }
    return stats;
  }

  clear() {
    this.metrics.clear();
  }
}

async function runBenchmarks() {
  console.log('🚀 Starting Performance Benchmarks\n');
  
  const benchmark = new SimpleBenchmark();
  
  // Cache Performance
  await benchmark.run('Cache Set Operation', () => {
    const cache = new SimpleCache(1000);
    const key = Math.random().toString(36);
    cache.set(key, { data: key });
  }, 10000);
  
  const cacheGetFn = (() => {
    const cache = new SimpleCache(1000);
    // Pre-populate
    for (let i = 0; i < 100; i++) {
      cache.set(`key${i}`, { data: i });
    }
    
    return () => {
      const randomKey = `key${Math.floor(Math.random() * 100)}`;
      cache.get(randomKey);
    };
  })();
  
  await benchmark.run('Cache Get Operation', cacheGetFn, 10000);
  
  // Performance Monitor
  await benchmark.run('Performance Monitor Timing', () => {
    const monitor = new SimplePerformanceMonitor();
    const timer = monitor.startTiming('test-operation');
    
    // Simulate work
    const start = performance.now();
    while (performance.now() - start < 1) {
      // Busy wait for 1ms
    }
    
    timer.end();
  }, 1000);
  
  await benchmark.run('Performance Monitor Stats', () => {
    const monitor = new SimplePerformanceMonitor();
    
    // Pre-populate
    for (let i = 0; i < 100; i++) {
      const timer = monitor.startTiming('test-op');
      timer.end();
    }
    
    monitor.getStats();
  }, 1000);
  
  // Object Operations
  await benchmark.run('Object Creation', () => {
    const obj = {
      id: Math.random(),
      timestamp: Date.now(),
      data: new Array(100).fill(0).map((_, i) => ({
        index: i,
        value: Math.random()
      }))
    };
    return obj;
  }, 1000);
  
  // Array Operations
  await benchmark.run('Array Operations', () => {
    const arr = new Array(1000).fill(0).map((_, i) => i);
    const filtered = arr.filter(x => x % 2 === 0);
    const mapped = filtered.map(x => x * 2);
    const reduced = mapped.reduce((sum, x) => sum + x, 0);
    return { filtered, mapped, reduced };
  }, 1000);
  
  // JSON Operations
  await benchmark.run('JSON Stringify/Parse', () => {
    const obj = {
      id: Math.random().toString(36),
      data: new Array(50).fill(0).map((_, i) => ({
        index: i,
        value: Math.random(),
        nested: { a: i, b: i * 2 }
      }))
    };
    const json = JSON.stringify(obj);
    const parsed = JSON.parse(json);
    return parsed;
  }, 1000);
  
  // String Operations
  await benchmark.run('String Manipulation', () => {
    let str = 'test-string-for-manipulation';
    for (let i = 0; i < 10; i++) {
      str = str.replace(/test/, 'modified');
      str = str.toUpperCase().toLowerCase();
      str = str.split('-').join('_');
    }
    return str;
  }, 1000);
  
  benchmark.printSummary();
  
  console.log('\n✅ Benchmarks completed!');
}

// Run benchmarks
if (require.main === module) {
  runBenchmarks().catch(console.error);
}

module.exports = { SimpleBenchmark, runBenchmarks };