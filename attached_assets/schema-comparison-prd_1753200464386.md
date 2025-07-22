# Schema Comparison and Database Integration Plan

## Current Schema Analysis vs. Proposed OneSignal Integration

Based on your existing schema, here's how the OneSignal integration aligns with your current database structure:

### 1. Existing Tables That Need Enhancement

#### 1.1 `availability_checks` Table
Your current schema already has many of the fields we need. Here are the **additional fields** required for OneSignal integration:

```sql
-- OneSignal-specific tracking fields to add
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS onesignal_notification_id TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS onesignal_email_id TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS notification_channels TEXT[]; -- ['email', 'push', 'sms']
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS push_sent_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS push_opened_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS push_clicked_at TIMESTAMP;
```

#### 1.2 `messages` Table
Your messages table already has OneSignal fields! This is great:
- `notificationSent: boolean`
- `notificationSentAt: timestamp`
- `notificationId: text`

No changes needed here.

#### 1.3 `users` Table (needs OneSignal fields)
```sql
-- Add OneSignal user identification
ALTER TABLE users ADD COLUMN IF NOT EXISTS onesignal_player_ids TEXT[];
ALTER TABLE users ADD COLUMN IF NOT EXISTS onesignal_external_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS push_opt_in_status BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS push_opt_in_date TIMESTAMP;
```

### 2. New Tables Required for OneSignal

#### 2.1 Notification Logs (Enhanced from your schema)
```sql
CREATE TABLE IF NOT EXISTS notification_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  
  -- Notification identification
  onesignal_notification_id TEXT,
  internal_reference_id TEXT, -- e.g., availability_check_id
  reference_type TEXT, -- 'availability_check', 'message', 'project_update'
  
  -- Notification details
  type TEXT NOT NULL, -- 'availability_check', 'reminder', 'selection', etc.
  category TEXT NOT NULL, -- 'project', 'message', 'system'
  priority TEXT NOT NULL, -- 'high', 'medium', 'low'
  
  -- Channel tracking
  channels TEXT[] NOT NULL, -- ['push', 'email', 'sms']
  
  -- Delivery status per channel
  push_status TEXT, -- 'sent', 'delivered', 'clicked', 'failed'
  email_status TEXT,
  sms_status TEXT,
  
  -- Timestamps per channel
  push_sent_at TIMESTAMP,
  push_delivered_at TIMESTAMP,
  push_clicked_at TIMESTAMP,
  email_sent_at TIMESTAMP,
  email_delivered_at TIMESTAMP,
  email_clicked_at TIMESTAMP,
  sms_sent_at TIMESTAMP,
  sms_delivered_at TIMESTAMP,
  
  -- Content
  title TEXT,
  message TEXT,
  data JSONB, -- Additional metadata
  
  -- Results
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_notification_logs_user ON notification_logs(user_id);
CREATE INDEX idx_notification_logs_reference ON notification_logs(internal_reference_id, reference_type);
CREATE INDEX idx_notification_logs_status ON notification_logs(push_status, email_status);
```

#### 2.2 User Notification Preferences (Enhancing your existing preferences)
```sql
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
  
  -- Global settings
  all_notifications_enabled BOOLEAN DEFAULT TRUE,
  
  -- Channel preferences
  push_enabled BOOLEAN DEFAULT TRUE,
  email_enabled BOOLEAN DEFAULT TRUE,
  sms_enabled BOOLEAN DEFAULT FALSE,
  
  -- Category preferences (JSON for flexibility)
  category_preferences JSONB DEFAULT '{
    "availability_checks": {"push": true, "email": true, "sms": false},
    "project_updates": {"push": true, "email": true, "sms": false},
    "messages": {"push": true, "email": true, "sms": true},
    "reminders": {"push": true, "email": false, "sms": false},
    "selections": {"push": true, "email": true, "sms": true},
    "marketing": {"push": false, "email": true, "sms": false}
  }'::jsonb,
  
  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT FALSE,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  timezone TEXT DEFAULT 'America/Los_Angeles',
  
  -- Frequency limits
  max_notifications_per_day INTEGER DEFAULT 20,
  batch_similar_notifications BOOLEAN DEFAULT TRUE,
  
  -- OneSignal specific
  onesignal_tags JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### 2.3 Admin Notification Settings
```sql
CREATE TABLE IF NOT EXISTS admin_notification_settings (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
  
  -- Real-time alerts
  talent_response_alerts BOOLEAN DEFAULT TRUE,
  project_milestone_alerts BOOLEAN DEFAULT TRUE,
  system_alerts BOOLEAN DEFAULT TRUE,
  
  -- Summaries
  daily_summary_enabled BOOLEAN DEFAULT TRUE,
  daily_summary_time TIME DEFAULT '09:00',
  weekly_report_enabled BOOLEAN DEFAULT TRUE,
  weekly_report_day INTEGER DEFAULT 1, -- Monday
  
  -- Thresholds
  low_response_rate_threshold DECIMAL(3,2) DEFAULT 0.30,
  stalled_project_hours INTEGER DEFAULT 72,
  
  -- Channels for admin notifications
  admin_push_enabled BOOLEAN DEFAULT TRUE,
  admin_email_enabled BOOLEAN DEFAULT TRUE,
  admin_sms_enabled BOOLEAN DEFAULT FALSE,
  admin_slack_enabled BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Integration with Existing Schema

#### 3.1 Availability Check Flow Integration
Your existing availability check flow can be enhanced with OneSignal:

```typescript
// Enhanced schema.ts additions
export const availabilityChecks = pgTable("availability_checks", {
  // ... existing fields ...
  
  // OneSignal tracking
  onesignalNotificationId: text("onesignal_notification_id"),
  onesignalEmailId: text("onesignal_email_id"),
  notificationChannels: text("notification_channels").array(),
  pushSentAt: timestamp("push_sent_at"),
  pushOpenedAt: timestamp("push_opened_at"),
  pushClickedAt: timestamp("push_clicked_at"),
});

// Link to notification logs
export const availabilityCheckNotifications = pgTable("availability_check_notifications", {
  id: serial("id").primaryKey(),
  availabilityCheckId: integer("availability_check_id").references(() => availabilityChecks.id),
  notificationLogId: integer("notification_log_id").references(() => notificationLogs.id),
  notificationType: text("notification_type"), // 'initial', 'reminder_1', 'reminder_2', 'final'
  createdAt: timestamp("created_at").defaultNow(),
});
```

#### 3.2 Project Notification Integration
```typescript
// Add to projects table
export const projects = pgTable("projects", {
  // ... existing fields ...
  
  // Notification settings
  notificationsEnabled: boolean("notifications_enabled").default(true),
  adminNotificationUserIds: integer("admin_notification_user_ids").array(),
  clientNotificationEnabled: boolean("client_notification_enabled").default(true),
});
```

### 4. Migration Strategy

#### Phase 1: Schema Updates (Week 1)
```sql
-- 1. Add OneSignal fields to existing tables
-- 2. Create new notification tables
-- 3. Migrate existing notification preferences
-- 4. Set up indexes and constraints
```

#### Phase 2: Data Migration (Week 1-2)
```sql
-- Migrate existing user preferences to new structure
INSERT INTO user_notification_preferences (user_id, email_enabled, created_at)
SELECT id, email_notifications_enabled, created_at
FROM users
WHERE email_notifications_enabled IS NOT NULL;

-- Generate OneSignal external IDs for existing users
UPDATE users SET onesignal_external_id = 'user_' || id::text;
```

#### Phase 3: Parallel Running (Week 2-3)
- Run both old and new notification systems
- Log all notifications in new tables
- Verify delivery rates
- Monitor performance

#### Phase 4: Cutover (Week 4)
- Switch fully to OneSignal
- Deprecate old notification code
- Archive old notification data

### 5. API Endpoints Mapping

Map your existing endpoints to new OneSignal-powered versions:

| Current Endpoint | New OneSignal Endpoint | Changes |
|-----------------|------------------------|---------|
| `/api/availability-checks/send` | `/api/availability-checks/send-v2` | Adds OneSignal multi-channel |
| `/api/messages/send` | `/api/messages/send-v2` | Includes push notifications |
| `/api/admin/notifications` | `/api/admin/notifications/dashboard` | Real-time updates via OneSignal |
| N/A | `/api/notifications/preferences` | New preference management |
| N/A | `/api/notifications/webhooks/onesignal` | New webhook handler |

### 6. Code Integration Points

#### 6.1 Availability Check Service
```typescript
// Enhanced availability check service
class AvailabilityCheckService {
  async sendAvailabilityCheck(checkId: number) {
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, checkId),
      with: {
        project: true,
        directorProfile: { with: { user: true } }
      }
    });
    
    // Send via OneSignal
    const notification = await oneSignalService.sendAvailabilityCheck(check);
    
    // Update check with notification ID
    await db.update(availabilityChecks)
      .set({
        onesignalNotificationId: notification.id,
        notificationChannels: ['email', 'push'],
        emailSent: true,
        requestSentAt: new Date()
      })
      .where(eq(availabilityChecks.id, checkId));
    
    // Log in notification history
    await this.logNotification(checkId, notification);
  }
}
```

#### 6.2 Message Service Integration
```typescript
// Your existing message service already has notification fields!
class MessageService {
  async sendMessage(message: Message) {
    // Save message (existing)
    const saved = await db.insert(messages).values(message).returning();
    
    // Send OneSignal notification
    const notification = await oneSignalService.sendMessageNotification(saved[0]);
    
    // Update message with notification ID
    await db.update(messages)
      .set({
        notificationSent: true,
        notificationSentAt: new Date(),
        notificationId: notification.id
      })
      .where(eq(messages.id, saved[0].id));
  }
}
```

### 7. Performance Considerations

#### 7.1 Indexes for Notification Queries
```sql
-- Optimize notification lookups
CREATE INDEX idx_notifications_user_date ON notification_logs(user_id, created_at DESC);
CREATE INDEX idx_notifications_status ON notification_logs(push_status, email_status) WHERE push_status != 'delivered' OR email_status != 'delivered';
CREATE INDEX idx_availability_notification ON availability_checks(onesignal_notification_id) WHERE onesignal_notification_id IS NOT NULL;
```

#### 7.2 Cleanup Jobs
```sql
-- Archive old notifications (run weekly)
INSERT INTO notification_logs_archive 
SELECT * FROM notification_logs 
WHERE created_at < NOW() - INTERVAL '90 days';

DELETE FROM notification_logs 
WHERE created_at < NOW() - INTERVAL '90 days';
```

### 8. Monitoring Queries

```sql
-- Daily notification performance
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total_sent,
  COUNT(CASE WHEN push_status = 'delivered' THEN 1 END) as push_delivered,
  COUNT(CASE WHEN email_status = 'delivered' THEN 1 END) as email_delivered,
  COUNT(CASE WHEN push_clicked_at IS NOT NULL THEN 1 END) as push_clicked,
  AVG(EXTRACT(EPOCH FROM (push_delivered_at - created_at))) as avg_push_delivery_seconds
FROM notification_logs
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- User engagement by notification type
SELECT 
  type,
  COUNT(*) as sent,
  COUNT(CASE WHEN push_clicked_at IS NOT NULL OR email_clicked_at IS NOT NULL THEN 1 END) as engaged,
  ROUND(COUNT(CASE WHEN push_clicked_at IS NOT NULL OR email_clicked_at IS NOT NULL THEN 1 END)::numeric / COUNT(*) * 100, 2) as engagement_rate
FROM notification_logs
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY type
ORDER BY engagement_rate DESC;
```

## Summary

Your existing schema is well-structured for OneSignal integration. The main additions needed are:

1. **OneSignal-specific fields** on users and availability_checks tables
2. **New notification tracking tables** for comprehensive logging
3. **Enhanced preference management** for users and admins
4. **Performance indexes** for efficient querying

The integration can be done incrementally without disrupting your current system, and your existing notification fields in the messages table show you're already thinking in the right direction!