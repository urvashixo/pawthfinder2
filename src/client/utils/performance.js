/**
 * Performance monitoring and metrics collection utility
 * Tracks component render times, API response times, and user interactions
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.renderTimes = new Map();
    this.apiTimes = new Map();
    this.userInteractions = [];
    this.isEnabled = process.env.NODE_ENV === 'development' || 
                     (typeof localStorage !== 'undefined' && localStorage.getItem('pawthfinder_perf_monitoring') === 'true');
  }

  /**
   * Start timing an operation
   */
  startTiming(name) {
    if (!this.isEnabled) return null;
    
    const startTime = performance.now();
    return {
      name,
      startTime,
      end: () => this.endTiming(name, startTime)
    };
  }

  /**
   * End timing an operation
   */
  endTiming(name, startTime) {
    if (!this.isEnabled) return;
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    this.metrics.get(name).push({
      duration,
      timestamp: Date.now()
    });

    // Keep only last 100 measurements per metric
    const measurements = this.metrics.get(name);
    if (measurements.length > 100) {
      measurements.splice(0, measurements.length - 100);
    }

    // Log slow operations in development
    if (process.env.NODE_ENV === 'development' && duration > 100) {
      console.warn(`Slow operation detected: ${name} took ${duration.toFixed(2)}ms`);
    }
  }

  /**
   * Track component render time
   */
  trackRender(componentName, renderTime) {
    if (!this.isEnabled) return;
    
    if (!this.renderTimes.has(componentName)) {
      this.renderTimes.set(componentName, []);
    }
    
    this.renderTimes.get(componentName).push({
      duration: renderTime,
      timestamp: Date.now()
    });

    // Keep only last 50 render times per component
    const renders = this.renderTimes.get(componentName);
    if (renders.length > 50) {
      renders.splice(0, renders.length - 50);
    }
  }

  /**
   * Track API response time
   */
  trackApiCall(endpoint, method, duration, status, fromCache = false) {
    if (!this.isEnabled) return;
    
    const key = `${method} ${endpoint}`;
    if (!this.apiTimes.has(key)) {
      this.apiTimes.set(key, []);
    }
    
    this.apiTimes.get(key).push({
      duration,
      status,
      fromCache,
      timestamp: Date.now()
    });

    // Keep only last 50 API calls per endpoint
    const calls = this.apiTimes.get(key);
    if (calls.length > 50) {
      calls.splice(0, calls.length - 50);
    }
  }

  /**
   * Track user interaction
   */
  trackInteraction(type, target, duration = null) {
    if (!this.isEnabled) return;
    
    this.userInteractions.push({
      type,
      target,
      duration,
      timestamp: Date.now()
    });

    // Keep only last 100 interactions
    if (this.userInteractions.length > 100) {
      this.userInteractions.splice(0, this.userInteractions.length - 100);
    }
  }

  /**
   * Get performance statistics
   */
  getStats() {
    if (!this.isEnabled) return null;
    
    const stats = {
      metrics: {},
      renderTimes: {},
      apiTimes: {},
      userInteractions: this.userInteractions.slice(-10), // Last 10 interactions
      summary: {
        totalMetrics: this.metrics.size,
        totalComponents: this.renderTimes.size,
        totalApiEndpoints: this.apiTimes.size,
        totalInteractions: this.userInteractions.length
      }
    };

    // Process general metrics
    for (const [name, measurements] of this.metrics.entries()) {
      if (measurements.length > 0) {
        const durations = measurements.map(m => m.duration);
        stats.metrics[name] = this.calculateStats(durations);
      }
    }

    // Process render times
    for (const [component, renders] of this.renderTimes.entries()) {
      if (renders.length > 0) {
        const durations = renders.map(r => r.duration);
        stats.renderTimes[component] = this.calculateStats(durations);
      }
    }

    // Process API times
    for (const [endpoint, calls] of this.apiTimes.entries()) {
      if (calls.length > 0) {
        const durations = calls.map(c => c.duration);
        const cacheHitRate = calls.filter(c => c.fromCache).length / calls.length * 100;
        stats.apiTimes[endpoint] = {
          ...this.calculateStats(durations),
          cacheHitRate: cacheHitRate.toFixed(2) + '%',
          totalCalls: calls.length,
          cachedCalls: calls.filter(c => c.fromCache).length
        };
      }
    }

    return stats;
  }

  /**
   * Calculate statistics for an array of durations
   */
  calculateStats(durations) {
    if (durations.length === 0) return null;
    
    const sorted = [...durations].sort((a, b) => a - b);
    const sum = durations.reduce((a, b) => a + b, 0);
    
    return {
      count: durations.length,
      min: Math.min(...durations).toFixed(2),
      max: Math.max(...durations).toFixed(2),
      avg: (sum / durations.length).toFixed(2),
      median: sorted[Math.floor(sorted.length / 2)].toFixed(2),
      p95: sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
      p99: sorted[Math.floor(sorted.length * 0.99)].toFixed(2)
    };
  }

  /**
   * Get slow operations report
   */
  getSlowOperations(threshold = 100) {
    if (!this.isEnabled) return [];
    
    const slowOps = [];
    
    // Check general metrics
    for (const [name, measurements] of this.metrics.entries()) {
      const slowMeasurements = measurements.filter(m => m.duration > threshold);
      if (slowMeasurements.length > 0) {
        slowOps.push({
          type: 'metric',
          name,
          count: slowMeasurements.length,
          avgDuration: (slowMeasurements.reduce((sum, m) => sum + m.duration, 0) / slowMeasurements.length).toFixed(2),
          maxDuration: Math.max(...slowMeasurements.map(m => m.duration)).toFixed(2)
        });
      }
    }

    // Check render times
    for (const [component, renders] of this.renderTimes.entries()) {
      const slowRenders = renders.filter(r => r.duration > threshold);
      if (slowRenders.length > 0) {
        slowOps.push({
          type: 'render',
          name: component,
          count: slowRenders.length,
          avgDuration: (slowRenders.reduce((sum, r) => sum + r.duration, 0) / slowRenders.length).toFixed(2),
          maxDuration: Math.max(...slowRenders.map(r => r.duration)).toFixed(2)
        });
      }
    }

    // Check API times
    for (const [endpoint, calls] of this.apiTimes.entries()) {
      const slowCalls = calls.filter(c => c.duration > threshold && !c.fromCache);
      if (slowCalls.length > 0) {
        slowOps.push({
          type: 'api',
          name: endpoint,
          count: slowCalls.length,
          avgDuration: (slowCalls.reduce((sum, c) => sum + c.duration, 0) / slowCalls.length).toFixed(2),
          maxDuration: Math.max(...slowCalls.map(c => c.duration)).toFixed(2)
        });
      }
    }

    return slowOps.sort((a, b) => parseFloat(b.maxDuration) - parseFloat(a.maxDuration));
  }

  /**
   * Clear all performance data
   */
  clear() {
    this.metrics.clear();
    this.renderTimes.clear();
    this.apiTimes.clear();
    this.userInteractions = [];
  }

  /**
   * Enable/disable monitoring
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    localStorage.setItem('pawthfinder_perf_monitoring', enabled.toString());
  }

  /**
   * Export performance data
   */
  exportData() {
    if (!this.isEnabled) return null;
    
    return {
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      stats: this.getStats(),
      slowOperations: this.getSlowOperations(),
      rawData: {
        metrics: Object.fromEntries(this.metrics),
        renderTimes: Object.fromEntries(this.renderTimes),
        apiTimes: Object.fromEntries(this.apiTimes),
        userInteractions: this.userInteractions
      }
    };
  }
}

// Create default performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// React hook for tracking component render times
export const usePerformanceTracking = (componentName) => {
  if (!performanceMonitor.isEnabled) return () => {};
  
  return (renderTime) => {
    performanceMonitor.trackRender(componentName, renderTime);
  };
};

// Higher-order component for automatic render time tracking
export const withPerformanceTracking = (WrappedComponent) => {
  if (!performanceMonitor.isEnabled) return WrappedComponent;
  
  const ComponentWithPerformanceTracking = (props) => {
    const startTime = performance.now();
    
    React.useEffect(() => {
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      performanceMonitor.trackRender(WrappedComponent.displayName || WrappedComponent.name, renderTime);
    });
    
    return React.createElement(WrappedComponent, props);
  };
  
  ComponentWithPerformanceTracking.displayName = `withPerformanceTracking(${WrappedComponent.displayName || WrappedComponent.name})`;
  
  return ComponentWithPerformanceTracking;
};

export { PerformanceMonitor };