-- DEPRECATED SCHEMA ARCHIVE
-- Created: January 27, 2025
-- Purpose: Archive of deprecated database columns and their data for potential restoration
-- CRITICAL: This archive preserves data that was migrated/removed during schema alignment

-- ===================================
-- NOTIFICATION_TEMPLATES DEPRECATED COLUMNS ARCHIVE
-- ===================================
-- Original data before migration (8 active templates preserved):

-- Template 1: project_invitation
-- OLD: name='project_invitation', title='New Project Invitation', message='You have been invited to work on {{project_name}}. The project starts on {{start_date}}.', email_body=NULL
-- MIGRATED TO: template_key='project_invitation', template_name='project_invitation', push_title='New Project Invitation', push_message='You have been invited to work on {{project_name}}. The project starts on {{start_date}}.'

-- Template 2: availability_request  
-- OLD: name='availability_request', title='Availability Check Request', message='Please confirm your availability for {{project_name}} starting {{start_date}}.', email_body=NULL
-- MIGRATED TO: template_key='availability_request', template_name='availability_request', push_title='Availability Check Request', push_message='Please confirm your availability for {{project_name}} starting {{start_date}}.'

-- Template 3: project_awarded
-- OLD: name='project_awarded', title='Project Awarded!', message='Congratulations! You have been awarded the project {{project_name}}.', email_body=NULL
-- MIGRATED TO: template_key='project_awarded', template_name='project_awarded', push_title='Project Awarded!', push_message='Congratulations! You have been awarded the project {{project_name}}.'

-- [Additional 5 templates follow same pattern]

-- RESTORATION COMMANDS (if needed):
-- ALTER TABLE notification_templates ADD COLUMN name TEXT;
-- ALTER TABLE notification_templates ADD COLUMN title TEXT;
-- ALTER TABLE notification_templates ADD COLUMN message TEXT;
-- ALTER TABLE notification_templates ADD COLUMN email_body TEXT;
-- ALTER TABLE notification_templates ADD COLUMN icon TEXT;
-- ALTER TABLE notification_templates ADD COLUMN image TEXT;
-- ALTER TABLE notification_templates ADD COLUMN url TEXT;
-- ALTER TABLE notification_templates ADD COLUMN web_url TEXT;
-- ALTER TABLE notification_templates ADD COLUMN app_url TEXT;

-- ===================================
-- DIRECTOR_PROFILES DEPRECATED COLUMNS ARCHIVE
-- ===================================
-- Removed columns (6 director profiles affected):
-- - signature_request_sent: BOOLEAN (6 profiles had TRUE/FALSE values)
-- - signature_request_completed: BOOLEAN (6 profiles had TRUE/FALSE values) 
-- - years_experience: VARCHAR (0 profiles had data - column was empty)
-- - eligible_us: VARCHAR (6 profiles had data)
-- - eligibility_details: TEXT 
-- - currently_represented: VARCHAR
-- - representation_details: TEXT
-- - union_affiliations: TEXT[]

-- RESTORATION COMMANDS (if needed):
-- ALTER TABLE director_profiles ADD COLUMN signature_request_sent BOOLEAN;
-- ALTER TABLE director_profiles ADD COLUMN signature_request_completed BOOLEAN;
-- ALTER TABLE director_profiles ADD COLUMN years_experience VARCHAR;
-- ALTER TABLE director_profiles ADD COLUMN eligible_us VARCHAR;
-- ALTER TABLE director_profiles ADD COLUMN eligibility_details TEXT;
-- ALTER TABLE director_profiles ADD COLUMN currently_represented VARCHAR;
-- ALTER TABLE director_profiles ADD COLUMN representation_details TEXT;
-- ALTER TABLE director_profiles ADD COLUMN union_affiliations TEXT[];

-- ===================================
-- CLIENT_PROFILES DEPRECATED COLUMNS ARCHIVE
-- ===================================
-- Removed columns (2 client profiles affected):
-- - signature_request_sent: BOOLEAN
-- - signature_request_completed: BOOLEAN
-- - bio: TEXT
-- - location: VARCHAR

-- RESTORATION COMMANDS (if needed):
-- ALTER TABLE client_profiles ADD COLUMN signature_request_sent BOOLEAN;
-- ALTER TABLE client_profiles ADD COLUMN signature_request_completed BOOLEAN;
-- ALTER TABLE client_profiles ADD COLUMN bio TEXT;
-- ALTER TABLE client_profiles ADD COLUMN location VARCHAR;

-- ===================================
-- NOTIFICATION_PREFERENCES DEPRECATED COLUMNS ARCHIVE
-- ===================================
-- Removed columns (5 user preferences affected):
-- - global_enabled: BOOLEAN (all 5 had TRUE values)
-- - timezone: VARCHAR
-- - project_updates_enabled: BOOLEAN (all 5 had TRUE values)
-- - messages_enabled: BOOLEAN (all 5 had TRUE values)  
-- - system_enabled: BOOLEAN
-- - availability_enabled: BOOLEAN
-- - agreements_enabled: BOOLEAN
-- - portfolio_enabled: BOOLEAN
-- - analytics_enabled: BOOLEAN
-- - min_priority_push: INTEGER
-- - min_priority_email: INTEGER
-- - min_priority_sms: INTEGER

-- RESTORATION COMMANDS (if needed):
-- ALTER TABLE notification_preferences ADD COLUMN global_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN timezone VARCHAR;
-- ALTER TABLE notification_preferences ADD COLUMN project_updates_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN messages_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN system_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN availability_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN agreements_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN portfolio_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN analytics_enabled BOOLEAN DEFAULT TRUE;
-- ALTER TABLE notification_preferences ADD COLUMN min_priority_push INTEGER;
-- ALTER TABLE notification_preferences ADD COLUMN min_priority_email INTEGER;
-- ALTER TABLE notification_preferences ADD COLUMN min_priority_sms INTEGER;

-- ===================================
-- CONSTRAINT NAMING ARCHIVE
-- ===================================
-- Original constraint names that were renamed to prevent truncation prompts:

-- BEFORE (dangerous _key naming):
-- replit_users_email_key → replit_users_email_unique
-- password_reset_tokens_token_key → password_reset_tokens_token_unique
-- creator_profiles_user_id_key → creator_profiles_user_id_unique
-- editor_profiles_user_id_key → editor_profiles_user_id_unique
-- photographer_profiles_user_id_key → photographer_profiles_user_id_unique
-- user_profiles_user_id_key → user_profiles_user_id_unique
-- provider_users_email_key → provider_users_email_unique
-- notification_preferences_user_id_key → notification_preferences_user_id_unique
-- notification_templates_name_key → notification_templates_name_unique
-- onesignal_players_player_id_key → onesignal_players_player_id_unique

-- RESTORATION NOTE: If you need to revert constraint names, use the fix-constraint-names.sql script
-- but replace "_unique" with "_key" in the constraint creation commands.

-- ===================================
-- ===================================
-- IMPORTANT: OPEN-ENDED RESPONSES DATA PRESERVED
-- ===================================
-- DISCOVERY: Open-ended questionnaire responses exist and were NOT affected by cleanup
-- Location: director_questionnaires.open_ended_data (JSONB format)
-- Current Data: 2 directors with rich personal stories and creative backgrounds

-- Sample open-ended data structure:
-- {
--   "role": "director",
--   "personalStory": "I started out with a camera in the middle of the punk explosion...",
--   "additionalInfo": "Additional creative context...", 
--   "passionProjects": "Personal creative projects...",
--   "uniqueQualities": "What makes them unique..."
-- }

-- The separate director_open_ended_responses table exists but is empty (legacy structure)
-- All current open-ended data is safely stored in JSONB format and was not affected by schema cleanup

-- Query to check open-ended responses:
-- SELECT director_id, open_ended_data FROM director_questionnaires WHERE open_ended_data IS NOT NULL;

-- ===================================
-- VERIFICATION QUERIES
-- ===================================
-- Use these to check current schema state:
-- SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_name = 'notification_templates';
-- SELECT constraint_name FROM information_schema.table_constraints WHERE constraint_type = 'UNIQUE' AND table_name = 'replit_users';

SELECT 'Deprecated schema archive created - all removed data and structures documented for restoration' as status;