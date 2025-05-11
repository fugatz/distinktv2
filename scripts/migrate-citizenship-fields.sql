-- Add new citizenship fields to director_profiles table
ALTER TABLE director_profiles 
ADD COLUMN IF NOT EXISTS visa_details JSONB,
ADD COLUMN IF NOT EXISTS work_restrictions TEXT;

-- Comment to explain these columns
COMMENT ON COLUMN director_profiles.visa_details IS 'Stores visa and work permit details for the director';
COMMENT ON COLUMN director_profiles.work_restrictions IS 'Documents any restrictions on work eligibility';