-- Enhanced Availability Checks Table Updates
-- Phase 1: Add new columns to existing availability_checks table

-- Interest Tracking
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS interested_status TEXT DEFAULT 'no_response' CHECK (interested_status IN ('interested', 'not_interested', 'no_response'));
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS decline_reason TEXT CHECK (decline_reason IN ('location', 'rate', 'timing', 'legal', 'availability', 'project_fit', 'other'));
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS decline_reason_details TEXT;

-- Work Location Preferences
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_location_preference TEXT DEFAULT 'on_location' CHECK (work_location_preference IN ('on_location', 'remote', 'hybrid', 'flexible'));
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_country TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_city TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS location_accepted BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS location_notes TEXT;

-- Legal Eligibility
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS legal_eligibility_confirmed BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS legal_country TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_permit_status TEXT CHECK (work_permit_status IN ('citizen', 'permanent_resident', 'work_visa', 'requires_sponsorship', 'not_eligible'));
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS tax_status TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS legal_notes TEXT;

-- Rate & Payment
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS rate_accepted BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS proposed_gross_rate INTEGER;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS proposed_net_rate INTEGER;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS final_gross_rate INTEGER;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS final_net_rate INTEGER;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS rate_below_preference BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS platform_commission_basis_points INTEGER DEFAULT 1000;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS counter_rate INTEGER;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS rate_notes TEXT;

-- Enhanced Timeline
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS request_sent_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS first_reminder_sent_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS second_reminder_sent_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS response_received_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS response_deadline TIMESTAMP;

-- Decline Details
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS unable_to_work_dates TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS alternative_talent_suggested TEXT;

-- Enhanced Availability Details
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS available_from DATE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS available_to DATE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS partial_availability BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS availability_notes TEXT;

-- Email Campaign Tracking
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_opened_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_clicked_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS form_submitted_at TIMESTAMP;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_availability_project_status ON availability_checks(project_id, status);
CREATE INDEX IF NOT EXISTS idx_availability_response_timing ON availability_checks(request_sent_at, response_received_at);
CREATE INDEX IF NOT EXISTS idx_availability_location ON availability_checks(work_country, location_accepted);
CREATE INDEX IF NOT EXISTS idx_availability_rate ON availability_checks(rate_accepted, rate_below_preference);

-- Add constraints
ALTER TABLE availability_checks DROP CONSTRAINT IF EXISTS chk_interested_status;
ALTER TABLE availability_checks ADD CONSTRAINT chk_interested_status 
  CHECK (interested_status IN ('interested', 'not_interested', 'no_response'));
  
ALTER TABLE availability_checks DROP CONSTRAINT IF EXISTS chk_decline_reason;
ALTER TABLE availability_checks ADD CONSTRAINT chk_decline_reason 
  CHECK (decline_reason IN ('location', 'rate', 'timing', 'legal', 'availability', 'project_fit', 'other'));