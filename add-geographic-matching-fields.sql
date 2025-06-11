-- Add geographic matching capabilities to director profiles
ALTER TABLE director_profiles 
  ALTER COLUMN territories TYPE JSONB USING CASE 
    WHEN territories IS NULL OR territories = '' THEN '[]'::jsonb 
    ELSE jsonb_build_array(territories) 
  END;

ALTER TABLE director_profiles ALTER COLUMN territories SET DEFAULT '[]'::jsonb;

-- Add new geographic fields
ALTER TABLE director_profiles ADD COLUMN IF NOT EXISTS available_regions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE director_profiles ADD COLUMN IF NOT EXISTS travel_willingness TEXT DEFAULT 'local';
ALTER TABLE director_profiles ADD COLUMN IF NOT EXISTS remote_capable BOOLEAN DEFAULT false;
ALTER TABLE director_profiles ADD COLUMN IF NOT EXISTS travel_day_rate_multiplier REAL DEFAULT 1.0;

-- Add comments for clarity
COMMENT ON COLUMN director_profiles.territories IS 'Array of territories/regions where director is based or has strong presence';
COMMENT ON COLUMN director_profiles.available_regions IS 'Array of regions where director is available to work';
COMMENT ON COLUMN director_profiles.travel_willingness IS 'local, regional, national, international - indicates scope of travel willingness';
COMMENT ON COLUMN director_profiles.remote_capable IS 'Whether director can work remotely/virtually';
COMMENT ON COLUMN director_profiles.travel_day_rate_multiplier IS 'Multiplier for day rate when travel is required (e.g., 1.5 for 50% premium)';

-- Update photographer profiles with same geographic capabilities
ALTER TABLE photographer_profiles 
  ALTER COLUMN territories TYPE JSONB USING CASE 
    WHEN territories IS NULL OR territories = '' THEN '[]'::jsonb 
    ELSE jsonb_build_array(territories) 
  END;

ALTER TABLE photographer_profiles ALTER COLUMN territories SET DEFAULT '[]'::jsonb;

ALTER TABLE photographer_profiles ADD COLUMN IF NOT EXISTS available_regions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE photographer_profiles ADD COLUMN IF NOT EXISTS travel_willingness TEXT DEFAULT 'local';
ALTER TABLE photographer_profiles ADD COLUMN IF NOT EXISTS remote_capable BOOLEAN DEFAULT false;
ALTER TABLE photographer_profiles ADD COLUMN IF NOT EXISTS travel_day_rate_multiplier REAL DEFAULT 1.0;

-- Update editor profiles if they exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'editor_profiles') THEN
        EXECUTE 'ALTER TABLE editor_profiles 
          ALTER COLUMN territories TYPE JSONB USING CASE 
            WHEN territories IS NULL OR territories = '''' THEN ''[]''::jsonb 
            ELSE jsonb_build_array(territories) 
          END';
        
        EXECUTE 'ALTER TABLE editor_profiles ALTER COLUMN territories SET DEFAULT ''[]''::jsonb';
        
        EXECUTE 'ALTER TABLE editor_profiles ADD COLUMN IF NOT EXISTS available_regions JSONB DEFAULT ''[]''::jsonb';
        EXECUTE 'ALTER TABLE editor_profiles ADD COLUMN IF NOT EXISTS travel_willingness TEXT DEFAULT ''local''';
        EXECUTE 'ALTER TABLE editor_profiles ADD COLUMN IF NOT EXISTS remote_capable BOOLEAN DEFAULT false';
        EXECUTE 'ALTER TABLE editor_profiles ADD COLUMN IF NOT EXISTS travel_day_rate_multiplier REAL DEFAULT 1.0';
    END IF;
END
$$;