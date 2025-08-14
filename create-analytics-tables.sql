-- OneSignal Analytics Database Schema
-- Run this to create the necessary tables for comprehensive OneSignal tracking

-- Notification events table for tracking all OneSignal events
CREATE TABLE IF NOT EXISTS notification_events (
  id SERIAL PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL, -- 'sent', 'delivered', 'clicked', 'dismissed', 'conversion'
  notification_id VARCHAR(100) NOT NULL,
  user_id INTEGER REFERENCES users(id),
  player_id VARCHAR(100),
  external_user_id VARCHAR(100),
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Unique constraint to prevent duplicate events
  CONSTRAINT unique_notification_event UNIQUE (notification_id, event_type, user_id)
);

-- User engagement events table for tracking user interactions
CREATE TABLE IF NOT EXISTS user_engagement_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  action VARCHAR(100) NOT NULL, -- 'notification_click', 'page_view', 'opt_in', etc.
  metadata JSONB DEFAULT '{}',
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  session_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- A/B testing table for notification experiments
CREATE TABLE IF NOT EXISTS ab_tests (
  id SERIAL PRIMARY KEY,
  test_id VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  test_type VARCHAR(50) NOT NULL, -- 'title', 'message', 'image', 'timing'
  variants JSONB NOT NULL, -- Array of variant configurations
  target_segment VARCHAR(100),
  duration INTEGER NOT NULL, -- Duration in days
  success_metric VARCHAR(50) NOT NULL, -- 'clicks', 'conversions', 'engagement'
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'paused', 'completed'
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- OneSignal player tracking for device/subscription management
CREATE TABLE IF NOT EXISTS onesignal_players (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  player_id VARCHAR(100) UNIQUE NOT NULL,
  device_type VARCHAR(50), -- 'web', 'android', 'ios'
  browser VARCHAR(100),
  os VARCHAR(100),
  subscription_active BOOLEAN DEFAULT true,
  last_active TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Notification templates for reusable notification configurations
CREATE TABLE IF NOT EXISTS notification_templates (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100), -- 'availability', 'welcome', 'project_update', etc.
  template_type VARCHAR(50) DEFAULT 'push', -- 'push', 'email', 'in_app'
  title_template TEXT NOT NULL,
  message_template TEXT NOT NULL,
  metadata JSONB DEFAULT '{}', -- Images, buttons, custom data
  is_active BOOLEAN DEFAULT true,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Notification campaigns for scheduled or bulk sending
CREATE TABLE IF NOT EXISTS notification_campaigns (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  template_id INTEGER REFERENCES notification_templates(id),
  target_segments JSONB, -- User segments to target
  scheduling JSONB, -- Schedule configuration
  status VARCHAR(20) DEFAULT 'draft', -- 'draft', 'scheduled', 'sending', 'completed', 'paused'
  total_recipients INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  clicked_count INTEGER DEFAULT 0,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP,
  completed_at TIMESTAMP
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_notification_events_timestamp ON notification_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_notification_events_notification_id ON notification_events(notification_id);
CREATE INDEX IF NOT EXISTS idx_notification_events_user_id ON notification_events(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_events_event_type ON notification_events(event_type);

CREATE INDEX IF NOT EXISTS idx_user_engagement_user_id ON user_engagement_events(user_id);
CREATE INDEX IF NOT EXISTS idx_user_engagement_timestamp ON user_engagement_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_user_engagement_action ON user_engagement_events(action);

CREATE INDEX IF NOT EXISTS idx_onesignal_players_user_id ON onesignal_players(user_id);
CREATE INDEX IF NOT EXISTS idx_onesignal_players_player_id ON onesignal_players(player_id);
CREATE INDEX IF NOT EXISTS idx_onesignal_players_active ON onesignal_players(subscription_active);

-- Add new columns to existing users table for OneSignal analytics
DO $$
BEGIN
  -- Add engagement score column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'users' AND column_name = 'onesignal_engagement_score') THEN
    ALTER TABLE users ADD COLUMN onesignal_engagement_score INTEGER DEFAULT 0;
  END IF;
  
  -- Add analytics metadata column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'users' AND column_name = 'onesignal_analytics_metadata') THEN
    ALTER TABLE users ADD COLUMN onesignal_analytics_metadata JSONB DEFAULT '{}';
  END IF;
END
$$;

-- Create a view for easy analytics reporting
CREATE OR REPLACE VIEW notification_analytics_summary AS
SELECT 
  DATE(ne.timestamp) AS date,
  ne.event_type,
  COUNT(*) AS total_events,
  COUNT(DISTINCT ne.user_id) AS unique_users,
  COUNT(DISTINCT ne.notification_id) AS unique_notifications
FROM notification_events ne
WHERE ne.timestamp >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE(ne.timestamp), ne.event_type
ORDER BY date DESC, ne.event_type;

-- Grant necessary permissions (adjust role as needed)
-- GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO your_app_role;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_role;