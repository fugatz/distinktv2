-- Enhanced availability_checks table with OneSignal integration
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS onesignal_notification_id TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS onesignal_email_id TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS notification_sequence_status TEXT DEFAULT 'pending';
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS notification_opens INTEGER DEFAULT 0;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS notification_clicks INTEGER DEFAULT 0;

-- OneSignal automation sequences table
CREATE TABLE IF NOT EXISTS availability_check_sequences (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  initial_delay_hours INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Sequence steps for automated follow-ups
CREATE TABLE IF NOT EXISTS availability_check_sequence_steps (
  id SERIAL PRIMARY KEY,
  sequence_id INTEGER REFERENCES availability_check_sequences(id) NOT NULL,
  step_order INTEGER NOT NULL,
  delay_hours INTEGER NOT NULL, -- Hours after previous step
  notification_type TEXT NOT NULL, -- 'email', 'push', 'both'
  subject TEXT,
  email_template_id INTEGER REFERENCES availability_email_templates(id),
  push_template TEXT,
  condition_type TEXT, -- 'no_response', 'not_opened', 'not_clicked'
  created_at TIMESTAMP DEFAULT NOW()
);

-- OneSignal notification logs
CREATE TABLE IF NOT EXISTS availability_notification_logs (
  id SERIAL PRIMARY KEY,
  availability_check_id INTEGER REFERENCES availability_checks(id) NOT NULL,
  sequence_step_id INTEGER REFERENCES availability_check_sequence_steps(id),
  onesignal_id TEXT,
  notification_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  opened_at TIMESTAMP,
  clicked_at TIMESTAMP,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Default automation sequence
INSERT INTO availability_check_sequences (name, description) VALUES 
('default_availability_sequence', 'Standard 3-step follow-up sequence for availability checks');

-- Default sequence steps
INSERT INTO availability_check_sequence_steps (sequence_id, step_order, delay_hours, notification_type, subject, condition_type) VALUES
(1, 1, 0, 'email', 'New Project Opportunity - {{projectTitle}}', NULL), -- Initial email
(1, 2, 24, 'both', 'Reminder: Response needed for {{projectTitle}}', 'no_response'), -- 24hr follow-up
(1, 3, 48, 'email', 'Final Notice: {{projectTitle}} opportunity closing soon', 'no_response'); -- 48hr final

-- Indexes for performance
CREATE INDEX idx_availability_onesignal ON availability_checks(onesignal_notification_id, onesignal_email_id);
CREATE INDEX idx_notification_logs_check ON availability_notification_logs(availability_check_id, status);
CREATE INDEX idx_sequence_steps_order ON availability_check_sequence_steps(sequence_id, step_order);