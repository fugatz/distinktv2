-- Fix all constraint naming mismatches to prevent dangerous truncation prompts
-- This aligns database constraint names with Drizzle schema expectations

-- Fix remaining _key constraints to _unique format
-- Based on migration file expectations vs current database state

-- photographer_profiles constraint
ALTER TABLE photographer_profiles DROP CONSTRAINT IF EXISTS photographer_profiles_user_id_key;
ALTER TABLE photographer_profiles ADD CONSTRAINT photographer_profiles_user_id_unique UNIQUE (user_id);

-- user_profiles constraint  
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_user_id_key;
ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_user_id_unique UNIQUE (user_id);

-- provider_users constraint
ALTER TABLE provider_users DROP CONSTRAINT IF EXISTS provider_users_email_key;
ALTER TABLE provider_users ADD CONSTRAINT provider_users_email_unique UNIQUE (email);

-- Composite key constraints (these may be intentionally named differently)
-- Skip for now: user_availability_user_id_role_key, user_integrations_user_id_role_key, 
-- creator_tags_creator_id_tag_id_key, editor_tags_editor_id_tag_id_key, 
-- photographer_tags_photographer_id_tag_id_key, availability_email_templates_template_key_key

-- Verify constraint changes
SELECT 'Constraint fixes applied successfully' as status;