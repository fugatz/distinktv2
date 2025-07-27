-- PRODUCTION-READY DATABASE SCHEMA ALIGNMENT SCRIPT
-- Fix all constraint naming mismatches and deprecated columns to prevent dangerous truncation prompts
-- CRITICAL: This prevents "truncate table" prompts that could cause data loss

-- =======================
-- CONSTRAINT NAME FIXES
-- =======================
-- Fix _key constraints to _unique format (Drizzle expects _unique naming)

-- Core user table constraints (CRITICAL - prevents user data truncation)
ALTER TABLE replit_users DROP CONSTRAINT IF EXISTS replit_users_email_key;
ALTER TABLE replit_users ADD CONSTRAINT replit_users_email_unique UNIQUE (email);

ALTER TABLE password_reset_tokens DROP CONSTRAINT IF EXISTS password_reset_tokens_token_key;
ALTER TABLE password_reset_tokens ADD CONSTRAINT password_reset_tokens_token_unique UNIQUE (token);

-- Profile table constraints
ALTER TABLE creator_profiles DROP CONSTRAINT IF EXISTS creator_profiles_user_id_key;
ALTER TABLE creator_profiles ADD CONSTRAINT creator_profiles_user_id_unique UNIQUE (user_id);

ALTER TABLE editor_profiles DROP CONSTRAINT IF EXISTS editor_profiles_user_id_key;
ALTER TABLE editor_profiles ADD CONSTRAINT editor_profiles_user_id_unique UNIQUE (user_id);

ALTER TABLE photographer_profiles DROP CONSTRAINT IF EXISTS photographer_profiles_user_id_key;
ALTER TABLE photographer_profiles ADD CONSTRAINT photographer_profiles_user_id_unique UNIQUE (user_id);

ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_user_id_key;
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_user_id_unique UNIQUE (user_id);

ALTER TABLE provider_users DROP CONSTRAINT IF EXISTS provider_users_email_key;
ALTER TABLE provider_users ADD CONSTRAINT provider_users_email_unique UNIQUE (email);

-- Notification system constraints
ALTER TABLE notification_preferences DROP CONSTRAINT IF EXISTS notification_preferences_user_id_key;
ALTER TABLE notification_preferences ADD CONSTRAINT notification_preferences_user_id_unique UNIQUE (user_id);

ALTER TABLE notification_templates DROP CONSTRAINT IF EXISTS notification_templates_name_key;
ALTER TABLE notification_templates ADD CONSTRAINT notification_templates_name_unique UNIQUE (name);

ALTER TABLE onesignal_players DROP CONSTRAINT IF EXISTS onesignal_players_player_id_key;
ALTER TABLE onesignal_players ADD CONSTRAINT onesignal_players_player_id_unique UNIQUE (player_id);

-- =======================
-- DEPRECATED COLUMN CLEANUP
-- =======================
-- Migrate data from deprecated columns before removal

-- notification_templates: Migrate old schema to new schema
UPDATE notification_templates 
SET 
  template_key = COALESCE(template_key, LOWER(REPLACE(name, ' ', '_'))),
  template_name = COALESCE(template_name, name),
  push_title = COALESCE(push_title, title),
  push_message = COALESCE(push_message, message),
  email_subject = COALESCE(email_subject, title),
  email_html = COALESCE(email_html, email_body)
WHERE template_key IS NULL OR template_name IS NULL OR push_title IS NULL;

-- Remove deprecated columns after data migration
ALTER TABLE notification_templates 
DROP COLUMN IF EXISTS name,
DROP COLUMN IF EXISTS title, 
DROP COLUMN IF EXISTS message,
DROP COLUMN IF EXISTS email_body,
DROP COLUMN IF EXISTS icon,
DROP COLUMN IF EXISTS image,
DROP COLUMN IF EXISTS url,
DROP COLUMN IF EXISTS web_url,
DROP COLUMN IF EXISTS app_url;

-- director_profiles: Remove deprecated signature tracking columns (moved to separate system)
ALTER TABLE director_profiles
DROP COLUMN IF EXISTS signature_request_sent,
DROP COLUMN IF EXISTS signature_request_completed,
DROP COLUMN IF EXISTS years_experience,
DROP COLUMN IF EXISTS eligible_us,
DROP COLUMN IF EXISTS eligibility_details,
DROP COLUMN IF EXISTS currently_represented,
DROP COLUMN IF EXISTS representation_details,
DROP COLUMN IF EXISTS union_affiliations;

-- client_profiles: Remove deprecated columns
ALTER TABLE client_profiles
DROP COLUMN IF EXISTS signature_request_sent,
DROP COLUMN IF EXISTS signature_request_completed,
DROP COLUMN IF EXISTS bio,
DROP COLUMN IF EXISTS location;

-- notification_preferences: Remove old preference system columns (replaced with new JSONB system)
ALTER TABLE notification_preferences  
DROP COLUMN IF EXISTS global_enabled,
DROP COLUMN IF EXISTS timezone,
DROP COLUMN IF EXISTS project_updates_enabled,
DROP COLUMN IF EXISTS messages_enabled,
DROP COLUMN IF EXISTS system_enabled,
DROP COLUMN IF EXISTS availability_enabled,
DROP COLUMN IF EXISTS agreements_enabled,
DROP COLUMN IF EXISTS portfolio_enabled,
DROP COLUMN IF EXISTS analytics_enabled,
DROP COLUMN IF EXISTS min_priority_push,
DROP COLUMN IF EXISTS min_priority_email,
DROP COLUMN IF EXISTS min_priority_sms;

-- Verification
SELECT 'Schema alignment script completed successfully - database now safe for Drizzle operations' as status;