/**
 * Performance Debug Panel
 * Shows performance metrics, cache stats, and optimization insights in development
 */

import React, { useState, useEffect, useCallback } from 'react';
import { performanceMonitor } from '../utils/performance';
import { apiClient } from '../utils/apiClient';

const PerformanceDebugPanel = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [stats, setStats] = useState(null);
  const [cacheStats, setCacheStats] = useState(null);
  const [slowOps, setSlowOps] = useState([]);
  const [refreshInterval, setRefreshInterval] = useState(null);

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const refreshStats = useCallback(() => {
    const perfStats = performanceMonitor.getStats();
    const apiCacheStats = apiClient.getCacheStats();
    const slowOperations = performanceMonitor.getSlowOperations(50);

    setStats(perfStats);
    setCacheStats(apiCacheStats);
    setSlowOps(slowOperations);
  }, []);

  useEffect(() => {
    if (isVisible) {
      refreshStats();
      const interval = setInterval(refreshStats, 2000);
      setRefreshInterval(interval);
      
      return () => {
        if (interval) {
          clearInterval(interval);
        }
      };
    } else if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
  }, [isVisible, refreshStats]);

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  const clearStats = () => {
    performanceMonitor.clear();
    apiClient.clearCache();
    refreshStats();
  };

  const exportData = () => {
    const data = performanceMonitor.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pawthfinder-performance-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatNumber = (num) => {
    if (typeof num === 'string') return num;
    return parseFloat(num).toFixed(2);
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={toggleVisibility}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 10000,
          padding: '8px 12px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '12px',
          fontFamily: 'monospace'
        }}
      >
        {isVisible ? '📊 Hide' : '📊 Perf'}
      </button>

      {/* Debug Panel */}
      {isVisible && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            width: '400px',
            maxHeight: '80vh',
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            color: '#00ff00',
            padding: '16px',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '12px',
            zIndex: 9999,
            overflow: 'auto',
            border: '1px solid #333'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, color: '#00ff00' }}>Performance Debug</h3>
            <div>
              <button
                onClick={clearStats}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  fontSize: '10px',
                  marginRight: '8px'
                }}
              >
                Clear
              </button>
              <button
                onClick={exportData}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  fontSize: '10px',
                  marginRight: '8px'
                }}
              >
                Export
              </button>
              <button
                onClick={toggleVisibility}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer',
                  fontSize: '10px'
                }}
              >
                ×
              </button>
            </div>
          </div>

          {/* Cache Stats */}
          {cacheStats && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ color: '#ffc107', margin: '0 0 8px 0' }}>Cache Stats</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>Hit Rate: {cacheStats.hitRate}</div>
                <div>Size: {cacheStats.size}/{cacheStats.maxSize}</div>
                <div>Hits: {cacheStats.hitCount}</div>
                <div>Misses: {cacheStats.missCount}</div>
              </div>
            </div>
          )}

          {/* Performance Metrics */}
          {stats && stats.metrics && Object.keys(stats.metrics).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ color: '#17a2b8', margin: '0 0 8px 0' }}>Metrics (ms)</h4>
              {Object.entries(stats.metrics).map(([name, metric]) => (
                <div key={name} style={{ marginBottom: '4px' }}>
                  <div style={{ fontWeight: 'bold' }}>{name}</div>
                  <div style={{ fontSize: '10px', color: '#ccc' }}>
                    avg: {formatNumber(metric.avg)} | 
                    p95: {formatNumber(metric.p95)} | 
                    count: {metric.count}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Render Times */}
          {stats && stats.renderTimes && Object.keys(stats.renderTimes).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ color: '#fd7e14', margin: '0 0 8px 0' }}>Render Times (ms)</h4>
              {Object.entries(stats.renderTimes).map(([component, times]) => (
                <div key={component} style={{ marginBottom: '4px' }}>
                  <div style={{ fontWeight: 'bold' }}>{component}</div>
                  <div style={{ fontSize: '10px', color: '#ccc' }}>
                    avg: {formatNumber(times.avg)} | 
                    max: {formatNumber(times.max)} | 
                    count: {times.count}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* API Times */}
          {stats && stats.apiTimes && Object.keys(stats.apiTimes).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ color: '#20c997', margin: '0 0 8px 0' }}>API Times (ms)</h4>
              {Object.entries(stats.apiTimes).map(([endpoint, times]) => (
                <div key={endpoint} style={{ marginBottom: '4px' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '10px' }}>{endpoint}</div>
                  <div style={{ fontSize: '10px', color: '#ccc' }}>
                    avg: {formatNumber(times.avg)} | 
                    cache: {times.cacheHitRate} | 
                    calls: {times.totalCalls}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Slow Operations */}
          {slowOps.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ color: '#dc3545', margin: '0 0 8px 0' }}>Slow Operations (&gt;50ms)</h4>
              {slowOps.slice(0, 5).map((op, index) => (
                <div key={index} style={{ marginBottom: '4px' }}>
                  <div style={{ fontWeight: 'bold', color: '#ff6b6b' }}>{op.name}</div>
                  <div style={{ fontSize: '10px', color: '#ccc' }}>
                    max: {formatNumber(op.maxDuration)}ms | 
                    avg: {formatNumber(op.avgDuration)}ms | 
                    count: {op.count}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Summary */}
          {stats && stats.summary && (
            <div>
              <h4 style={{ color: '#6f42c1', margin: '0 0 8px 0' }}>Summary</h4>
              <div style={{ fontSize: '10px', color: '#ccc' }}>
                <div>Metrics: {stats.summary.totalMetrics}</div>
                <div>Components: {stats.summary.totalComponents}</div>
                <div>API Endpoints: {stats.summary.totalApiEndpoints}</div>
                <div>Interactions: {stats.summary.totalInteractions}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default PerformanceDebugPanel;