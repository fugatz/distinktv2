-- Email Templates Table
CREATE TABLE IF NOT EXISTS availability_email_templates (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  text_content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- Configuration Table
CREATE TABLE IF NOT EXISTS availability_check_config (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) UNIQUE,
  email_template_id INTEGER REFERENCES availability_email_templates(id),
  custom_subject TEXT,
  custom_message TEXT,
  send_reminder_after_hours INTEGER DEFAULT 48,
  max_reminders INTEGER DEFAULT 2,
  response_deadline_hours INTEGER DEFAULT 72,
  require_legal_confirmation BOOLEAN DEFAULT TRUE,
  require_location_confirmation BOOLEAN DEFAULT TRUE,
  require_rate_confirmation BOOLEAN DEFAULT TRUE,
  platform_commission_basis_points INTEGER DEFAULT 1000,
  show_gross_rate BOOLEAN DEFAULT FALSE,
  show_net_rate BOOLEAN DEFAULT TRUE,
  show_rate_comparison BOOLEAN DEFAULT TRUE,
  track_email_opens BOOLEAN DEFAULT TRUE,
  track_email_clicks BOOLEAN DEFAULT TRUE,
  generate_analytics_report BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- Analytics Table
CREATE TABLE IF NOT EXISTS availability_check_analytics (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) NOT NULL,
  total_sent INTEGER DEFAULT 0,
  total_opened INTEGER DEFAULT 0,
  total_clicked INTEGER DEFAULT 0,
  total_responded INTEGER DEFAULT 0,
  total_interested INTEGER DEFAULT 0,
  total_not_interested INTEGER DEFAULT 0,
  total_no_response INTEGER DEFAULT 0,
  declined_location INTEGER DEFAULT 0,
  declined_rate INTEGER DEFAULT 0,
  declined_timing INTEGER DEFAULT 0,
  declined_legal INTEGER DEFAULT 0,
  declined_availability INTEGER DEFAULT 0,
  declined_project_fit INTEGER DEFAULT 0,
  declined_other INTEGER DEFAULT 0,
  avg_gross_rate INTEGER,
  avg_net_rate INTEGER,
  avg_response_time_hours INTEGER,
  conversion_rate DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_email_templates_active ON availability_email_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_config_project ON availability_check_config(project_id);
CREATE INDEX IF NOT EXISTS idx_analytics_project ON availability_check_analytics(project_id);

-- Insert default email template
INSERT INTO availability_email_templates (name, version, subject, html_content, text_content)
VALUES (
  'Default Availability Check',
  '1.0',
  'New Project Opportunity: {{projectTitle}}',
  '<html><body><h1>Hello {{talentName}},</h1><p>We have an exciting project opportunity that matches your skills...</p></body></html>',
  'Hello {{talentName}}, We have an exciting project opportunity that matches your skills...'
) ON CONFLICT DO NOTHING;