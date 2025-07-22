-- OneSignal Integration Database Schema Additions
-- Run this script to add all necessary tables and fields for OneSignal integration
-- Version: 1.0
-- Date: January 2025

-- =====================================================
-- STEP 1: Add OneSignal fields to existing tables
-- =====================================================

-- 1.1 Enhance users table with OneSignal fields
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS onesignal_player_ids TEXT[],
ADD COLUMN IF NOT EXISTS onesignal_external_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS push_opt_in_status BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS push_opt_in_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP;

-- Generate OneSignal external IDs for existing users
UPDATE users 
SET onesignal_external_id = 'user_' || id::text 
WHERE onesignal_external_id IS NULL;

-- 1.2 Enhance availability_checks table with OneSignal tracking
ALTER TABLE availability_checks
ADD COLUMN IF NOT EXISTS onesignal_notification_id TEXT,
ADD COLUMN IF NOT EXISTS onesignal_email_id TEXT,
ADD COLUMN IF NOT EXISTS notification_channels TEXT[],
ADD COLUMN IF NOT EXISTS push_sent_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS push_opened_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS push_clicked_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS email_tracking_pixel_id TEXT,
ADD COLUMN IF NOT EXISTS notification_template_version TEXT;

-- Add indexes for OneSignal fields
CREATE INDEX IF NOT EXISTS idx_availability_onesignal ON availability_checks(onesignal_notification_id) 
WHERE onesignal_notification_id IS NOT NULL;

-- =====================================================
-- STEP 2: Create notification logging tables
-- =====================================================

-- 2.1 Main notification log table
CREATE TABLE IF NOT EXISTS notification_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  
  -- Notification identification
  onesignal_notification_id TEXT,
  internal_reference_id TEXT,
  reference_type TEXT NOT NULL, -- 'availability_check', 'message', 'project_update', etc.
  
  -- Notification details
  type TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('project', 'message', 'system', 'marketing')),
  priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  
  -- Channel tracking
  channels TEXT[] NOT NULL,
  
  -- Delivery status per channel
  push_status TEXT CHECK (push_status IN ('queued', 'sent', 'delivered', 'clicked', 'failed', 'bounced')),
  email_status TEXT CHECK (email_status IN ('queued', 'sent', 'delivered', 'clicked', 'failed', 'bounced')),
  sms_status TEXT CHECK (sms_status IN ('queued', 'sent', 'delivered', 'failed')),
  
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
  email_subject TEXT,
  data JSONB DEFAULT '{}'::jsonb,
  
  -- Results
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for notification logs
CREATE INDEX idx_notification_logs_user_date ON notification_logs(user_id, created_at DESC);
CREATE INDEX idx_notification_logs_reference ON notification_logs(internal_reference_id, reference_type);
CREATE INDEX idx_notification_logs_status ON notification_logs(push_status, email_status) 
WHERE push_status != 'delivered' OR email_status != 'delivered';
CREATE INDEX idx_notification_logs_type ON notification_logs(type, created_at DESC);

-- 2.2 User notification preferences table
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
  
  -- Global settings
  all_notifications_enabled BOOLEAN DEFAULT TRUE,
  
  -- Channel preferences
  push_enabled BOOLEAN DEFAULT TRUE,
  email_enabled BOOLEAN DEFAULT TRUE,
  sms_enabled BOOLEAN DEFAULT FALSE,
  in_app_enabled BOOLEAN DEFAULT TRUE,
  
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
  override_quiet_hours_for_urgent BOOLEAN DEFAULT TRUE,
  
  -- Frequency limits
  max_notifications_per_day INTEGER DEFAULT 20, -- EXAMPLE: Configure based on user experience requirements
  max_notifications_per_hour INTEGER DEFAULT 5, -- EXAMPLE: Configure based on notification volume
  batch_similar_notifications BOOLEAN DEFAULT TRUE,
  batch_window_minutes INTEGER DEFAULT 15, -- EXAMPLE: Configure batching window in minutes
  
  -- OneSignal specific
  onesignal_tags JSONB DEFAULT '{}'::jsonb,
  language_preference TEXT DEFAULT 'en',
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2.3 Admin notification settings
CREATE TABLE IF NOT EXISTS admin_notification_settings (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
  
  -- Real-time alerts
  talent_response_alerts BOOLEAN DEFAULT TRUE,
  project_milestone_alerts BOOLEAN DEFAULT TRUE,
  system_alerts BOOLEAN DEFAULT TRUE,
  urgent_alerts_override_quiet_hours BOOLEAN DEFAULT TRUE,
  
  -- Alert thresholds
  alert_on_response_rate_below DECIMAL(3,2) DEFAULT 0.30,
  alert_on_no_responses_hours INTEGER DEFAULT 24,
  alert_on_all_declined BOOLEAN DEFAULT TRUE,
  
  -- Summaries
  daily_summary_enabled BOOLEAN DEFAULT TRUE,
  daily_summary_time TIME DEFAULT '09:00',
  weekly_report_enabled BOOLEAN DEFAULT TRUE,
  weekly_report_day INTEGER DEFAULT 1, -- Monday = 1, Sunday = 7
  monthly_analytics_enabled BOOLEAN DEFAULT FALSE,
  monthly_analytics_day INTEGER DEFAULT 1, -- 1st of month
  
  -- Project-specific overrides
  project_specific_settings JSONB DEFAULT '{}'::jsonb,
  
  -- Channels for admin notifications
  admin_push_enabled BOOLEAN DEFAULT TRUE,
  admin_email_enabled BOOLEAN DEFAULT TRUE,
  admin_sms_enabled BOOLEAN DEFAULT FALSE,
  admin_slack_enabled BOOLEAN DEFAULT FALSE,
  admin_slack_webhook_url TEXT,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2.4 Notification templates table
CREATE TABLE IF NOT EXISTS notification_templates (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL,
  
  -- Template content with variables
  push_title TEXT,
  push_message TEXT,
  email_subject TEXT,
  email_html_body TEXT,
  email_text_body TEXT,
  sms_message TEXT,
  
  -- OneSignal specific fields
  push_icon_url TEXT,
  push_image_url TEXT,
  push_action_buttons JSONB, -- [{id, text, icon, url}]
  push_sound TEXT,
  
  -- Delivery settings
  ttl INTEGER DEFAULT 259200, -- 3 days in seconds
  priority INTEGER DEFAULT 5, -- 1-10
  
  -- Metadata
  variables JSONB DEFAULT '[]'::jsonb, -- Available template variables
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- 2.5 Notification queue for scheduled/batch sending
CREATE TABLE IF NOT EXISTS notification_queue (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  
  -- Notification details
  template_id INTEGER REFERENCES notification_templates(id),
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  
  -- Content (after template processing)
  processed_content JSONB NOT NULL,
  
  -- Scheduling
  scheduled_for TIMESTAMP NOT NULL DEFAULT NOW(),
  batch_id TEXT, -- For grouping similar notifications
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed', 'cancelled')),
  attempts INTEGER DEFAULT 0,
  last_attempt_at TIMESTAMP,
  
  -- Results
  notification_log_id INTEGER REFERENCES notification_logs(id),
  error_message TEXT,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

CREATE INDEX idx_notification_queue_scheduled ON notification_queue(scheduled_for, status) 
WHERE status = 'pending';
CREATE INDEX idx_notification_queue_batch ON notification_queue(batch_id) 
WHERE batch_id IS NOT NULL;

-- 2.6 A/B testing table for notification optimization
CREATE TABLE IF NOT EXISTS notification_ab_tests (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  template_id INTEGER REFERENCES notification_templates(id),
  
  -- Test configuration
  variants JSONB NOT NULL, -- [{name, weight, content_overrides}]
  audience_filters JSONB, -- User segment criteria
  
  -- Test parameters
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP,
  sample_size INTEGER,
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'archived')),
  
  -- Results
  results JSONB DEFAULT '{}'::jsonb,
  winner_variant TEXT,
  confidence_level DECIMAL(3,2),
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- 2.7 Webhook events table for OneSignal callbacks
CREATE TABLE IF NOT EXISTS onesignal_webhook_events (
  id SERIAL PRIMARY KEY,
  event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL, -- 'notification.sent', 'notification.clicked', etc.
  
  -- OneSignal data
  notification_id TEXT,
  user_id INTEGER REFERENCES users(id),
  device_type TEXT,
  
  -- Event data
  event_data JSONB NOT NULL,
  
  -- Processing
  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMP,
  error_message TEXT,
  
  -- Timestamps
  received_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_webhook_events_notification ON onesignal_webhook_events(notification_id);
CREATE INDEX idx_webhook_events_processed ON onesignal_webhook_events(processed, received_at) 
WHERE processed = FALSE;

-- =====================================================
-- STEP 3: Create linking tables for specific features
-- =====================================================

-- 3.1 Link availability checks to notifications
CREATE TABLE IF NOT EXISTS availability_check_notifications (
  id SERIAL PRIMARY KEY,
  availability_check_id INTEGER NOT NULL REFERENCES availability_checks(id),
  notification_log_id INTEGER NOT NULL REFERENCES notification_logs(id),
  notification_type TEXT NOT NULL, -- 'initial', 'reminder_1', 'reminder_2', 'final'
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_avail_check_notifications ON availability_check_notifications(availability_check_id);

-- 3.2 Project notification settings
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS notifications_enabled BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS admin_notification_user_ids INTEGER[],
ADD COLUMN IF NOT EXISTS client_notification_enabled BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS notification_settings JSONB DEFAULT '{}'::jsonb;

-- =====================================================
-- STEP 4: Insert default notification templates
-- =====================================================

-- Availability check template
INSERT INTO notification_templates (name, version, category, type, push_title, push_message, email_subject, email_html_body, variables)
VALUES (
  'availability_check_initial',
  '1.0',
  'project',
  'availability_check',
  'New Project Match! 🎬',
  '{{client_name}} wants you for "{{project_title}}". Respond by {{deadline}}.',
  'Project Opportunity: {{project_title}}',
  '<html><body><h1>You''ve been matched with {{project_title}}</h1><p>Details: {{project_details}}</p><a href="{{response_url}}">Respond Now</a></body></html>',
  '["client_name", "project_title", "deadline", "project_details", "response_url"]'::jsonb
);

-- Message notification template
INSERT INTO notification_templates (name, version, category, type, push_title, push_message, email_subject, email_html_body, variables)
VALUES (
  'new_message',
  '1.0',
  'message',
  'new_message',
  'New message from {{sender_name}}',
  '{{message_preview}}',
  'New message from {{sender_name}}',
  '<html><body><p>{{sender_name}} sent you a message:</p><blockquote>{{message_content}}</blockquote><a href="{{message_url}}">View Conversation</a></body></html>',
  '["sender_name", "message_preview", "message_content", "message_url"]'::jsonb
);

-- Selection notification template
INSERT INTO notification_templates (name, version, category, type, push_title, push_message, email_subject, email_html_body, priority, variables)
VALUES (
  'talent_selected',
  '1.0',
  'project',
  'selection',
  '🎉 You''re Selected!',
  'Congratulations! You''ve been chosen for {{project_title}}',
  '🎉 Congratulations! You''ve been selected for {{project_title}}',
  '<html><body><h1>Congratulations {{talent_name}}!</h1><p>You have been selected for {{project_title}}.</p><h3>Next Steps:</h3><ol><li>Contract will be sent within 24 hours</li><li>Kickoff call: {{kickoff_date}}</li></ol></body></html>',
  10,
  '["talent_name", "project_title", "kickoff_date"]'::jsonb
);

-- =====================================================
-- STEP 5: Create functions and triggers
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$ language 'plpgsql';

-- Add triggers for updated_at columns
CREATE TRIGGER update_notification_logs_updated_at BEFORE UPDATE ON notification_logs
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_notification_preferences_updated_at BEFORE UPDATE ON user_notification_preferences
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_notification_settings_updated_at BEFORE UPDATE ON admin_notification_settings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up old notifications
CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $
BEGIN
    -- Archive notifications older than 90 days
    INSERT INTO notification_logs_archive
    SELECT * FROM notification_logs
    WHERE created_at < NOW() - INTERVAL '90 days';
    
    -- Delete archived notifications
    DELETE FROM notification_logs
    WHERE created_at < NOW() - INTERVAL '90 days';
    
    -- Clean up old webhook events
    DELETE FROM onesignal_webhook_events
    WHERE received_at < NOW() - INTERVAL '30 days'
    AND processed = TRUE;
END;
$ language 'plpgsql';

-- =====================================================
-- STEP 6: Create views for analytics
-- =====================================================

-- Daily notification metrics view
CREATE OR REPLACE VIEW daily_notification_metrics AS
SELECT 
    DATE(created_at) as date,
    COUNT(*) as total_sent,
    COUNT(CASE WHEN push_status = 'delivered' THEN 1 END) as push_delivered,
    COUNT(CASE WHEN email_status = 'delivered' THEN 1 END) as email_delivered,
    COUNT(CASE WHEN push_clicked_at IS NOT NULL THEN 1 END) as push_clicked,
    COUNT(CASE WHEN email_clicked_at IS NOT NULL THEN 1 END) as email_clicked,
    COUNT(DISTINCT user_id) as unique_users,
    AVG(CASE 
        WHEN push_delivered_at IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (push_delivered_at - created_at))
        ELSE NULL 
    END) as avg_push_delivery_seconds
FROM notification_logs
GROUP BY DATE(created_at);

-- User engagement by notification type view
CREATE OR REPLACE VIEW notification_engagement_by_type AS
SELECT 
    type,
    category,
    COUNT(*) as total_sent,
    COUNT(CASE WHEN push_clicked_at IS NOT NULL OR email_clicked_at IS NOT NULL THEN 1 END) as engaged,
    ROUND(
        COUNT(CASE WHEN push_clicked_at IS NOT NULL OR email_clicked_at IS NOT NULL THEN 1 END)::numeric / 
        NULLIF(COUNT(*), 0) * 100, 
        2
    ) as engagement_rate
FROM notification_logs
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY type, category;

-- =====================================================
-- STEP 7: Migrate existing data
-- =====================================================

-- Migrate existing user preferences
INSERT INTO user_notification_preferences (user_id, email_enabled, push_enabled, created_at)
SELECT 
    id,
    COALESCE(email_notifications_enabled, TRUE),
    FALSE, -- Default push to false until they opt in
    created_at
FROM users
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- STEP 8: Grant permissions (adjust based on your roles)
-- =====================================================

-- Grant permissions to application role
-- EXAMPLE: Replace 'your_app_role' with your actual application database role name
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO your_app_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_role;

-- Read-only access for analytics
-- EXAMPLE: Replace 'your_analytics_role' with your actual analytics database role name
GRANT SELECT ON daily_notification_metrics TO your_analytics_role;
GRANT SELECT ON notification_engagement_by_type TO your_analytics_role;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Verify all tables created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'notification_logs',
    'user_notification_preferences',
    'admin_notification_settings',
    'notification_templates',
    'notification_queue',
    'notification_ab_tests',
    'onesignal_webhook_events',
    'availability_check_notifications'
);

-- Verify OneSignal fields added to existing tables
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name LIKE 'onesignal%';

-- Check notification templates
SELECT name, version, category, type 
FROM notification_templates;

-- End of migration script
-- Run verification queries to ensure everything is set up correctly