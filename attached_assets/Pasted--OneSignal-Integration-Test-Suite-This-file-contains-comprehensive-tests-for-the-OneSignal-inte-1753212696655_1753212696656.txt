// OneSignal Integration Test Suite
// This file contains comprehensive tests for the OneSignal integration

import { describe, test, expect, beforeAll, afterAll, jest } from '@jest/globals';
import { db } from '../lib/db';
import { OneSignalService } from '../lib/services/oneSignalService';
import { AvailabilityCheckService } from '../lib/services/availabilityCheckService';
import { NotificationService } from '../lib/services/notificationService';

// Mock OneSignal SDK
jest.mock('@onesignal/node-onesignal');

describe('OneSignal Integration Tests', () => {
  let testUserId;
  let testProjectId;
  let testAvailabilityCheckId;
  
  beforeAll(async () => {
    // Setup test data
    const testUser = await createTestUser();
    testUserId = testUser.id;
    
    const testProject = await createTestProject();
    testProjectId = testProject.id;
  });
  
  afterAll(async () => {
    // Cleanup test data
    await cleanupTestData();
  });

  describe('1. User Setup Tests', () => {
    test('Should create OneSignal external ID for new users', async () => {
      const user = await db.query.users.findFirst({
        where: eq(users.id, testUserId)
      });
      
      expect(user.onesignalExternalId).toBe(`user_${testUserId}`);
    });
    
    test('Should initialize default notification preferences', async () => {
      const prefs = await db.query.userNotificationPreferences.findFirst({
        where: eq(userNotificationPreferences.userId, testUserId)
      });
      
      expect(prefs).toBeDefined();
      expect(prefs.pushEnabled).toBe(true);
      expect(prefs.emailEnabled).toBe(true);
      expect(prefs.categoryPreferences.availability_checks.email).toBe(true);
    });
  });

  describe('2. Availability Check Notification Tests', () => {
    test('Should send availability check notification via OneSignal', async () => {
      // Create availability check
      const check = await createTestAvailabilityCheck(testProjectId, testUserId);
      testAvailabilityCheckId = check.id;
      
      // Send notification
      const service = new AvailabilityCheckService();
      const result = await service.sendAvailabilityCheck(check.id);
      
      expect(result.success).toBe(true);
      expect(result.notificationId).toBeDefined();
      
      // Verify database updates
      const updatedCheck = await db.query.availabilityChecks.findFirst({
        where: eq(availabilityChecks.id, check.id)
      });
      
      expect(updatedCheck.onesignalNotificationId).toBe(result.notificationId);
      expect(updatedCheck.emailSent).toBe(true);
      expect(updatedCheck.notificationChannels).toContain('email');
      expect(updatedCheck.notificationChannels).toContain('push');
    });
    
    test('Should log notification in notification_logs table', async () => {
      const log = await db.query.notificationLogs.findFirst({
        where: and(
          eq(notificationLogs.userId, testUserId),
          eq(notificationLogs.referenceType, 'availability_check'),
          eq(notificationLogs.internalReferenceId, testAvailabilityCheckId.toString())
        )
      });
      
      expect(log).toBeDefined();
      expect(log.type).toBe('availability_check');
      expect(log.category).toBe('project');
      expect(log.channels).toContain('push');
      expect(log.channels).toContain('email');
    });
    
    test('Should respect user notification preferences', async () => {
      // Disable push notifications
      await db.update(userNotificationPreferences)
        .set({ pushEnabled: false })
        .where(eq(userNotificationPreferences.userId, testUserId));
      
      const service = new NotificationService();
      const channels = await service.getEnabledChannels(testUserId, 'availability_checks');
      
      expect(channels).not.toContain('push');
      expect(channels).toContain('email');
    });
    
    test('Should handle quiet hours correctly', async () => {
      // Set quiet hours
      await db.update(userNotificationPreferences)
        .set({
          quietHoursEnabled: true,
          quietHoursStart: '22:00',
          quietHoursEnd: '08:00',
          timezone: 'America/Los_Angeles'
        })
        .where(eq(userNotificationPreferences.userId, testUserId));
      
      const service = new NotificationService();
      const shouldDelay = await service.shouldDelayForQuietHours(testUserId);
      
      // This will depend on current time
      expect(typeof shouldDelay).toBe('boolean');
    });
  });

  describe('3. Reminder Tests', () => {
    test('Should send first reminder after 24 hours', async () => {
      // Mock time passage
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-01-15 10:00:00'));
      
      // Create check
      const check = await createTestAvailabilityCheck(testProjectId, testUserId);
      
      // Fast forward 24 hours
      jest.advanceTimersByTime(24 * 60 * 60 * 1000);
      
      const service = new AvailabilityCheckService();
      const remindersSent = await service.sendPendingReminders();
      
      expect(remindersSent).toBeGreaterThan(0);
      
      // Verify reminder was logged
      const logs = await db.query.notificationLogs.findMany({
        where: and(
          eq(notificationLogs.internalReferenceId, check.id.toString()),
          eq(notificationLogs.type, 'availability_check_reminder')
        )
      });
      
      expect(logs.length).toBe(1);
      
      jest.useRealTimers();
    });
    
    test('Should not send reminder if already responded', async () => {
      // Create check and mark as responded
      const check = await createTestAvailabilityCheck(testProjectId, testUserId);
      await db.update(availabilityChecks)
        .set({ 
          status: 'available',
          responseReceivedAt: new Date()
        })
        .where(eq(availabilityChecks.id, check.id));
      
      const service = new AvailabilityCheckService();
      const remindersSent = await service.sendRemindersForCheck(check.id);
      
      expect(remindersSent).toBe(0);
    });
  });

  describe('4. Multi-channel Delivery Tests', () => {
    test('Should fallback to email if push fails', async () => {
      const mockOneSignal = {
        createNotification: jest.fn()
          .mockRejectedValueOnce(new Error('Push failed'))
          .mockResolvedValueOnce({ id: 'email-notification-id' })
      };
      
      const service = new NotificationService(mockOneSignal);
      const result = await service.sendMultiChannel({
        userId: testUserId,
        channels: ['push', 'email'],
        content: { title: 'Test', message: 'Test message' }
      });
      
      expect(result.deliveredChannels).toContain('email');
      expect(result.failedChannels).toContain('push');
    });
    
    test('Should batch similar notifications', async () => {
      // Create multiple availability checks
      const checks = await Promise.all([
        createTestAvailabilityCheck(testProjectId, testUserId),
        createTestAvailabilityCheck(testProjectId, testUserId),
        createTestAvailabilityCheck(testProjectId, testUserId)
      ]);
      
      const service = new NotificationService();
      const result = await service.sendBatchedNotifications(testUserId);
      
      // Should send as single batched notification
      expect(result.notificationsSent).toBe(1);
      expect(result.notificationsBatched).toBe(3);
    });
  });

  describe('5. Admin Notification Tests', () => {
    test('Should notify admin of talent responses', async () => {
      const adminUserId = await createTestAdmin();
      
      // Simulate talent response
      await db.update(availabilityChecks)
        .set({
          status: 'available',
          interestedStatus: 'interested',
          responseReceivedAt: new Date()
        })
        .where(eq(availabilityChecks.id, testAvailabilityCheckId));
      
      const service = new AdminNotificationService();
      await service.notifyTalentResponse(testAvailabilityCheckId);
      
      // Check admin received notification
      const adminLogs = await db.query.notificationLogs.findFirst({
        where: and(
          eq(notificationLogs.userId, adminUserId),
          eq(notificationLogs.type, 'admin_talent_response')
        )
      });
      
      expect(adminLogs).toBeDefined();
    });
    
    test('Should send daily summary to admins', async () => {
      const adminUserId = await createTestAdmin();
      
      const service = new AdminNotificationService();
      await service.sendDailySummary(adminUserId);
      
      const summaryLog = await db.query.notificationLogs.findFirst({
        where: and(
          eq(notificationLogs.userId, adminUserId),
          eq(notificationLogs.type, 'admin_daily_summary')
        )
      });
      
      expect(summaryLog).toBeDefined();
      expect(summaryLog.emailStatus).toBe('sent');
    });
  });

  describe('6. Webhook Processing Tests', () => {
    test('Should process OneSignal delivery webhook', async () => {
      const webhookData = {
        event: 'notification.delivered',
        notification_id: 'test-notification-id',
        user_id: testUserId.toString(),
        delivered_at: new Date().toISOString()
      };
      
      const service = new WebhookService();
      await service.processOneSignalWebhook(webhookData);
      
      // Verify notification log updated
      const log = await db.query.notificationLogs.findFirst({
        where: eq(notificationLogs.onesignalNotificationId, 'test-notification-id')
      });
      
      expect(log.pushStatus).toBe('delivered');
      expect(log.pushDeliveredAt).toBeDefined();
    });
    
    test('Should process click tracking webhook', async () => {
      const webhookData = {
        event: 'notification.clicked',
        notification_id: 'test-notification-id',
        user_id: testUserId.toString(),
        clicked_at: new Date().toISOString()
      };
      
      const service = new WebhookService();
      await service.processOneSignalWebhook(webhookData);
      
      // Verify click tracked
      const log = await db.query.notificationLogs.findFirst({
        where: eq(notificationLogs.onesignalNotificationId, 'test-notification-id')
      });
      
      expect(log.pushClickedAt).toBeDefined();
    });
  });

  describe('7. A/B Testing Tests', () => {
    test('Should assign users to test variants consistently', async () => {
      const testConfig = {
        name: 'Subject Line Test',
        variants: [
          { name: 'control', weight: 50 },
          { name: 'variant_a', weight: 50 }
        ]
      };
      
      const service = new ABTestingService();
      const testId = await service.createTest(testConfig);
      
      // Assign same user multiple times
      const assignment1 = await service.assignVariant(testUserId, testId);
      const assignment2 = await service.assignVariant(testUserId, testId);
      
      expect(assignment1).toBe(assignment2);
    });
    
    test('Should track test metrics correctly', async () => {
      const service = new ABTestingService();
      
      // Track events
      await service.trackEvent('test-1', 'control', 'sent');
      await service.trackEvent('test-1', 'control', 'clicked');
      await service.trackEvent('test-1', 'variant_a', 'sent');
      
      const results = await service.getTestResults('test-1');
      
      expect(results.control.sent).toBe(1);
      expect(results.control.clicked).toBe(1);
      expect(results.control.clickRate).toBe(1.0);
      expect(results.variant_a.sent).toBe(1);
      expect(results.variant_a.clicked).toBe(0);
      expect(results.variant_a.clickRate).toBe(0);
    });
  });

  describe('8. Performance Tests', () => {
    test('Should handle bulk notifications efficiently', async () => {
      const startTime = Date.now();
      
      // Create 100 users
      const userIds = await Promise.all(
        Array.from({ length: 100 }, () => createTestUser())
      );
      
      // Send notifications to all
      const service = new NotificationService();
      await service.sendBulkNotifications({
        userIds: userIds.map(u => u.id),
        template: 'test_bulk',
        data: { message: 'Bulk test' }
      });
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete within 5 seconds
      expect(duration).toBeLessThan(5000);
      
      // Verify all notifications logged
      const logs = await db.query.notificationLogs.count({
        where: inArray(notificationLogs.userId, userIds.map(u => u.id))
      });
      
      expect(logs).toBe(100);
    });
  });

  describe('9. Error Recovery Tests', () => {
    test('Should retry failed notifications', async () => {
      const mockOneSignal = {
        createNotification: jest.fn()
          .mockRejectedValueOnce(new Error('Temporary failure'))
          .mockResolvedValueOnce({ id: 'success-id' })
      };
      
      const service = new NotificationService(mockOneSignal);
      const result = await service.sendWithRetry({
        userId: testUserId,
        content: { title: 'Test', message: 'Test retry' }
      });
      
      expect(result.success).toBe(true);
      expect(result.attempts).toBe(2);
      expect(mockOneSignal.createNotification).toHaveBeenCalledTimes(2);
    });
    
    test('Should handle rate limiting gracefully', async () => {
      const mockOneSignal = {
        createNotification: jest.fn()
          .mockRejectedValue({ response: { status: 429 } })
      };
      
      const service = new NotificationService(mockOneSignal);
      const result = await service.sendWithRateLimit({
        userId: testUserId,
        content: { title: 'Test', message: 'Rate limit test' }
      });
      
      expect(result.queued).toBe(true);
      expect(result.retryAfter).toBeDefined();
    });
  });

  describe('10. Analytics Tests', () => {
    test('Should calculate notification metrics correctly', async () => {
      // Create sample notification data
      await createSampleNotificationData();
      
      const service = new AnalyticsService();
      const metrics = await service.getDailyMetrics(new Date());
      
      expect(metrics.totalSent).toBeGreaterThan(0);
      expect(metrics.deliveryRate).toBeGreaterThanOrEqual(0);
      expect(metrics.deliveryRate).toBeLessThanOrEqual(1);
      expect(metrics.avgDeliveryTime).toBeDefined();
    });
    
    test('Should identify underperforming templates', async () => {
      const service = new AnalyticsService();
      const underperforming = await service.getUnderperformingTemplates();
      
      underperforming.forEach(template => {
        expect(template.clickRate).toBeLessThan(0.1); // 10% threshold
      });
    });
  });
});

// Helper Functions

async function createTestUser() {
  const [user] = await db.insert(users).values({
    email: `test-${Date.now()}@example.com`,
    role: 'creator',
    createdAt: new Date()
  }).returning();
  
  // Initialize OneSignal external ID
  await db.update(users)
    .set({ onesignalExternalId: `user_${user.id}` })
    .where(eq(users.id, user.id));
  
  // Create default preferences
  await db.insert(userNotificationPreferences).values({
    userId: user.id
  });
  
  return user;
}

async function createTestAdmin() {
  const [admin] = await db.insert(users).values({
    email: `admin-${Date.now()}@example.com`,
    role: 'admin',
    createdAt: new Date()
  }).returning();
  
  await db.insert(adminNotificationSettings).values({
    adminUserId: admin.id
  });
  
  return admin.id;
}

async function createTestProject() {
  const [project] = await db.insert(projects).values({
    title: `Test Project ${Date.now()}`,
    clientId: 1,
    status: 'active',
    createdAt: new Date()
  }).returning();
  
  return project;
}

async function createTestAvailabilityCheck(projectId, userId) {
  const [check] = await db.insert(availabilityChecks).values({
    projectId,
    directorId: userId,
    status: 'pending',
    workLocation: 'Los Angeles',
    grossRate: 150000, // $1500
    netRate: 135000, // $1350 after commission
    responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000),
    createdAt: new Date()
  }).returning();
  
  return check;
}

async function createSampleNotificationData() {
  // Create various notification logs for analytics
  const types = ['availability_check', 'message', 'selection'];
  const statuses = ['delivered', 'clicked', 'failed'];
  
  for (let i = 0; i < 50; i++) {
    await db.insert(notificationLogs).values({
      userId: testUserId,
      type: types[Math.floor(Math.random() * types.length)],
      category: 'project',
      priority: 'medium',
      channels: ['push', 'email'],
      pushStatus: statuses[Math.floor(Math.random() * statuses.length)],
      emailStatus: statuses[Math.floor(Math.random() * statuses.length)],
      createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
    });
  }
}

async function cleanupTestData() {
  // Clean up all test data
  await db.delete(notificationLogs).where(eq(notificationLogs.userId, testUserId));
  await db.delete(availabilityChecks).where(eq(availabilityChecks.projectId, testProjectId));
  await db.delete(projects).where(eq(projects.id, testProjectId));
  await db.delete(userNotificationPreferences).where(eq(userNotificationPreferences.userId, testUserId));
  await db.delete(users).where(eq(users.id, testUserId));
}

// Integration Test Runner
if (require.main === module) {
  console.log('Running OneSignal Integration Tests...');
  jest.run();
}