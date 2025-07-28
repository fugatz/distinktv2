-- Create Photographer Questionnaire Tables
CREATE TABLE IF NOT EXISTS photographer_questionnaires (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER NOT NULL REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    basic_info_id INTEGER,
    creative_style_id INTEGER,
    project_preference_id INTEGER,
    working_style_id INTEGER,
    career_focus_id INTEGER,
    open_ended_response_id INTEGER,
    professional_links_data JSONB,
    project_preferences_data JSONB,
    working_style_data JSONB,
    career_focus_data JSONB,
    availability_data JSONB,
    open_ended_data JSONB,
    completed_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion_percentage INTEGER DEFAULT 0,
    embeddings TEXT[]
);

CREATE TABLE IF NOT EXISTS photographer_basic_info (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER NOT NULL REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    full_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    city VARCHAR(255),
    country VARCHAR(255),
    profile_photo VARCHAR(500),
    eligible_us BOOLEAN,
    eligibility_details TEXT,
    years_experience INTEGER,
    currently_represented BOOLEAN,
    representation_details TEXT,
    union_affiliations TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS photographer_creative_styles (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER NOT NULL REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    style_description TEXT,
    visual_styles TEXT[],
    influences TEXT[],
    specialties TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Editor Questionnaire Tables
CREATE TABLE IF NOT EXISTS editor_questionnaires (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER NOT NULL REFERENCES editor_profiles(id) ON DELETE CASCADE,
    basic_info_id INTEGER,
    creative_style_id INTEGER,
    project_preference_id INTEGER,
    working_style_id INTEGER,
    career_focus_id INTEGER,
    open_ended_response_id INTEGER,
    professional_links_data JSONB,
    project_preferences_data JSONB,
    working_style_data JSONB,
    career_focus_data JSONB,
    availability_data JSONB,
    open_ended_data JSONB,
    completed_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion_percentage INTEGER DEFAULT 0,
    embeddings TEXT[]
);

CREATE TABLE IF NOT EXISTS editor_basic_info (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER NOT NULL REFERENCES editor_profiles(id) ON DELETE CASCADE,
    full_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    city VARCHAR(255),
    country VARCHAR(255),
    profile_photo VARCHAR(500),
    eligible_us BOOLEAN,
    eligibility_details TEXT,
    years_experience INTEGER,
    currently_represented BOOLEAN,
    representation_details TEXT,
    union_affiliations TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS editor_creative_styles (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER NOT NULL REFERENCES editor_profiles(id) ON DELETE CASCADE,
    style_description TEXT,
    editing_styles TEXT[],
    influences TEXT[],
    specialties TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Creator Questionnaire Tables
CREATE TABLE IF NOT EXISTS creator_questionnaires (
    id SERIAL PRIMARY KEY,
    creator_id INTEGER NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
    basic_info_id INTEGER,
    professional_links_data JSONB,
    project_preferences_data JSONB,
    working_style_data JSONB,
    career_focus_data JSONB,
    availability_data JSONB,
    open_ended_data JSONB,
    completed_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion_percentage INTEGER DEFAULT 0,
    embeddings TEXT[]
);

CREATE TABLE IF NOT EXISTS creator_basic_info (
    id SERIAL PRIMARY KEY,
    creator_id INTEGER NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
    full_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    city VARCHAR(255),
    country VARCHAR(255),
    profile_photo VARCHAR(500),
    eligible_us BOOLEAN,
    eligibility_details TEXT,
    years_experience INTEGER,
    currently_represented BOOLEAN,
    representation_details TEXT,
    union_affiliations TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_photographer_questionnaires_photographer_id ON photographer_questionnaires(photographer_id);
CREATE INDEX IF NOT EXISTS idx_photographer_basic_info_photographer_id ON photographer_basic_info(photographer_id);
CREATE INDEX IF NOT EXISTS idx_photographer_creative_styles_photographer_id ON photographer_creative_styles(photographer_id);

CREATE INDEX IF NOT EXISTS idx_editor_questionnaires_editor_id ON editor_questionnaires(editor_id);
CREATE INDEX IF NOT EXISTS idx_editor_basic_info_editor_id ON editor_basic_info(editor_id);
CREATE INDEX IF NOT EXISTS idx_editor_creative_styles_editor_id ON editor_creative_styles(editor_id);

CREATE INDEX IF NOT EXISTS idx_creator_questionnaires_creator_id ON creator_questionnaires(creator_id);
CREATE INDEX IF NOT EXISTS idx_creator_basic_info_creator_id ON creator_basic_info(creator_id);