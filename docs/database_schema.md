# Distinkt.co Database Schema

## Overview
This document provides a comprehensive overview of the database schema for the Distinkt.co platform, including table structures, constraints, JSONB fields, and enum types.

## Core Tables

### Authentication & User Management

#### `sessions` (Replit Auth)
```sql
CREATE TABLE sessions (
  sid VARCHAR PRIMARY KEY,
  sess JSONB NOT NULL,
  expire TIMESTAMP NOT NULL
);
CREATE INDEX IDX_session_expire ON sessions(expire);
```

#### `users` (Traditional Auth)
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client', -- UserRole enum
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  profile_image_url TEXT,
  verified BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' -- UserStatus enum
);
```

#### `replit_users` (Replit Auth)
```sql
CREATE TABLE replit_users (
  id VARCHAR PRIMARY KEY NOT NULL,
  email VARCHAR UNIQUE,
  first_name VARCHAR,
  last_name VARCHAR,
  profile_image_url VARCHAR,
  role TEXT, -- UserRole enum
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### `provider_users` (OAuth Providers)
```sql
CREATE TABLE provider_users (
  id SERIAL PRIMARY KEY,
  provider TEXT NOT NULL, -- 'google', 'apple', etc.
  provider_id TEXT NOT NULL,
  email VARCHAR,
  first_name VARCHAR,
  last_name VARCHAR,
  profile_image_url VARCHAR,
  role TEXT, -- UserRole enum
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Company Management

#### `companies`
```sql
CREATE TABLE companies (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  client_type TEXT, -- Agency, Production Company, Brand, or Producer
  industry TEXT,
  website TEXT,
  company_size TEXT,
  logo TEXT,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
  -- Brand information
  brand_history TEXT,
  brand_guidelines TEXT,
  style_guide TEXT,
  previous_work JSONB, -- string[]
  created_by INTEGER REFERENCES users(id)
);
```

#### `company_members`
```sql
CREATE TABLE company_members (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  company_id INTEGER NOT NULL REFERENCES companies(id),
  role TEXT DEFAULT 'member' NOT NULL, -- admin, member, etc.
  joined_at TIMESTAMP DEFAULT NOW() NOT NULL,
  invited_by INTEGER REFERENCES users(id)
);
```

### User Profiles

#### `director_profiles`
```sql
CREATE TABLE director_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  bio TEXT,
  location TEXT,
  website TEXT,
  available_for_work BOOLEAN DEFAULT TRUE,
  experience_level TEXT,
  portfolio_urls JSONB, -- string[]
  reel_url TEXT,
  reel_thumbnail_url TEXT,
  photo_url TEXT,
  gender TEXT,
  nationality TEXT,
  territories TEXT,
  day_rate INTEGER,
  passports JSONB, -- string[]
  instagram_url TEXT,
  snapchat_url TEXT,
  phone_number TEXT,
  immigration_status TEXT,
  
  -- Agreement fields
  agreement_accepted BOOLEAN DEFAULT FALSE,
  agreement_accepted_date TIMESTAMP,
  agreement_accepted_by_admin BOOLEAN DEFAULT FALSE,
  agreement_version TEXT,
  last_agreement_reminder_sent TIMESTAMP,
  
  -- Electronic signature fields
  signature_request_id TEXT,
  signature_url TEXT,
  signature_status TEXT DEFAULT 'not_started', -- not_started, in_progress, completed, declined
  signature_completed_at TIMESTAMP,
  
  -- Spotify integration
  spotify_username TEXT,
  allow_playlist_analysis BOOLEAN DEFAULT FALSE,
  spotify_connected BOOLEAN DEFAULT FALSE,
  spotify_access_token TEXT,
  spotify_refresh_token TEXT,
  spotify_token_expiry TIMESTAMP,
  
  -- Enhanced profile fields
  press_content TEXT,
  extended_bio TEXT,
  contact_info TEXT,
  
  -- Citizenship and work authorization
  visa_details JSONB, -- {country: string, type: string, expiration: string}[]
  work_restrictions TEXT
);
```

#### `client_profiles`
```sql
CREATE TABLE client_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  company_id INTEGER REFERENCES companies(id),
  company_name TEXT NOT NULL,
  industry TEXT,
  website TEXT,
  company_size TEXT,
  use_company_resources BOOLEAN DEFAULT FALSE,
  
  -- Agreement fields
  agreement_accepted BOOLEAN DEFAULT FALSE,
  agreement_accepted_date TIMESTAMP,
  
  -- Electronic signature fields
  signature_request_id TEXT,
  signature_url TEXT,
  signature_completed_at TIMESTAMP,
  signature_status TEXT DEFAULT 'not_started' -- not_started, in_progress, completed, declined
);
```

### Portfolio & Content

#### `portfolio_items`
```sql
CREATE TABLE portfolio_items (
  id SERIAL PRIMARY KEY,
  director_id INTEGER NOT NULL REFERENCES director_profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- PortfolioCategory enum
  image_url TEXT,
  video_url TEXT,
  thumbnail_url TEXT,
  client_name TEXT,
  year INTEGER,
  sort_order INTEGER DEFAULT 0,
  featured BOOLEAN DEFAULT FALSE,
  
  -- Metadata fields
  creative_intent TEXT, -- 150 chars max
  technical_approach TEXT, -- 150 chars max
  client_context TEXT, -- 100 chars max
  director_role TEXT, -- DirectorRole enum
  budget_tier TEXT, -- BudgetTier enum
  production_challenges TEXT, -- 150 chars max
  creative_categories JSONB, -- CreativeCategory[]
  visual_styles JSONB, -- VisualStyleTag[]
  
  -- Admin fields
  admin_notes TEXT,
  admin_tags JSONB, -- string[]
  admin_edits JSONB, -- {timestamp, fieldName, oldValue, newValue, adminId}[]
  flagged_for_review BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

### Projects & Briefs

#### `projects`
```sql
CREATE TABLE projects (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES client_profiles(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  -- Main brief fields
  brief TEXT,
  background TEXT,
  business_challenge TEXT,
  campaign_objectives TEXT,
  target_audience TEXT,
  key_insights TEXT,
  campaign_proposition TEXT,
  tone_and_manner TEXT,
  
  -- Technical details
  creative_links JSONB, -- string[]
  deliverables JSONB, -- string[]
  timing TEXT,
  budget_min INTEGER,
  budget_max INTEGER,
  project_type TEXT[], -- array of project types
  location TEXT,
  build_required BOOLEAN DEFAULT FALSE,
  prelight_days INTEGER,
  full_production_bid BOOLEAN DEFAULT FALSE,
  
  -- Project tracking
  measurement_criteria TEXT,
  additional_considerations TEXT,
  award_date TIMESTAMP,
  deadline TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- ProjectStatus enum
  admin_feedback TEXT
);
```

#### `project_documents`
```sql
CREATE TABLE project_documents (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT NOT NULL, -- MIME type
  document_type TEXT NOT NULL, -- DocumentType enum
  description TEXT,
  uploaded_at TIMESTAMP DEFAULT NOW() NOT NULL,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  text_content TEXT -- Extracted text for AI processing
);
```

#### `project_tags`
```sql
CREATE TABLE project_tags (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  tag_id INTEGER NOT NULL REFERENCES tags(id)
);
```

#### `project_metrics`
```sql
CREATE TABLE project_metrics (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  
  -- Timeline metrics
  brief_submission_date TIMESTAMP,
  ai_matching_date TIMESTAMP,
  admin_review_date TIMESTAMP,
  client_shortlist_date TIMESTAMP,
  treatments_received_date TIMESTAMP,
  winner_selected_date TIMESTAMP,
  project_completed_date TIMESTAMP,
  
  -- Process metrics
  total_directors_matched INTEGER,
  total_directors_interested INTEGER,
  total_directors_shortlisted INTEGER,
  total_treatments_submitted INTEGER,
  
  -- Outcome metrics
  client_satisfaction_score INTEGER, -- 1-10 rating
  director_satisfaction_score INTEGER, -- 1-10 rating
  project_success_notes TEXT,
  
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

### Tagging System

#### `tags`
```sql
CREATE TABLE tags (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  type TEXT NOT NULL -- "self" or "curator"
);
```

#### `director_tags`
```sql
CREATE TABLE director_tags (
  id SERIAL PRIMARY KEY,
  director_id INTEGER NOT NULL REFERENCES director_profiles(id),
  tag_id INTEGER NOT NULL REFERENCES tags(id)
);
```

### Music & AI Matching

#### `director_music_preferences`
```sql
CREATE TABLE director_music_preferences (
  id SERIAL PRIMARY KEY,
  director_id INTEGER NOT NULL REFERENCES director_profiles(id),
  spotify_playlist_id TEXT,
  playlist_name TEXT,
  track_count INTEGER,
  personality_analysis JSONB, -- AI-generated personality insights
  music_genres JSONB, -- string[] of genres
  mood_tags JSONB, -- string[] of mood descriptors
  energy_level REAL, -- 0.0 to 1.0
  valence REAL, -- 0.0 to 1.0 (negativity to positivity)
  danceability REAL, -- 0.0 to 1.0
  instrumentalness REAL, -- 0.0 to 1.0
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

#### `ai_matching_results`
```sql
CREATE TABLE ai_matching_results (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  director_id INTEGER NOT NULL REFERENCES director_profiles(id),
  match_score REAL NOT NULL, -- 0.0 to 1.0
  confidence_level REAL NOT NULL, -- 0.0 to 1.0
  reasoning JSONB, -- AI explanation of the match
  match_factors JSONB, -- Breakdown of scoring factors
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

### Communication

#### `messages`
```sql
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(id),
  recipient_id INTEGER NOT NULL REFERENCES users(id),
  project_id INTEGER REFERENCES projects(id),
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text', -- text, file, system
  attachment_url TEXT,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  
  -- Admin moderation
  flagged BOOLEAN DEFAULT FALSE,
  admin_reviewed BOOLEAN DEFAULT FALSE,
  admin_notes TEXT
);
```

### System Configuration

#### `system_settings`
```sql
CREATE TABLE system_settings (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

## Enums and Types

### User Management
- **UserRole**: `"director" | "client" | "admin" | "team_member"`
- **UserStatus**: `"active" | "inactive" | "suspended" | "archived"`

### Portfolio & Content
- **PortfolioCategory**: `"features" | "commercials" | "music_videos" | "short_films" | "documentaries" | "social" | "stills" | "press" | "other"`
- **DirectorRole**: `"director_only" | "director_dp" | "director_editor" | "full_creative_lead"`
- **BudgetTier**: `"low_budget" | "mid_range" | "high_end" | "premium"`
- **CreativeCategory**: `"narrative" | "documentary" | "comedy" | "beauty" | "automotive" | "lifestyle" | "emotional" | "conceptual" | "action" | "product_focused" | "dialogue_driven" | "testimonial" | "other"`
- **VisualStyleTag**: `"cinematic" | "raw_authentic" | "stylized" | "minimalist" | "vibrant" | "moody" | "futuristic" | "vintage" | "high_contrast" | "whimsical" | "gritty" | "elegant" | "surreal" | "other"`

### Projects
- **ProjectStatus**: `"draft" | "pending_review" | "matching" | "availability_check" | "shortlisting" | "selection" | "completed" | "cancelled"`
- **DocumentType**: `"brief" | "creative_deck" | "moodboard" | "schedule" | "nda" | "reference" | "other"`

## JSONB Fields Summary

### Arrays
- `portfolio_urls` (director_profiles): `string[]`
- `passports` (director_profiles): `string[]`
- `previous_work` (companies): `string[]`
- `creative_links` (projects): `string[]`
- `deliverables` (projects): `string[]`
- `creative_categories` (portfolio_items): `CreativeCategory[]`
- `visual_styles` (portfolio_items): `VisualStyleTag[]`
- `admin_tags` (portfolio_items): `string[]`
- `music_genres` (director_music_preferences): `string[]`
- `mood_tags` (director_music_preferences): `string[]`

### Complex Objects
- `visa_details` (director_profiles): `{country: string, type: string, expiration: string}[]`
- `admin_edits` (portfolio_items): `{timestamp: string, fieldName: string, oldValue: string, newValue: string, adminId: number}[]`
- `personality_analysis` (director_music_preferences): AI-generated personality insights
- `reasoning` (ai_matching_results): AI explanation of the match
- `match_factors` (ai_matching_results): Breakdown of scoring factors
- `value` (system_settings): Any configuration data

## Key Relationships

1. **Users** → **Profiles**: One-to-one relationship between users and their role-specific profiles
2. **Companies** → **Clients**: Many-to-many through company_members table
3. **Directors** → **Portfolio**: One-to-many relationship for portfolio items
4. **Projects** → **Documents**: One-to-many for file uploads
5. **Projects** → **Metrics**: One-to-one for tracking data
6. **Tags** → **Directors/Projects**: Many-to-many through junction tables
7. **Music** → **Directors**: One-to-many for playlist analysis
8. **AI Matching**: Links projects and directors with scoring data

This schema supports the full Distinkt.co platform functionality including user management, project creation, director matching, portfolio management, and AI-powered recommendations.