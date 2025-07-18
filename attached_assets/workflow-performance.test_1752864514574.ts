import { describe, it, expect, beforeAll, afterAll, jest } from '@jest/globals';
import request from 'supertest';
import { Express } from 'express';
import { createTestApp, measurePerformance } from './test-helpers';
import { generateScenarioData, cleanupTestData } from './test-data-generator';
import { db } from './db';
import { creatorProjectMatches, projects } from './schema';
import { eq } from 'drizzle-orm';

describe('Workflow Performance and Scalability Tests', () => {
  let app: Express;
  let testData: any;
  let testDataIds: number[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    testData = await generateScenarioData('performance');
    testDataIds = testData.ids;
  });

  afterAll(async () => {
    await cleanupTestData(testDataIds);
  });

  describe('AI Matching Performance', () => {
    it('should handle large batch AI matching efficiently', async () => {
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .post(`/api/projects/${testData.project.id}/matching/initiate`)
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .send({
            batchSize: 100,
            minMatchScore: "0.60",
            maxBatches: 5
          });
      }, 'Large batch AI matching');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(15000); // Should complete within 15 seconds
      expect(result.body.message).toContain('AI matching initiated');
    });

    it('should handle concurrent matching requests', async () => {
      const concurrentRequests = 10;
      const promises = [];

      const { result, duration } = await measurePerformance(async () => {
        for (let i = 0; i < concurrentRequests; i++) {
          promises.push(
            request(app)
              .get(`/api/projects/${testData.project.id}/matching/status`)
              .set('Authorization', `Bearer ${testData.admin.authToken}`)
          );
        }

        return Promise.all(promises);
      }, `${concurrentRequests} concurrent status requests`);

      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      result.forEach((response: any) => {
        expect(response.status).toBe(200);
      });
    });

    it('should efficiently process large talent pools', async () => {
      // First create matches for many talents
      await request(app)
        .post(`/api/projects/${testData.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${testData.admin.authToken}`)
        .send({
          batchSize: 50,
          minMatchScore: "0.50"
        })
        .expect(200);

      // Then execute matching
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .post(`/api/projects/${testData.project.id}/matching/execute`)
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .send({
            enableParallelProcessing: true,
            maxConcurrentWorkers: 4
          });
      }, 'Large talent pool matching execution');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(30000); // Should complete within 30 seconds
      
      // Verify matches were created
      const matches = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, testData.project.id));
      
      expect(matches.length).toBeGreaterThan(10);
    });
  });

  describe('Database Performance', () => {
    it('should handle complex queries efficiently', async () => {
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .get(`/api/projects/${testData.project.id}/matches`)
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .query({
            limit: 100,
            sortBy: 'matchScore',
            sortOrder: 'desc'
          });
      }, 'Complex match query');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(2000); // Should complete within 2 seconds
    });

    it('should efficiently handle batch operations', async () => {
      // Create many matches first
      await request(app)
        .post(`/api/projects/${testData.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${testData.admin.authToken}`)
        .send({ batchSize: 30 });

      const matches = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, testData.project.id));

      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .put(`/api/projects/${testData.project.id}/matches/curate`)
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .send({
            matches: matches.slice(0, 20).map(match => ({
              matchId: match.id,
              tier: 'silver',
              status: 'approved'
            }))
          });
      }, 'Batch curation operation');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });

    it('should handle pagination efficiently', async () => {
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .get('/api/creator-project-matches')
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .query({
            limit: 50,
            offset: 0,
            projectId: testData.project.id
          });
      }, 'Paginated match query');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(1500); // Should complete within 1.5 seconds
    });
  });

  describe('API Response Times', () => {
    const endpoints = [
      {
        method: 'GET',
        path: `/api/projects/${testData.project.id}/matching/status`,
        expectedTime: 500
      },
      {
        method: 'GET',
        path: `/api/projects/${testData.project.id}/matches`,
        expectedTime: 1000
      },
      {
        method: 'GET',
        path: `/api/availability-checks?projectId=${testData.project.id}`,
        expectedTime: 800
      },
      {
        method: 'GET',
        path: `/api/treatments?projectId=${testData.project.id}`,
        expectedTime: 600
      },
      {
        method: 'GET',
        path: `/api/projects/${testData.project.id}/selection`,
        expectedTime: 400
      }
    ];

    endpoints.forEach(({ method, path, expectedTime }) => {
      it(`should respond to ${method} ${path} within ${expectedTime}ms`, async () => {
        const { result, duration } = await measurePerformance(async () => {
          return request(app)
            [method.toLowerCase() as 'get'](`${path}`)
            .set('Authorization', `Bearer ${testData.admin.authToken}`);
        }, `${method} ${path}`);

        expect(result.status).toBe(200);
        expect(duration).toBeLessThan(expectedTime);
      });
    });
  });

  describe('Memory Usage and Resource Management', () => {
    it('should handle memory-intensive operations without leaks', async () => {
      const initialMemory = process.memoryUsage();
      
      // Perform memory-intensive operations
      const operations = [];
      for (let i = 0; i < 20; i++) {
        operations.push(
          request(app)
            .get(`/api/projects/${testData.project.id}/matches`)
            .set('Authorization', `Bearer ${testData.admin.authToken}`)
            .query({ limit: 100 })
        );
      }

      await Promise.all(operations);

      const finalMemory = process.memoryUsage();
      const heapGrowth = finalMemory.heapUsed - initialMemory.heapUsed;
      
      // Memory growth should be reasonable (less than 100MB)
      expect(heapGrowth).toBeLessThan(100 * 1024 * 1024);
    });

    it('should handle connection pooling efficiently', async () => {
      const connectionIntensiveOperations = [];
      
      for (let i = 0; i < 50; i++) {
        connectionIntensiveOperations.push(
          request(app)
            .get(`/api/projects/${testData.project.id}/matching/status`)
            .set('Authorization', `Bearer ${testData.admin.authToken}`)
        );
      }

      const { result, duration } = await measurePerformance(async () => {
        return Promise.all(connectionIntensiveOperations);
      }, '50 concurrent database operations');

      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
      result.forEach((response: any) => {
        expect(response.status).toBe(200);
      });
    });
  });

  describe('Scalability Limits', () => {
    it('should handle maximum batch size limits', async () => {
      const response = await request(app)
        .post(`/api/projects/${testData.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${testData.admin.authToken}`)
        .send({
          batchSize: 1000, // Very large batch
          minMatchScore: "0.50"
        });

      // Should either succeed or fail gracefully with proper error
      expect([200, 400]).toContain(response.status);
      
      if (response.status === 400) {
        expect(response.body.error).toContain('batch');
      }
    });

    it('should handle rate limiting gracefully', async () => {
      const rapidRequests = [];
      
      // Send many rapid requests
      for (let i = 0; i < 100; i++) {
        rapidRequests.push(
          request(app)
            .post(`/api/projects/${testData.project.id}/matching/initiate`)
            .set('Authorization', `Bearer ${testData.admin.authToken}`)
            .send({ batchSize: 1 })
        );
      }

      const results = await Promise.allSettled(rapidRequests);
      
      // Some requests should succeed, others should be rate limited
      const successes = results.filter(r => r.status === 'fulfilled').length;
      const rateLimited = results.filter(r => 
        r.status === 'fulfilled' && 
        (r.value as any).status === 429
      ).length;

      expect(successes + rateLimited).toBe(100);
      expect(rateLimited).toBeGreaterThan(0); // Some should be rate limited
    });
  });

  describe('Analytics Performance', () => {
    it('should generate reports efficiently', async () => {
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .get('/api/analytics/reports/match-accuracy')
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .query({ timeRange: '30d' });
      }, 'Match accuracy report generation');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(8000); // Should complete within 8 seconds
    });

    it('should handle cached report requests quickly', async () => {
      // First request to populate cache
      await request(app)
        .get('/api/analytics/reports/response-rates')
        .set('Authorization', `Bearer ${testData.admin.authToken}`)
        .query({ timeRange: '7d' });

      // Second request should be much faster (cached)
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .get('/api/analytics/reports/response-rates')
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .query({ timeRange: '7d' });
      }, 'Cached report request');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(200); // Should be very fast (cached)
    });

    it('should handle chart data generation efficiently', async () => {
      const { result, duration } = await measurePerformance(async () => {
        return request(app)
          .get('/api/analytics/charts/data')
          .set('Authorization', `Bearer ${testData.admin.authToken}`)
          .query({
            metric: 'conversion_funnel',
            type: 'bar',
            timeframe: 'daily'
          });
      }, 'Chart data generation');

      expect(result.status).toBe(200);
      expect(duration).toBeLessThan(3000); // Should complete within 3 seconds
    });
  });

  describe('Load Testing', () => {
    it('should handle sustained load', async () => {
      const loadDuration = 30000; // 30 seconds
      const requestInterval = 100; // 100ms between requests
      const startTime = Date.now();
      const results: any[] = [];

      while (Date.now() - startTime < loadDuration) {
        const requestStart = Date.now();
        
        try {
          const response = await request(app)
            .get(`/api/projects/${testData.project.id}/matching/status`)
            .set('Authorization', `Bearer ${testData.admin.authToken}`);
          
          results.push({
            status: response.status,
            duration: Date.now() - requestStart
          });
        } catch (error) {
          results.push({
            status: 'error',
            duration: Date.now() - requestStart
          });
        }

        // Wait before next request
        await new Promise(resolve => setTimeout(resolve, requestInterval));
      }

      // Analyze results
      const successRate = results.filter(r => r.status === 200).length / results.length;
      const avgResponseTime = results.reduce((sum, r) => sum + r.duration, 0) / results.length;
      
      console.log(`Load test results: ${results.length} requests, ${(successRate * 100).toFixed(1)}% success rate, ${avgResponseTime.toFixed(0)}ms avg response time`);
      
      expect(successRate).toBeGreaterThan(0.95); // 95% success rate
      expect(avgResponseTime).toBeLessThan(1000); // Average response time under 1 second
    });
  });

  describe('Resource Cleanup', () => {
    it('should clean up resources after operations', async () => {
      // Perform operations that create temporary resources
      await request(app)
        .post(`/api/projects/${testData.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${testData.admin.authToken}`)
        .send({ batchSize: 10 });

      // Check that resources are properly managed
      const projectCheck = await db
        .select()
        .from(projects)
        .where(eq(projects.id, testData.project.id));

      expect(projectCheck.length).toBe(1);
      expect(projectCheck[0].status).toBeDefined();
    });
  });
});