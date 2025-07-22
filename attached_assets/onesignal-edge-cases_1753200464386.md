# Edge Cases & Error Handling for OneSignal Implementation

## Comprehensive Edge Case Handling

### 1. Delivery Failures

#### 1.1 Email Bounce Handling
```javascript
// Webhook handler for email events
async function handleOneSignalEmailWebhook(event) {
  switch (event.event_type) {
    case 'email.bounced':
      await handleEmailBounce(event);
      break;
    case 'email.spam_reported':
      await handleSpamReport(event);
      break;
    case 'email.unsubscribed':
      await handleUnsubscribe(event);
      break;
  }
}

async function handleEmailBounce(event) {
  const { email, bounce_type, external_user_id } = event;
  
  // Log bounce
  await db.insert(emailBounces).values({
    email,
    bounceType: bounce_type,
    userId: external_user_id,
    timestamp: new Date()
  });
  
  // Handle based on bounce type
  switch (bounce_type) {
    case 'hard_bounce':
      // Permanent failure - mark email as invalid
      await markEmailInvalid(external_user_id);
      // Try alternative channels
      await sendViaPushOnly(external_user_id, event.notification_id);
      break;
      
    case 'soft_bounce':
      // Temporary failure - retry later
      await scheduleRetry(event.notification_id, { delay: '2h' });
      break;
      
    case 'blocked':
      // Email blocked by provider
      await notifyAdminOfBlockedEmail(email, event.reason);
      break;
  }
}
```

#### 1.2 Push Notification Failures
```javascript
class PushFailureHandler {
  async handlePushFailure(notificationId, userId, error) {
    const errorType = this.categorizeError(error);
    
    switch (errorType) {
      case 'unsubscribed':
        // User has unsubscribed from push
        await this.fallbackToEmail(notificationId, userId);
        break;
        
      case 'invalid_player_id':
        // Player ID is invalid or expired
        await this.requestPlayerIdRefresh(userId);
        await this.fallbackToEmail(notificationId, userId);
        break;
        
      case 'rate_limited':
        // Too many notifications sent
        await this.queueForLater(notificationId, { delay: '30m' });
        break;
        
      case 'device_turned_off':
        // Device is offline
        await this.setTTLAndRetry(notificationId, { ttl: '72h' });
        break;
    }
  }
  
  async fallbackToEmail(notificationId, userId) {
    const notification = await this.getNotificationData(notificationId);
    
    // Convert push to email
    const emailNotification = {
      include_external_user_ids: [userId],
      email_subject: notification.headings.en,
      email_body: this.convertPushToEmail(notification),
      email_from_name: "Distinkt",
      email_from_address: "notifications@distinkt.co"
    };
    
    await oneSignal.createNotification(emailNotification);
  }
}
```

### 2. User State Edge Cases

#### 2.1 Multiple Responses
```javascript
async function handleAvailabilityResponse(checkId, response) {
  // Prevent duplicate responses
  const existingResponse = await db.query.availabilityChecks.findFirst({
    where: and(
      eq(availabilityChecks.id, checkId),
      not(eq(availabilityChecks.status, 'pending'))
    )
  });
  
  if (existingResponse) {
    // User has already responded
    return {
      error: 'ALREADY_RESPONDED',
      message: 'You have already responded to this availability check',
      previousResponse: existingResponse.status,
      previousResponseTime: existingResponse.responseReceivedAt
    };
  }
  
  // Process new response
  await processResponse(checkId, response);
}
```

#### 2.2 Expired Response Links
```javascript
async function validateResponseToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const check = await getAvailabilityCheck(payload.checkId);
    
    // Check if deadline has passed
    if (new Date() > check.responseDeadline) {
      // Log late attempt
      await logLateResponseAttempt(check.id);
      
      // Check if we should still accept
      if (check.project.acceptLateResponses) {
        // Notify admin of late response
        await notifyAdminLateResponse(check);
        return { valid: true, late: true };
      }
      
      return {
        error: 'DEADLINE_PASSED',
        message: 'The response deadline has passed',
        deadline: check.responseDeadline,
        projectTitle: check.project.title
      };
    }
    
    return { valid: true, late: false };
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return {
        error: 'TOKEN_EXPIRED',
        message: 'This link has expired. Please contact support.'
      };
    }
    throw error;
  }
}
```

#### 2.3 User Preference Conflicts
```javascript
class NotificationPreferenceHandler {
  async sendNotification(userId, notification, type) {
    const preferences = await this.getUserPreferences(userId);
    const quietHours = await this.getQuietHours(userId);
    
    // Check if user has disabled this notification type
    if (!preferences[type]?.enabled) {
      await this.logSkippedNotification(userId, type, 'user_disabled');
      return { sent: false, reason: 'user_preference' };
    }
    
    // Check quiet hours
    if (this.isInQuietHours(quietHours) && !notification.urgent) {
      // Schedule for end of quiet hours
      const sendTime = this.getEndOfQuietHours(quietHours);
      await this.scheduleNotification(notification, sendTime);
      return { sent: false, reason: 'quiet_hours', scheduledFor: sendTime };
    }
    
    // Check channel preferences
    const channels = this.getEnabledChannels(preferences[type]);
    
    if (channels.length === 0) {
      // No channels enabled - log and notify admin
      await this.logNoChannelsEnabled(userId, type);
      return { sent: false, reason: 'no_channels_enabled' };
    }
    
    // Send via enabled channels
    return await this.sendViaChannels(notification, channels);
  }
}
```

### 3. Technical Edge Cases

#### 3.1 OneSignal API Failures
```javascript
class OneSignalAPIHandler {
  async sendWithRetry(notification, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.send(notification);
        
        // Log success after retry
        if (attempt > 1) {
          await this.logRetrySuccess(notification, attempt);
        }
        
        return response;
      } catch (error) {
        lastError = error;
        
        // Check if retryable
        if (!this.isRetryableError(error)) {
          throw error;
        }
        
        // Calculate backoff
        const delay = this.calculateBackoff(attempt);
        await this.delay(delay);
        
        // Log retry attempt
        await this.logRetryAttempt(notification, attempt, error);
      }
    }
    
    // All retries failed
    await this.handleFailedNotification(notification, lastError);
    throw new Error(`Failed after ${maxRetries} attempts: ${lastError.message}`);
  }
  
  isRetryableError(error) {
    const retryableCodes = [429, 500, 502, 503, 504];
    return retryableCodes.includes(error.response?.status);
  }
  
  calculateBackoff(attempt) {
    // Exponential backoff with jitter
    const baseDelay = 1000; // 1 second
    const maxDelay = 30000; // 30 seconds
    const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
    const jitter = Math.random() * 1000; // 0-1 second jitter
    return delay + jitter;
  }
}
```

#### 3.2 Database Transaction Failures
```javascript
async function sendAvailabilityCheckWithTransaction(projectId, talentList) {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();
    
    // Create availability checks
    const checks = await createChecksInTransaction(connection, projectId, talentList);
    
    // Send notifications
    const notifications = [];
    for (const check of checks) {
      try {
        const notification = await oneSignal.sendNotification(check);
        notifications.push({ checkId: check.id, notificationId: notification.id });
      } catch (error) {
        // Rollback on notification failure
        await connection.rollback();
        throw new Error(`Failed to send notification for check ${check.id}: ${error.message}`);
      }
    }
    
    // Update checks with notification IDs
    await updateChecksWithNotificationIds(connection, notifications);
    
    // Commit transaction
    await connection.commit();
    
    return { success: true, checks, notifications };
    
  } catch (error) {
    await connection.rollback();
    
    // Clean up any sent notifications
    await cleanupSentNotifications(notifications);
    
    throw error;
  } finally {
    connection.release();
  }
}
```

### 4. Rate Limiting & Throttling

#### 4.1 Bulk Send Management
```javascript
class BulkNotificationManager {
  constructor() {
    this.queue = new Queue('notifications', {
      redis: redisConfig
    });
    
    this.queue.process('bulk-send', this.processBulkSend.bind(this));
  }
  
  async queueBulkNotifications(notifications) {
    // Split into batches to respect OneSignal limits
    const ONESIGNAL_BATCH_LIMIT = 1000; // EXAMPLE: Configure based on OneSignal plan limits
    const batches = this.createBatches(notifications, ONESIGNAL_BATCH_LIMIT);
    
    for (const [index, batch] of batches.entries()) {
      await this.queue.add('bulk-send', {
        batch,
        batchIndex: index,
        totalBatches: batches.length
      }, {
        delay: index * 5000, // 5 second delay between batches
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      });
    }
    
    return { totalNotifications: notifications.length, batches: batches.length };
  }
  
  async processBulkSend(job) {
    const { batch, batchIndex, totalBatches } = job.data;
    
    try {
      // Check rate limits before sending
      await this.checkRateLimits();
      
      // Send batch
      const results = await oneSignal.createNotifications(batch);
      
      // Update progress
      job.progress(((batchIndex + 1) / totalBatches) * 100);
      
      // Log results
      await this.logBatchResults(results, batchIndex);
      
      return results;
      
    } catch (error) {
      if (error.response?.status === 429) {
        // Rate limited - reschedule with longer delay
        throw new Error('RATE_LIMITED');
      }
      throw error;
    }
  }
}
```

### 5. Special Scenarios

#### 5.1 Talent Declined Then Changed Mind
```javascript
async function handleDeclineReversal(checkId, newResponse) {
  const check = await getAvailabilityCheck(checkId);
  
  // Verify talent previously declined
  if (check.status !== 'declined') {
    return { error: 'NOT_PREVIOUSLY_DECLINED' };
  }
  
  // Check if reversal window is still open
  const reversalWindow = 24 * 60 * 60 * 1000; // 24 hours
  const timeSinceResponse = Date.now() - check.responseReceivedAt.getTime();
  
  if (timeSinceResponse > reversalWindow) {
    return {
      error: 'REVERSAL_WINDOW_CLOSED',
      message: 'The window to change your response has closed'
    };
  }
  
  // Check if project is still accepting
  if (check.project.shortlistFinalized) {
    // Notify admin of late interest
    await notifyAdminLateInterest(check, newResponse);
    
    return {
      error: 'SHORTLIST_FINALIZED',
      message: 'The shortlist has been finalized, but we\'ve notified the team of your interest'
    };
  }
  
  // Process reversal
  await updateAvailabilityCheck(checkId, {
    status: 'available',
    reversalAt: new Date(),
    reversalReason: newResponse.reason
  });
  
  // Notify relevant parties
  await notifyOfResponseReversal(check);
  
  return { success: true, message: 'Your response has been updated' };
}
```

#### 5.2 Project Cancelled Mid-Flow
```javascript
async function handleProjectCancellation(projectId, reason) {
  // Get all pending checks
  const pendingChecks = await db.query.availabilityChecks.findMany({
    where: and(
      eq(availabilityChecks.projectId, projectId),
      eq(availabilityChecks.status, 'pending')
    )
  });
  
  // Notify all talent
  const notifications = pendingChecks.map(check => ({
    include_external_user_ids: [check.talentUserId.toString()],
    headings: {"en": "Project Update"},
    contents: {"en": `The project "${check.project.title}" has been cancelled.`},
    email_subject: `Project Cancelled: ${check.project.title}`,
    email_body: `
      <p>We regret to inform you that the project "${check.project.title}" has been cancelled.</p>
      <p>Reason: ${reason}</p>
      <p>We apologize for any inconvenience and will keep you in mind for future opportunities.</p>
    `,
    data: {
      type: 'project_cancelled',
      projectId: projectId,
      checkId: check.id
    }
  }));
  
  // Send cancellation notifications
  await oneSignal.createNotifications(notifications);
  
  // Update all checks
  await db.update(availabilityChecks)
    .set({ 
      status: 'cancelled',
      cancelledAt: new Date(),
      cancellationReason: reason
    })
    .where(eq(availabilityChecks.projectId, projectId));
  
  // Log cancellation
  await logProjectCancellation(projectId, reason, pendingChecks.length);
}
```

#### 5.3 Duplicate Talent in Multiple Roles
```javascript
async function handleMultiRoleTalent(projectId, talentId, roles) {
  // Check if talent already has pending checks for this project
  const existingChecks = await db.query.availabilityChecks.findMany({
    where: and(
      eq(availabilityChecks.projectId, projectId),
      eq(availabilityChecks.talentId, talentId)
    )
  });
  
  if (existingChecks.length > 0) {
    // Talent already invited for other roles
    const existingRoles = existingChecks.map(c => c.role);
    const newRoles = roles.filter(r => !existingRoles.includes(r));
    
    if (newRoles.length === 0) {
      return {
        error: 'ALREADY_INVITED',
        message: `Talent already invited for roles: ${existingRoles.join(', ')}`
      };
    }
    
    // Create consolidated notification for new roles
    const notification = {
      include_external_user_ids: [talentId.toString()],
      headings: {"en": "Additional Role Opportunity"},
      contents: {"en": `You're also being considered for: ${newRoles.join(', ')}`},
      data: {
        type: 'multi_role_update',
        projectId,
        newRoles,
        existingRoles
      }
    };
    
    await oneSignal.createNotification(notification);
    
    // Create checks for new roles only
    return await createAvailabilityChecks(projectId, [{ id: talentId, roles: newRoles }]);
  }
  
  // No existing checks - proceed normally
  return await createAvailabilityChecks(projectId, [{ id: talentId, roles }]);
}
```

### 6. Monitoring & Alerting

#### 6.1 Delivery Health Monitoring
```javascript
class NotificationHealthMonitor {
  async checkDeliveryHealth() {
    const metrics = await this.getDeliveryMetrics();
    
    // Check delivery rate
    if (metrics.deliveryRate < 0.8) {
      await this.alert('LOW_DELIVERY_RATE', {
        rate: metrics.deliveryRate,
        affected: metrics.failedCount
      });
    }
    
    // Check bounce rate
    if (metrics.bounceRate > 0.05) {
      await this.alert('HIGH_BOUNCE_RATE', {
        rate: metrics.bounceRate,
        bounces: metrics.bounceCount
      });
    }
    
    // Check response time
    if (metrics.avgResponseTime > 5000) {
      await this.alert('SLOW_DELIVERY', {
        avgTime: metrics.avgResponseTime
      });
    }
  }
  
  async getDeliveryMetrics() {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const stats = await db.query.notificationLogs.findMany({
      where: gte(notificationLogs.createdAt, last24h)
    });
    
    return {
      totalSent: stats.length,
      delivered: stats.filter(s => s.status === 'delivered').length,
      failed: stats.filter(s => s.status === 'failed').length,
      bounced: stats.filter(s => s.status === 'bounced').length,
      deliveryRate: delivered / totalSent,
      bounceRate: bounced / totalSent,
      avgResponseTime: this.calculateAvgResponseTime(stats)
    };
  }
}
```

## Error Recovery Strategies

### Graceful Degradation
1. **Primary Channel Failure**: Automatically fallback to secondary channels
2. **Complete OneSignal Outage**: Queue notifications locally and process when service recovers
3. **Partial Delivery**: Track successful deliveries and retry only failed ones

### Data Consistency
1. **Transaction Management**: Ensure notifications and database updates are atomic
2. **Idempotency**: Prevent duplicate notifications on retries
3. **Audit Trail**: Complete logging of all notification attempts and outcomes

### User Experience
1. **Clear Error Messages**: User-friendly explanations for common issues
2. **Alternative Actions**: Provide manual ways to complete actions if automation fails
3. **Support Integration**: Easy escalation path for unresolved issues