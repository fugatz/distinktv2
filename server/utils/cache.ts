/**
 * Simple in-memory cache for optimizing frequently accessed data
 */

interface CacheItem<T> {
  data: T;
  expiry: number;
}

class Cache {
  private cache: Map<string, CacheItem<any>> = new Map();
  private defaultTTL: number = 5 * 60 * 1000; // 5 minutes in milliseconds

  /**
   * Get an item from the cache
   * @param key The cache key
   * @returns The cached data or undefined if not found or expired
   */
  get<T>(key: string): T | undefined {
    const item = this.cache.get(key);
    
    // If item doesn't exist or is expired, return undefined
    if (!item || item.expiry < Date.now()) {
      if (item) {
        // Clean up expired item
        this.cache.delete(key);
      }
      return undefined;
    }
    
    return item.data as T;
  }

  /**
   * Set an item in the cache
   * @param key The cache key
   * @param data The data to cache
   * @param ttl Optional time-to-live in milliseconds (defaults to 5 minutes)
   */
  set<T>(key: string, data: T, ttl: number = this.defaultTTL): void {
    const expiry = Date.now() + ttl;
    this.cache.set(key, { data, expiry });
  }

  /**
   * Remove an item from the cache
   * @param key The cache key
   */
  del(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all items from the cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Invalidate cache entries that match a pattern
   * @param pattern String pattern to match against keys
   */
  invalidatePattern(pattern: string): void {
    // Convert keys to array first to avoid iterator issues
    const keys = Array.from(this.cache.keys());
    for (const key of keys) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get or set cache (retrieve from cache if exists, otherwise execute fn and cache result)
   * @param key The cache key
   * @param fn Function that returns the data to cache
   * @param ttl Optional time-to-live in milliseconds
   * @returns The cached or newly retrieved data
   */
  async getOrSet<T>(key: string, fn: () => Promise<T>, ttl?: number): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }
    
    try {
      const data = await fn();
      // Only cache valid data (not null or undefined)
      if (data !== null && data !== undefined) {
        this.set(key, data, ttl);
      }
      return data;
    } catch (error) {
      console.error(`Cache error for key ${key}:`, error);
      throw error;
    }
  }
}

// Create a singleton instance
export const cache = new Cache();