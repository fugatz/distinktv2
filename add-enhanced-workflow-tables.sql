-- Enhanced Workflow Tables - Non-destructive addition to existing schema
-- These tables work alongside existing availability_checks and shortlists tables

-- Workflow phase tracking for process improvement
CREATE TABLE IF NOT EXISTS workflow_phases (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    phase TEXT NOT NULL, -- 'brief_review', 'ai_matching', 'admin_curation', 'availability_check', 'client_review', 'selection', 'contracting'
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'skipped'
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    assigned_to INTEGER REFERENCES users(id), -- Admin responsible
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Enhanced communication tracking
CREATE TABLE IF NOT EXISTS process_notifications (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    recipient_id INTEGER NOT NULL REFERENCES users(id),
    recipient_type TEXT NOT NULL, -- 'client', 'talent', 'admin'
    notification_type TEXT NOT NULL, -- 'availability_request', 'shortlist_ready', 'selection_made', etc.
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    email_template TEXT, -- Template identifier
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed', 'opened'
    sent_at TIMESTAMP,
    delivered_at TIMESTAMP,
    opened_at TIMESTAMP,
    response_deadline TIMESTAMP,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Enhanced talent interest tracking (complements existing availability_checks)
CREATE TABLE IF NOT EXISTS talent_interests (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    talent_id INTEGER NOT NULL REFERENCES users(id),
    talent_role TEXT NOT NULL, -- 'director', 'photographer', 'editor'
    interest_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'interested', 'not_interested', 'maybe'
    availability_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'available', 'unavailable', 'partial'
    response_date TIMESTAMP,
    available_from DATE,
    available_to DATE,
    rate_quote INTEGER, -- Proposed day rate
    additional_notes TEXT,
    invitation_sent_at TIMESTAMP,
    reminders_sent INTEGER DEFAULT 0,
    last_reminder_at TIMESTAMP,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Client selection and feedback tracking
CREATE TABLE IF NOT EXISTS client_selections (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    talent_id INTEGER NOT NULL REFERENCES users(id),
    talent_role TEXT NOT NULL,
    selection_phase TEXT NOT NULL, -- 'shortlist', 'pitch', 'final'
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'selected', 'rejected', 'winner'
    client_rating INTEGER, -- 1-5 stars
    client_feedback TEXT,
    pitch_scheduled_at TIMESTAMP,
    pitch_completed_at TIMESTAMP,
    selection_reason TEXT,
    rejection_reason TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Process analytics and SLA tracking
CREATE TABLE IF NOT EXISTS process_metrics (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    phase TEXT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    duration_minutes INTEGER,
    sla_target_minutes INTEGER, -- Expected completion time
    sla_status TEXT DEFAULT 'on_track', -- 'on_track', 'at_risk', 'breached'
    participant_count INTEGER, -- Number of people involved
    response_rate REAL, -- Percentage of responses received
    quality_score REAL, -- Internal quality assessment
    bottlenecks JSONB DEFAULT '[]',
    improvements TEXT, -- Notes for process improvement
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_workflow_phases_project_id ON workflow_phases(project_id);
CREATE INDEX IF NOT EXISTS idx_workflow_phases_phase ON workflow_phases(phase);
CREATE INDEX IF NOT EXISTS idx_workflow_phases_status ON workflow_phases(status);

CREATE INDEX IF NOT EXISTS idx_process_notifications_project_id ON process_notifications(project_id);
CREATE INDEX IF NOT EXISTS idx_process_notifications_recipient ON process_notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_process_notifications_type ON process_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_process_notifications_status ON process_notifications(status);

CREATE INDEX IF NOT EXISTS idx_talent_interests_project_id ON talent_interests(project_id);
CREATE INDEX IF NOT EXISTS idx_talent_interests_talent_id ON talent_interests(talent_id);
CREATE INDEX IF NOT EXISTS idx_talent_interests_status ON talent_interests(interest_status, availability_status);

CREATE INDEX IF NOT EXISTS idx_client_selections_project_id ON client_selections(project_id);
CREATE INDEX IF NOT EXISTS idx_client_selections_talent_id ON client_selections(talent_id);
CREATE INDEX IF NOT EXISTS idx_client_selections_phase ON client_selections(selection_phase);

CREATE INDEX IF NOT EXISTS idx_process_metrics_project_id ON process_metrics(project_id);
CREATE INDEX IF NOT EXISTS idx_process_metrics_phase ON process_metrics(phase);