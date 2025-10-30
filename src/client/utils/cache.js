/**
 * Client-side caching utility for API responses
 * Provides in-memory caching with TTL support and LRU eviction
 */

class CacheEntry {
  constructor(data, ttl = 300000) { // Default 5 minutes TTL
    this.data = data;
    this.timestamp = Date.now();
    this.ttl = ttl;
    this.accessCount = 1;
    this.lastAccessed = Date.now();
  }

  isExpired() {
    return Date.now() - this.timestamp > this.ttl;
  }

  touch() {
    this.accessCount++;
    this.lastAccessed = Date.now();
  }
}

class ApiCache {
  constructor(maxSize = 50) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.hitCount = 0;
    this.missCount = 0;
  }

  /**
   * Generate cache key from endpoint and params
   */
  generateKey(endpoint, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {});
    
    return `${endpoint}:${JSON.stringify(sortedParams)}`;
  }

  /**
   * Get cached data if available and not expired
   */
  get(endpoint, params = {}) {
    const key = this.generateKey(endpoint, params);
    const entry = this.cache.get(key);

    if (!entry) {
      this.missCount++;
      return null;
    }

    if (entry.isExpired()) {
      this.cache.delete(key);
      this.missCount++;
      return null;
    }

    entry.touch();
    this.hitCount++;
    return entry.data;
  }

  /**
   * Store data in cache with TTL
   */
  set(endpoint, params = {}, data, ttl = 300000) {
    const key = this.generateKey(endpoint, params);
    
    // If cache is full, remove least recently used entry
    if (this.cache.size >= this.maxSize) {
      this.evictLRU();
    }

    this.cache.set(key, new CacheEntry(data, ttl));
  }

  /**
   * Remove least recently used entry
   */
  evictLRU() {
    let oldestKey = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  /**
   * Clear expired entries
   */
  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.isExpired()) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache entries
   */
  clear() {
    this.cache.clear();
    this.hitCount = 0;
    this.missCount = 0;
  }

  /**
   * Remove specific cache entry
   */
  invalidate(endpoint, params = {}) {
    const key = this.generateKey(endpoint, params);
    return this.cache.delete(key);
  }

  /**
   * Remove all cache entries matching a pattern
   */
  invalidatePattern(pattern) {
    let deletedCount = 0;
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
        deletedCount++;
      }
    }
    return deletedCount;
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const totalRequests = this.hitCount + this.missCount;
    const hitRate = totalRequests > 0 ? (this.hitCount / totalRequests) * 100 : 0;

    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hitCount: this.hitCount,
      missCount: this.missCount,
      hitRate: hitRate.toFixed(2) + '%',
      totalRequests
    };
  }

  /**
   * Get cache entries for debugging
   */
  getEntries() {
    const entries = [];
    for (const [key, entry] of this.cache.entries()) {
      entries.push({
        key,
        timestamp: entry.timestamp,
        ttl: entry.ttl,
        accessCount: entry.accessCount,
        lastAccessed: entry.lastAccessed,
        isExpired: entry.isExpired(),
        age: Date.now() - entry.timestamp
      });
    }
    return entries.sort((a, b) => b.lastAccessed - a.lastAccessed);
  }
}

// Create default cache instance
export const apiCache = new ApiCache();

// Cache TTL constants
export const CACHE_TTL = {
  SHORT: 60000,      // 1 minute
  MEDIUM: 300000,    // 5 minutes
  LONG: 900000,      // 15 minutes
  VERY_LONG: 3600000 // 1 hour
};

// Auto-cleanup expired entries every 5 minutes
setInterval(() => {
  apiCache.cleanup();
}, 300000);

export { ApiCache, CacheEntry };