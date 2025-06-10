-- Migration: Add Multi-Role Creative Platform Support
-- Date: 2025-06-10
-- Description: Adds photographer and editor profiles, portfolio tables, and multi-role project support

-- Create photographer profiles table
CREATE TABLE IF NOT EXISTS photographer_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
    bio TEXT,
    location TEXT,
    website TEXT,
    available_for_work BOOLEAN DEFAULT true,
    experience_level TEXT CHECK (experience_level IN ('emerging', 'mid-level', 'established', 'veteran')),
    portfolio_urls JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    
    -- Photographer-specific fields
    specialty TEXT[] DEFAULT '{}',
    equipment_list JSONB DEFAULT '{}'::jsonb,
    studio_access BOOLEAN DEFAULT false,
    studio_location TEXT,
    portfolio_website TEXT,
    publication_credits JSONB DEFAULT '[]'::jsonb,
    shooting_style TEXT,
    post_production_capable BOOLEAN DEFAULT true,
    
    -- Common professional fields
    gender TEXT,
    nationality TEXT,
    territories TEXT,
    day_rate INTEGER,
    passports JSONB DEFAULT '[]'::jsonb,
    instagram_url TEXT,
    snapchat_url TEXT,
    phone_number TEXT,
    immigration_status TEXT,
    
    -- Agreement fields
    agreement_accepted BOOLEAN DEFAULT false,
    agreement_accepted_date TIMESTAMP,
    agreement_accepted_by_admin BOOLEAN DEFAULT false,
    agreement_version TEXT,
    signature_request_id TEXT,
    signature_url TEXT,
    signature_status TEXT DEFAULT 'not_started',
    signature_completed_at TIMESTAMP,
    
    -- Extended info
    press_content TEXT,
    extended_bio TEXT,
    contact_info TEXT,
    visa_details JSONB DEFAULT '{}'::jsonb,
    work_restrictions TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create editor profiles table
CREATE TABLE IF NOT EXISTS editor_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
    bio TEXT,
    location TEXT,
    website TEXT,
    available_for_work BOOLEAN DEFAULT true,
    experience_level TEXT CHECK (experience_level IN ('emerging', 'mid-level', 'established', 'veteran')),
    portfolio_urls JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    
    -- Editor-specific fields
    software_proficiency JSONB DEFAULT '{}'::jsonb,
    editing_style TEXT,
    specialties TEXT[] DEFAULT '{}',
    color_grading_capable BOOLEAN DEFAULT false,
    motion_graphics_capable BOOLEAN DEFAULT false,
    sound_design_capable BOOLEAN DEFAULT false,
    hardware_setup TEXT,
    remote_capable BOOLEAN DEFAULT true,
    
    -- Common professional fields
    gender TEXT,
    nationality TEXT,
    territories TEXT,
    day_rate INTEGER,
    passports JSONB DEFAULT '[]'::jsonb,
    instagram_url TEXT,
    phone_number TEXT,
    immigration_status TEXT,
    
    -- Agreement fields
    agreement_accepted BOOLEAN DEFAULT false,
    agreement_accepted_date TIMESTAMP,
    signature_request_id TEXT,
    signature_url TEXT,
    signature_status TEXT DEFAULT 'not_started',
    signature_completed_at TIMESTAMP,
    
    -- Extended info
    press_content TEXT,
    extended_bio TEXT,
    contact_info TEXT,
    visa_details JSONB DEFAULT '{}'::jsonb,
    work_restrictions TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create photographer portfolio items table
CREATE TABLE IF NOT EXISTS photographer_portfolio_items (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER NOT NULL REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    client_name TEXT,
    agency_name TEXT,
    year INTEGER,
    
    -- Media fields for photos
    media_type TEXT DEFAULT 'image',
    media_urls JSONB NOT NULL,
    platform TEXT,
    platform_id TEXT,
    
    -- Categorization
    style_tags JSONB DEFAULT '[]'::jsonb,
    category_tags JSONB DEFAULT '[]'::jsonb,
    shooting_conditions TEXT[] DEFAULT '{}',
    
    -- Professional details
    role TEXT DEFAULT 'primary photographer',
    team_credits JSONB DEFAULT '{}'::jsonb,
    budget_tier TEXT,
    usage_rights TEXT,
    
    featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create editor portfolio items table
CREATE TABLE IF NOT EXISTS editor_portfolio_items (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER NOT NULL REFERENCES editor_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    client_name TEXT,
    agency_name TEXT,
    year INTEGER,
    
    -- Media fields
    media_type TEXT DEFAULT 'video',
    video_url TEXT,
    thumbnail_url TEXT,
    vimeo_id TEXT,
    youtube_id TEXT,
    
    -- Editor-specific details
    project_type TEXT,
    duration_seconds INTEGER,
    director_name TEXT,
    role TEXT DEFAULT 'editor',
    software_used TEXT[] DEFAULT '{}',
    
    -- Categorization
    style_tags JSONB DEFAULT '[]'::jsonb,
    category_tags JSONB DEFAULT '[]'::jsonb,
    
    featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create photographer tags junction table
CREATE TABLE IF NOT EXISTS photographer_tags (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER NOT NULL REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(photographer_id, tag_id)
);

-- Create editor tags junction table
CREATE TABLE IF NOT EXISTS editor_tags (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER NOT NULL REFERENCES editor_profiles(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(editor_id, tag_id)
);

-- Create project role requirements table
CREATE TABLE IF NOT EXISTS project_role_requirements (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    quantity_needed INTEGER DEFAULT 1,
    specific_requirements TEXT,
    budget_min INTEGER,
    budget_max INTEGER,
    experience_level_required TEXT,
    required_skills JSONB DEFAULT '[]'::jsonb,
    nice_to_have_skills JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create creative availability checks table
CREATE TABLE IF NOT EXISTS creative_availability_checks (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    role TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    request_sent_at TIMESTAMP,
    response_received_at TIMESTAMP,
    message TEXT,
    creative_response TEXT,
    has_calendar_conflict BOOLEAN DEFAULT false,
    conflict_dates JSONB DEFAULT '[]'::jsonb,
    response_deadline TIMESTAMP,
    reminders_sent INTEGER DEFAULT 0,
    last_reminder_sent TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_photographer_profiles_user_id ON photographer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_photographer_profiles_available ON photographer_profiles(available_for_work);
CREATE INDEX IF NOT EXISTS idx_photographer_profiles_location ON photographer_profiles(location);

CREATE INDEX IF NOT EXISTS idx_editor_profiles_user_id ON editor_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_editor_profiles_available ON editor_profiles(available_for_work);
CREATE INDEX IF NOT EXISTS idx_editor_profiles_location ON editor_profiles(location);

CREATE INDEX IF NOT EXISTS idx_photographer_portfolio_photographer_id ON photographer_portfolio_items(photographer_id);
CREATE INDEX IF NOT EXISTS idx_photographer_portfolio_featured ON photographer_portfolio_items(featured);

CREATE INDEX IF NOT EXISTS idx_editor_portfolio_editor_id ON editor_portfolio_items(editor_id);
CREATE INDEX IF NOT EXISTS idx_editor_portfolio_featured ON editor_portfolio_items(featured);

CREATE INDEX IF NOT EXISTS idx_photographer_tags_photographer_id ON photographer_tags(photographer_id);
CREATE INDEX IF NOT EXISTS idx_photographer_tags_tag_id ON photographer_tags(tag_id);

CREATE INDEX IF NOT EXISTS idx_editor_tags_editor_id ON editor_tags(editor_id);
CREATE INDEX IF NOT EXISTS idx_editor_tags_tag_id ON editor_tags(tag_id);

CREATE INDEX IF NOT EXISTS idx_project_role_requirements_project_id ON project_role_requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_project_role_requirements_role ON project_role_requirements(role);

CREATE INDEX IF NOT EXISTS idx_creative_availability_project_id ON creative_availability_checks(project_id);
CREATE INDEX IF NOT EXISTS idx_creative_availability_user_role ON creative_availability_checks(user_id, role);
CREATE INDEX IF NOT EXISTS idx_creative_availability_status ON creative_availability_checks(status);