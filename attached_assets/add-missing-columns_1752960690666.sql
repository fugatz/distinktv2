-- Add missing columns to availability_checks table
-- These columns are defined in schema.ts but missing from the database

ALTER TABLE availability_checks
ADD COLUMN IF NOT EXISTS net_rate_for_talent INTEGER,
ADD COLUMN IF NOT EXISTS rate_gross_margin INTEGER,
ADD COLUMN IF NOT EXISTS treatment_submitted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS treatment_url TEXT,
ADD COLUMN IF NOT EXISTS treatment_submitted_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS quoted_rate INTEGER,
ADD COLUMN IF NOT EXISTS talent_day_rate INTEGER,
ADD COLUMN IF NOT EXISTS legal_confirmation_required BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS legal_confirmation_received BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS legal_confirmation_received_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS signature_build_id TEXT,
ADD COLUMN IF NOT EXISTS signature_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS signature_completed_at TIMESTAMP;