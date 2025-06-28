# Distinkt.co Database Schema & ERD Documentation

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    %% Authentication & User Management
    sessions {
        varchar sid PK
        jsonb sess
        timestamp expire
    }
    
    replit_users {
        varchar id PK
        varchar email UNIQUE
        varchar first_name
        varchar last_name
        varchar profile_image_url
        text role
        timestamp created_at
        timestamp updated_at
    }
    
    provider_users {
        serial id PK
        text provider
        text provider_id
        varchar email
        varchar first_name
        varchar last_name
        varchar profile_image_url
        text role
        timestamp created_at
        timestamp updated_at
    }
    
    users {
        serial id PK
        text email UNIQUE
        text password
        text role
        text name
        timestamp created_at
        text profile_image_url
        boolean verified
        text status
    }
    
    password_reset_tokens {
        serial id PK
        integer user_id FK
        text token UNIQUE
        timestamp expires_at
        boolean used
        timestamp created_at
    }

    %% Core Profiles
    director_profiles {
        serial id PK
        integer user_id FK
        text bio
        text location
        text website
        boolean available_for_work
        text experience_level
        jsonb portfolio_urls
        text reel_url
        text reel_thumbnail_url
        text photo_url
        text gender
        text nationality
        text territories
        integer day_rate
        jsonb passports
        text instagram_url
        text snapchat_url
        text phone_number
        text immigration_status
        boolean agreement_accepted
        timestamp agreement_accepted_date
        boolean agreement_accepted_by_admin
        text agreement_version
        timestamp last_agreement_reminder_sent
        text signature_request_id
        text signature_url
        text signature_status
        timestamp signature_completed_at
        text spotify_username
        boolean allow_playlist_analysis
        boolean spotify_connected
        text spotify_access_token
        text spotify_refresh_token
        timestamp spotify_token_expiry
        text press_content
        text extended_bio
        text contact_info
        jsonb visa_details
        text work_restrictions
    }
    
    client_profiles {
        serial id PK
        integer user_id FK
        integer company_id FK
        text company_name
        text industry
        text website
        text company_size
        boolean use_company_resources
        text cell_phone
        text business_phone
        boolean agreement_accepted
        timestamp agreement_accepted_date
        text signature_request_id
        text signature_url
        timestamp signature_completed_at
        text signature_status
    }
    
    companies {
        serial id PK
        text name
        text client_type
        text industry
        text website
        text company_size
        text logo
        timestamp created_at
        timestamp updated_at
        text brand_history
        text brand_guidelines
        text style_guide
        jsonb previous_work
        integer created_by FK
    }
    
    company_members {
        serial id PK
        integer user_id FK
        integer company_id FK
        text role
        timestamp joined_at
        integer invited_by FK
    }

    %% Projects & Documents
    projects {
        serial id PK
        integer client_id FK
        text title
        text description
        text brief
        text background
        text business_challenge
        text campaign_objectives
        text target_audience
        text key_insights
        text campaign_proposition
        text tone_and_manner
        text creative_direction
        jsonb creative_links
        jsonb deliverables
        text timing
        integer budget_min
        integer budget_max
        text[] project_type
        text location
        boolean build_required
        integer prelight_days
        boolean full_production_bid
        text measurement_criteria
        text additional_considerations
        timestamp award_date
        timestamp deadline
        timestamp created_at
        text status
        text admin_feedback
        integer extracted_budget_min
        integer extracted_budget_max
        date extracted_deadline
        text extracted_project_type
    }
    
    project_documents {
        serial id PK
        integer project_id FK
        text file_name
        text file_path
        integer file_size
        text file_type
        text document_type
        text description
        timestamp uploaded_at
        integer uploaded_by FK
        text text_content
        jsonb ai_extracted_data
        numeric extraction_confidence
        jsonb benchmark_data
        text processing_status
        jsonb extracted_images
        timestamp processing_started_at
        timestamp processing_completed_at
        text[] raw_tag_insights
    }

    %% Tags & Categorization
    tags {
        serial id PK
        text name UNIQUE
        text category
        text type
    }
    
    director_tags {
        serial id PK
        integer director_id FK
        integer tag_id FK
    }
    
    project_tags {
        serial id PK
        integer project_id FK
        integer tag_id FK
    }

    %% Portfolio & Creative Content
    portfolio_items {
        serial id PK
        integer director_id FK
        text title
        text description
        text category
        text client_name
        text agency_name
        integer year
        text video_url
        text thumbnail_url
        text vimeo_id
        text youtube_id
        jsonb visual_style_tags
        jsonb creative_category_tags
        text role
        text budget_tier
        boolean featured
        integer display_order
        timestamp created_at
        timestamp updated_at
    }
    
    music_preferences {
        serial id PK
        integer director_id FK
        jsonb top_artists
        jsonb top_tracks
        jsonb audio_features
        jsonb genre_preferences
        text spotify_playlist_id
        timestamp last_updated
        integer analysis_version
        jsonb ai_analysis_results
    }

    %% Matching & Analytics
    ai_extraction_analytics {
        serial id PK
        integer project_id FK
        integer extraction_time_ms
        integer fields_extracted
        jsonb confidence_scores
        jsonb user_modifications
        text document_type
        integer document_size_bytes
        text processing_model
        jsonb error_details
        boolean benchmark_data_generated
        integer scope_warnings_triggered
        integer value_optimizations_count
        real similarity_score
        timestamp created_at
    }
    
    performance_cache {
        serial id PK
        text cache_key UNIQUE
        jsonb cache_data
        text document_hash
        timestamp expires_at
        integer hit_count
        timestamp created_at
        timestamp updated_at
    }
    
    matching_analytics {
        serial id PK
        integer project_id FK
        integer director_id FK
        real compatibility_score
        jsonb matching_factors
        boolean selected_for_shortlist
        text client_feedback
        text director_response
        text final_outcome
        timestamp created_at
    }
    
    ai_matching_configurations {
        serial id PK
        integer project_id FK
        integer batch_size
        numeric min_match_score
        numeric day_rate_variance
        integer max_batches
        integer current_batch
        integer total_processed
        integer total_matched
        text status
        timestamp created_at
        timestamp updated_at
        integer created_by FK
    }
    
    ai_matching_results {
        serial id PK
        integer configuration_id FK
        integer project_id FK
        integer director_id FK
        integer batch_number
        numeric match_score
        text confidence_level
        text reasoning
        jsonb match_factors
        integer processing_time_ms
        timestamp created_at
    }

    %% Availability & Workflow
    availability_checks {
        serial id PK
        integer project_id FK
        integer director_id FK
        text role
        text status
        timestamp request_sent_at
        timestamp response_received_at
        text message
        text director_response
        timestamp created_at
        timestamp updated_at
        boolean has_calendar_conflict
        jsonb conflict_dates
        timestamp response_deadline
        integer reminders_sent
        timestamp last_reminder_sent
    }
    
    director_project_interests {
        serial id PK
        integer project_id FK
        integer director_id FK
        text availability_status
        text interest_status
        timestamp response_date
        timestamp invitation_sent_date
        timestamp follow_up_sent_date
        timestamp created_at
        date available_from
        date available_to
        text additional_notes
    }
    
    shortlists {
        serial id PK
        integer project_id FK
        integer director_id FK
        real match_score
        boolean selected
        timestamp created_at
        timestamp notification_sent_date
        boolean commitment_confirmed
        timestamp commitment_date
        timestamp treatment_deadline
        boolean treatment_submitted
        timestamp treatment_submission_date
        text treatment_feedback
        real client_rating
        text client_notes
        boolean finalist
        boolean winner
        timestamp selection_date
        text selection_notes
    }

    %% Director Questionnaire System
    director_creative_styles {
        serial id PK
        integer director_id FK
        jsonb visual_styles
        jsonb influencing_directors
        jsonb influence_aspects
    }
    
    director_project_preferences {
        serial id PK
        integer director_id FK
        jsonb project_type_rankings
        jsonb project_types_avoid
        jsonb production_scenarios
    }
    
    director_working_styles {
        serial id PK
        integer director_id FK
        text directing_style
        text talent_approach
        text client_collaboration
    }
    
    director_career_goals {
        serial id PK
        integer director_id FK
        jsonb primary_goals
        jsonb brand_categories
        jsonb collaboration_interests
        jsonb skill_development_areas
        text five_year_vision
    }
    
    director_questionnaire_responses {
        serial id PK
        integer director_id FK
        jsonb responses
        text completion_status
        timestamp started_at
        timestamp completed_at
        timestamp updated_at
    }

    %% Messages & Notifications
    messages {
        serial id PK
        integer sender_id FK
        integer recipient_id FK
        text subject
        text content
        boolean read
        timestamp sent_at
        integer thread_id
        text message_type
        integer project_id FK
    }
    
    notifications {
        serial id PK
        integer user_id FK
        text type
        text title
        text message
        jsonb data
        boolean read
        timestamp created_at
        timestamp read_at
    }

    %% System Configuration
    system_settings {
        serial id PK
        text key UNIQUE
        jsonb value
        timestamp created_at
        timestamp updated_at
    }

    %% Relationships
    users ||--o{ director_profiles : "has"
    users ||--o{ client_profiles : "has"
    users ||--o{ company_members : "belongs_to"
    users ||--o{ projects : "creates"
    users ||--o{ project_documents : "uploads"
    users ||--o{ messages : "sends"
    users ||--o{ messages : "receives"
    users ||--o{ notifications : "receives"
    users ||--o{ password_reset_tokens : "has"
    users ||--o{ companies : "creates"
    
    companies ||--o{ client_profiles : "associated_with"
    companies ||--o{ company_members : "has"
    
    director_profiles ||--o{ portfolio_items : "has"
    director_profiles ||--o{ director_tags : "has"
    director_profiles ||--o{ music_preferences : "has"
    director_profiles ||--o{ availability_checks : "receives"
    director_profiles ||--o{ director_project_interests : "has"
    director_profiles ||--o{ shortlists : "appears_on"
    director_profiles ||--o{ matching_analytics : "analyzed"
    director_profiles ||--o{ ai_matching_results : "matched"
    director_profiles ||--o{ director_creative_styles : "has"
    director_profiles ||--o{ director_project_preferences : "has"
    director_profiles ||--o{ director_working_styles : "has"
    director_profiles ||--o{ director_career_goals : "has"
    director_profiles ||--o{ director_questionnaire_responses : "completes"
    
    client_profiles ||--o{ projects : "creates"
    
    projects ||--o{ project_documents : "has"
    projects ||--o{ project_tags : "has"
    projects ||--o{ availability_checks : "requests"
    projects ||--o{ director_project_interests : "generates"
    projects ||--o{ shortlists : "has"
    projects ||--o{ matching_analytics : "analyzed"
    projects ||--o{ ai_matching_configurations : "configured"
    projects ||--o{ ai_matching_results : "matched"
    projects ||--o{ ai_extraction_analytics : "analyzed"
    projects ||--o{ messages : "relates_to"
    
    tags ||--o{ director_tags : "applied_to"
    tags ||--o{ project_tags : "applied_to"
    
    ai_matching_configurations ||--o{ ai_matching_results : "generates"
```

## Database Schema Summary

### Core Tables: 25 Primary Entities

#### 1. Authentication & User Management (5 tables)
- **sessions**: Replit Auth session storage
- **replit_users**: Replit-authenticated users
- **provider_users**: OAuth provider users (Google, Apple)
- **users**: Core user accounts with email/password
- **password_reset_tokens**: Password reset functionality

#### 2. User Profiles & Company Management (4 tables)
- **director_profiles**: Comprehensive director information including Spotify integration, visa details, electronic signatures
- **client_profiles**: Client information with company association and electronic signatures  
- **companies**: Company/brand information with detailed brand guidelines
- **company_members**: User-company relationship management

#### 3. Project Management & AI Processing (3 tables)
- **projects**: Creative briefs with comprehensive project details and AI-extracted fields
- **project_documents**: File uploads with AI text extraction and processing status
- **ai_extraction_analytics**: Performance tracking for AI brief analysis (Phase 4)

#### 4. Creative Content & Portfolio (2 tables)
- **portfolio_items**: Director work samples with categorization and visual style tags
- **music_preferences**: Spotify integration for music-based director matching

#### 5. Tagging & Categorization System (3 tables)
- **tags**: Master tag repository with categories and types
- **director_tags**: Director-tag relationships
- **project_tags**: Project-tag relationships

#### 6. AI Matching & Analytics (4 tables)
- **matching_analytics**: Director-project compatibility scoring
- **ai_matching_configurations**: Tiered AI matching batch configurations
- **ai_matching_results**: Detailed AI matching results per batch
- **performance_cache**: Caching layer for optimization

#### 7. Workflow & Availability Management (3 tables)
- **availability_checks**: Director availability verification workflow
- **director_project_interests**: Director interest and availability tracking
- **shortlists**: Project shortlist management with treatment tracking

#### 8. Director Questionnaire System (5 tables)
- **director_creative_styles**: Visual styles and creative influences
- **director_project_preferences**: Project type preferences and avoidances
- **director_working_styles**: Directing approach and collaboration style
- **director_career_goals**: Career objectives and brand interests
- **director_questionnaire_responses**: Complete questionnaire data storage

#### 9. Communication & System (3 tables)
- **messages**: Internal messaging system
- **notifications**: User notification management
- **system_settings**: Platform configuration storage

## Key Features & Capabilities

### 1. Multi-Authentication Support
- Replit Auth integration
- OAuth providers (Google, Apple)
- Traditional email/password
- Electronic signature integration (Dropbox Sign)

### 2. Advanced AI Processing
- Document text extraction and analysis
- AI-powered brief field extraction
- Performance analytics and caching
- Tiered AI matching with batch processing
- Confidence scoring and user modification tracking

### 3. Comprehensive Director Profiling
- Portfolio management with categorization
- Spotify music preference integration
- Detailed questionnaire system
- Visa and work authorization tracking
- Electronic agreement management

### 4. Sophisticated Project Workflow
- Multi-stage project status tracking
- Availability checking with calendar conflict detection
- Interest confirmation and follow-up management
- Shortlist creation with treatment submission
- Client selection and feedback collection

### 5. Intelligent Matching System
- AI-powered compatibility scoring
- Multiple matching factor analysis
- Batch processing for scalability
- Performance optimization with caching
- Analytics for continuous improvement

### 6. Enterprise Features
- Company and team management
- Role-based access control
- Comprehensive audit trails
- System configuration management
- Performance monitoring and analytics

## Recent Schema Evolution

The database has evolved significantly with:
- **Enhanced AI processing capabilities** for document analysis
- **Tiered AI matching system** for scalable director matching
- **Comprehensive questionnaire system** for better director profiling
- **Advanced workflow management** for availability and selection processes
- **Performance optimization** with caching and analytics
- **Electronic signature integration** for legal compliance
- **Multi-authentication support** for flexible user onboarding

This schema supports a fully-featured talent matchmaking platform with enterprise-grade capabilities for AI-powered creative project management.