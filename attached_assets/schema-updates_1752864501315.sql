-- Add missing fields to creator_project_matches table
ALTER TABLE creator_project_matches
ADD COLUMN IF NOT EXISTS tier TEXT CHECK (tier IN ('gold', 'silver', 'bronze')),
ADD COLUMN IF NOT EXISTS admin_notes TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'on-hold')),
ADD COLUMN IF NOT EXISTS approval_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS confidence NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS audience_alignment NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS content_style_match NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS brand_safety NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS performance_prediction NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS budget_compatibility NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS availability_match NUMERIC(5, 2),
ADD COLUMN IF NOT EXISTS strengths TEXT,
ADD COLUMN IF NOT EXISTS concerns TEXT,
ADD COLUMN IF NOT EXISTS recommendations TEXT;

-- Create admin action logs table
CREATE TABLE IF NOT EXISTS admin_action_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    user_email TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('curate', 'approve', 'reject', 'bulk_update')),
    resource_type TEXT NOT NULL CHECK (resource_type IN ('match', 'project')),
    resource_id INTEGER NOT NULL,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    changes JSONB NOT NULL DEFAULT '{}',
    reason TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_logs_project ON admin_action_logs(project_id);
CREATE INDEX IF NOT EXISTS idx_admin_logs_user ON admin_action_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON admin_action_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_logs_action ON admin_action_logs(action);

-- Add indexes for new fields in creator_project_matches
CREATE INDEX IF NOT EXISTS idx_matches_tier ON creator_project_matches(tier);
CREATE INDEX IF NOT EXISTS idx_matches_status ON creator_project_matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_approval_date ON creator_project_matches(approval_date);