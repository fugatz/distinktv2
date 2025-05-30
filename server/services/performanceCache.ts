import crypto from 'crypto';
import { storage } from '../storage';

export interface CacheEntry {
  data: any;
  expiresAt: Date;
  hitCount: number;
}

export class PerformanceCache {
  private defaultTTL = 3600; // 1 hour in seconds
  
  // Generate cache key from document content
  generateCacheKey(content: string, documentType: string): string {
    const contentHash = crypto.createHash('sha256').update(content).digest('hex');
    return `extract_${documentType}_${contentHash.substring(0, 16)}`;
  }
  
  // Generate cache key for benchmark data
  generateBenchmarkCacheKey(projectType: string, budget: number, deliverables: number): string {
    const benchmarkKey = `${projectType}_${budget}_${deliverables}`;
    const keyHash = crypto.createHash('sha256').update(benchmarkKey).digest('hex');
    return `benchmark_${keyHash.substring(0, 16)}`;
  }
  
  // Store extraction result in cache
  async cacheExtractionResult(
    cacheKey: string, 
    data: any, 
    documentHash?: string,
    ttlSeconds: number = this.defaultTTL
  ): Promise<void> {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    
    try {
      await storage.createPerformanceCache({
        cacheKey,
        cacheData: data,
        documentHash,
        expiresAt,
        hitCount: 0
      });
    } catch (error) {
      console.log('Cache storage failed, continuing without cache:', error);
    }
  }
  
  // Retrieve cached extraction result
  async getCachedExtractionResult(cacheKey: string): Promise<any | null> {
    try {
      const cached = await storage.getPerformanceCache(cacheKey);
      
      if (!cached) {
        return null;
      }
      
      // Check if cache has expired
      if (cached.expiresAt < new Date()) {
        await storage.deletePerformanceCache(cacheKey);
        return null;
      }
      
      // Increment hit count
      await storage.incrementCacheHitCount(cacheKey);
      
      return cached.cacheData;
    } catch (error) {
      console.log('Cache retrieval failed:', error);
      return null;
    }
  }
  
  // Store benchmark data in cache
  async cacheBenchmarkData(
    projectType: string,
    budget: number,
    deliverables: number,
    benchmarkData: any,
    ttlSeconds: number = 86400 // 24 hours for benchmark data
  ): Promise<void> {
    const cacheKey = this.generateBenchmarkCacheKey(projectType, budget, deliverables);
    
    try {
      await this.cacheExtractionResult(cacheKey, benchmarkData, undefined, ttlSeconds);
    } catch (error) {
      console.log('Benchmark cache storage failed:', error);
    }
  }
  
  // Retrieve cached benchmark data
  async getCachedBenchmarkData(
    projectType: string,
    budget: number,
    deliverables: number
  ): Promise<any | null> {
    const cacheKey = this.generateBenchmarkCacheKey(projectType, budget, deliverables);
    return await this.getCachedExtractionResult(cacheKey);
  }
  
  // Clean expired cache entries
  async cleanExpiredCache(): Promise<number> {
    try {
      return await storage.cleanExpiredCache();
    } catch (error) {
      console.log('Cache cleanup failed:', error);
      return 0;
    }
  }
  
  // Get cache statistics
  async getCacheStats(): Promise<{
    totalEntries: number;
    totalHits: number;
    averageHitCount: number;
    cacheHitRate: number;
  }> {
    try {
      return await storage.getCacheStatistics();
    } catch (error) {
      console.log('Cache stats retrieval failed:', error);
      return {
        totalEntries: 0,
        totalHits: 0,
        averageHitCount: 0,
        cacheHitRate: 0
      };
    }
  }
}

export const performanceCache = new PerformanceCache();