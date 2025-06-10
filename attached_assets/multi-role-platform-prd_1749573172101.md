# Product Requirements Document: Multi-Role Creative Platform Expansion

## Executive Summary
Expand Distinkt.co from a director-only platform to support multiple creative roles (photographers, editors, and potentially creators) using a conservative, additive approach that preserves all existing functionality.

## Table of Contents
1. [Database Schema Changes](#database-schema-changes)
2. [API Endpoints Structure](#api-endpoints-structure)
3. [Implementation Examples](#implementation-examples)
4. [Phase 4: Unified Features](#phase-4-unified-features)
5. [Test Plan](#test-plan)
6. [Staged Rollout & Verification](#staged-rollout--verification)

---

## Database Schema Changes

### New Tables for Photographer Role

```sql
-- Photographer profile table
CREATE TABLE photographer_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) UNIQUE NOT NULL,
    bio TEXT,
    location TEXT,
    website TEXT,
    available_for_work BOOLEAN DEFAULT true,
    experience_level TEXT CHECK (experience_level IN ('emerging', 'mid-level', 'established', 'veteran')),
    portfolio_urls JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    
    -- Photographer-specific fields
    specialty TEXT[] DEFAULT '{}', -- ['fashion', 'commercial', 'portrait', 'product', 'editorial']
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
    signature_status TEXT,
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

-- Photographer portfolio items
CREATE TABLE photographer_portfolio_items (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT, -- 'fashion', 'commercial', 'editorial', etc.
    client_name TEXT,
    agency_name TEXT,
    year INTEGER,
    
    -- Media fields for photos
    media_type TEXT DEFAULT 'image', -- 'image', 'gallery', 'video'
    media_urls JSONB NOT NULL, -- {primary: url, thumbnail: url, gallery: [urls]}
    platform TEXT, -- 'cloudinary', 'instagram', 'behance'
    platform_id TEXT,
    
    -- Categorization
    style_tags JSONB DEFAULT '[]'::jsonb,
    category_tags JSONB DEFAULT '[]'::jsonb,
    shooting_conditions TEXT[], -- ['studio', 'outdoor', 'underwater', 'aerial']
    
    -- Professional details
    role TEXT DEFAULT 'primary photographer',
    team_credits JSONB DEFAULT '{}'::jsonb, -- {stylist: "Name", makeup: "Name"}
    budget_tier TEXT,
    usage_rights TEXT,
    
    featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Photographer tags
CREATE TABLE photographer_tags (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(photographer_id, tag_id)
);

-- Photographer questionnaire responses
CREATE TABLE photographer_questionnaire_responses (
    id SERIAL PRIMARY KEY,
    photographer_id INTEGER REFERENCES photographer_profiles(id) ON DELETE CASCADE,
    questionnaire_type TEXT NOT NULL,
    responses JSONB NOT NULL,
    completion_status TEXT DEFAULT 'incomplete',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### New Tables for Editor Role

```sql
-- Editor profile table
CREATE TABLE editor_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) UNIQUE NOT NULL,
    bio TEXT,
    location TEXT,
    website TEXT,
    available_for_work BOOLEAN DEFAULT true,
    experience_level TEXT CHECK (experience_level IN ('emerging', 'mid-level', 'established', 'veteran')),
    portfolio_urls JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    
    -- Editor-specific fields
    software_proficiency JSONB DEFAULT '{}'::jsonb, -- {premiere: "expert", resolve: "intermediate"}
    editing_style TEXT,
    specialties TEXT[] DEFAULT '{}', -- ['narrative', 'commercial', 'music_video', 'documentary']
    color_grading_capable BOOLEAN DEFAULT false,
    motion_graphics_capable BOOLEAN DEFAULT false,
    sound_design_capable BOOLEAN DEFAULT false,
    hardware_setup TEXT,
    remote_capable BOOLEAN DEFAULT true,
    
    -- Common professional fields (same as photographer)
    gender TEXT,
    nationality TEXT,
    territories TEXT,
    day_rate INTEGER,
    passports JSONB DEFAULT '[]'::jsonb,
    instagram_url TEXT,
    phone_number TEXT,
    immigration_status TEXT,
    
    -- Agreement fields (same as photographer)
    agreement_accepted BOOLEAN DEFAULT false,
    agreement_accepted_date TIMESTAMP,
    signature_request_id TEXT,
    signature_url TEXT,
    signature_status TEXT,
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

-- Editor portfolio items
CREATE TABLE editor_portfolio_items (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER REFERENCES editor_profiles(id) ON DELETE CASCADE,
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
    project_type TEXT, -- 'commercial', 'feature', 'short', 'music_video'
    duration_seconds INTEGER,
    director_name TEXT,
    role TEXT DEFAULT 'editor', -- 'editor', 'assistant_editor', 'colorist'
    software_used TEXT[],
    
    -- Categorization
    style_tags JSONB DEFAULT '[]'::jsonb,
    category_tags JSONB DEFAULT '[]'::jsonb,
    
    featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Editor tags
CREATE TABLE editor_tags (
    id SERIAL PRIMARY KEY,
    editor_id INTEGER REFERENCES editor_profiles(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    UNIQUE(editor_id, tag_id)
);
```

### Extended Tables for Multi-Role Support

```sql
-- Extend existing tables with role support
ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'director';
ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS creative_profile_type TEXT DEFAULT 'director';
ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS creative_profile_id INTEGER;

ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'director';
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'director';
ALTER TABLE matching_analytics ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'director';
ALTER TABLE ai_matching_results ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'director';

-- New table for project role requirements
CREATE TABLE project_role_requirements (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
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

-- Generic availability for any role
CREATE TABLE creative_availability_checks (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id),
    role TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    request_sent_at TIMESTAMP,
    response_received_at TIMESTAMP,
    message TEXT,
    creative_response TEXT,
    has_calendar_conflict BOOLEAN DEFAULT false,
    conflict_dates JSONB,
    response_deadline TIMESTAMP,
    reminders_sent INTEGER DEFAULT 0,
    last_reminder_sent TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Unified Views for Phase 4

```sql
-- Comprehensive creative profiles view
CREATE VIEW all_creative_profiles AS
SELECT 
    u.id as user_id,
    u.email,
    u.first_name,
    u.last_name,
    'director' as role,
    d.id as profile_id,
    d.bio,
    d.location,
    d.website,
    d.available_for_work,
    d.experience_level,
    d.portfolio_urls,
    d.photo_url,
    d.day_rate,
    d.territories,
    d.gender,
    d.nationality,
    d.created_at,
    d.updated_at,
    -- Director-specific fields as JSONB
    jsonb_build_object(
        'reel_url', d.reel_url,
        'spotify_connected', d.spotify_connected
    ) as role_specific_data
FROM users u
INNER JOIN director_profiles d ON u.id = d.user_id
UNION ALL
SELECT 
    u.id as user_id,
    u.email,
    u.first_name,
    u.last_name,
    'photographer' as role,
    p.id as profile_id,
    p.bio,
    p.location,
    p.website,
    p.available_for_work,
    p.experience_level,
    p.portfolio_urls,
    p.photo_url,
    p.day_rate,
    p.territories,
    p.gender,
    p.nationality,
    p.created_at,
    p.updated_at,
    jsonb_build_object(
        'specialty', p.specialty,
        'studio_access', p.studio_access,
        'equipment_list', p.equipment_list
    ) as role_specific_data
FROM users u
INNER JOIN photographer_profiles p ON u.id = p.user_id
UNION ALL
SELECT 
    u.id as user_id,
    u.email,
    u.first_name,
    u.last_name,
    'editor' as role,
    e.id as profile_id,
    e.bio,
    e.location,
    e.website,
    e.available_for_work,
    e.experience_level,
    e.portfolio_urls,
    e.photo_url,
    e.day_rate,
    e.territories,
    e.gender,
    e.nationality,
    e.created_at,
    e.updated_at,
    jsonb_build_object(
        'software_proficiency', e.software_proficiency,
        'editing_style', e.editing_style,
        'color_grading_capable', e.color_grading_capable
    ) as role_specific_data
FROM users u
INNER JOIN editor_profiles e ON u.id = e.user_id;

-- Portfolio view across all roles
CREATE VIEW all_portfolio_items AS
SELECT 
    'director' as role,
    d.user_id,
    p.id,
    p.title,
    p.description,
    p.category,
    p.client_name,
    p.agency_name,
    p.year,
    p.video_url as media_url,
    p.thumbnail_url,
    'video' as media_type,
    p.featured,
    p.display_order,
    p.created_at
FROM portfolio_items p
INNER JOIN director_profiles d ON p.director_id = d.id
UNION ALL
SELECT 
    'photographer' as role,
    ph.user_id,
    p.id,
    p.title,
    p.description,
    p.category,
    p.client_name,
    p.agency_name,
    p.year,
    p.media_urls->>'primary' as media_url,
    p.media_urls->>'thumbnail' as thumbnail_url,
    p.media_type,
    p.featured,
    p.display_order,
    p.created_at
FROM photographer_portfolio_items p
INNER JOIN photographer_profiles ph ON p.photographer_id = ph.id
UNION ALL
SELECT 
    'editor' as role,
    e.user_id,
    p.id,
    p.title,
    p.description,
    p.category,
    p.client_name,
    p.agency_name,
    p.year,
    p.video_url as media_url,
    p.thumbnail_url,
    'video' as media_type,
    p.featured,
    p.display_order,
    p.created_at
FROM editor_portfolio_items p
INNER JOIN editor_profiles e ON p.editor_id = e.id;
```

---

## API Endpoints Structure

### Base Routes Organization

```javascript
// server/routes/index.js
const express = require('express');
const router = express.Router();

// Existing director routes (unchanged)
router.use('/api/directors', require('./directors'));
router.use('/api/director-profiles', require('./director-profiles'));

// New role-specific routes
router.use('/api/photographers', require('./photographers'));
router.use('/api/photographer-profiles', require('./photographer-profiles'));
router.use('/api/editors', require('./editors'));
router.use('/api/editor-profiles', require('./editor-profiles'));

// Unified routes (Phase 4)
router.use('/api/creatives', require('./creatives'));
router.use('/api/search', require('./unified-search'));
router.use('/api/analytics', require('./unified-analytics'));

module.exports = router;
```

### Photographer Endpoints

```javascript
// server/routes/photographers.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const db = require('../db');

// Get photographer profile
router.get('/profile/:userId', authenticate, async (req, res) => {
    try {
        const profile = await db.query(`
            SELECT p.*, u.email, u.first_name, u.last_name
            FROM photographer_profiles p
            JOIN users u ON p.user_id = u.id
            WHERE p.user_id = $1
        `, [req.params.userId]);
        
        if (!profile.rows[0]) {
            return res.status(404).json({ error: 'Profile not found' });
        }
        
        res.json(profile.rows[0]);
    } catch (error) {
        console.error('Error fetching photographer profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create/Update photographer profile
router.post('/profile', authenticate, async (req, res) => {
    const client = await db.getClient();
    try {
        await client.query('BEGIN');
        
        const {
            bio, location, website, available_for_work,
            experience_level, portfolio_urls, photo_url,
            specialty, equipment_list, studio_access,
            studio_location, portfolio_website, publication_credits,
            shooting_style, post_production_capable,
            day_rate, territories, gender, nationality
        } = req.body;
        
        // Check if profile exists
        const existing = await client.query(
            'SELECT id FROM photographer_profiles WHERE user_id = $1',
            [req.user.id]
        );
        
        let profile;
        if (existing.rows[0]) {
            // Update existing profile
            profile = await client.query(`
                UPDATE photographer_profiles SET
                    bio = $2,
                    location = $3,
                    website = $4,
                    available_for_work = $5,
                    experience_level = $6,
                    portfolio_urls = $7,
                    photo_url = $8,
                    specialty = $9,
                    equipment_list = $10,
                    studio_access = $11,
                    studio_location = $12,
                    portfolio_website = $13,
                    publication_credits = $14,
                    shooting_style = $15,
                    post_production_capable = $16,
                    day_rate = $17,
                    territories = $18,
                    gender = $19,
                    nationality = $20,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = $1
                RETURNING *
            `, [
                req.user.id, bio, location, website, available_for_work,
                experience_level, portfolio_urls, photo_url, specialty,
                equipment_list, studio_access, studio_location,
                portfolio_website, publication_credits, shooting_style,
                post_production_capable, day_rate, territories, gender, nationality
            ]);
        } else {
            // Create new profile
            profile = await client.query(`
                INSERT INTO photographer_profiles (
                    user_id, bio, location, website, available_for_work,
                    experience_level, portfolio_urls, photo_url, specialty,
                    equipment_list, studio_access, studio_location,
                    portfolio_website, publication_credits, shooting_style,
                    post_production_capable, day_rate, territories, gender, nationality
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
                RETURNING *
            `, [
                req.user.id, bio, location, website, available_for_work,
                experience_level, portfolio_urls, photo_url, specialty,
                equipment_list, studio_access, studio_location,
                portfolio_website, publication_credits, shooting_style,
                post_production_capable, day_rate, territories, gender, nationality
            ]);
        }
        
        await client.query('COMMIT');
        res.json(profile.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error saving photographer profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    } finally {
        client.release();
    }
});

// Get photographer portfolio
router.get('/portfolio/:photographerId', async (req, res) => {
    try {
        const portfolio = await db.query(`
            SELECT * FROM photographer_portfolio_items
            WHERE photographer_id = $1
            ORDER BY display_order ASC, created_at DESC
        `, [req.params.photographerId]);
        
        res.json(portfolio.rows);
    } catch (error) {
        console.error('Error fetching portfolio:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add portfolio item
router.post('/portfolio', authenticate, async (req, res) => {
    try {
        // First get photographer profile id
        const profile = await db.query(
            'SELECT id FROM photographer_profiles WHERE user_id = $1',
            [req.user.id]
        );
        
        if (!profile.rows[0]) {
            return res.status(404).json({ error: 'Photographer profile not found' });
        }
        
        const {
            title, description, category, client_name,
            agency_name, year, media_type, media_urls,
            platform, platform_id, style_tags, category_tags,
            shooting_conditions, role, team_credits,
            budget_tier, usage_rights, featured, display_order
        } = req.body;
        
        const item = await db.query(`
            INSERT INTO photographer_portfolio_items (
                photographer_id, title, description, category,
                client_name, agency_name, year, media_type,
                media_urls, platform, platform_id, style_tags,
                category_tags, shooting_conditions, role,
                team_credits, budget_tier, usage_rights,
                featured, display_order
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
            RETURNING *
        `, [
            profile.rows[0].id, title, description, category,
            client_name, agency_name, year, media_type,
            media_urls, platform, platform_id, style_tags,
            category_tags, shooting_conditions, role,
            team_credits, budget_tier, usage_rights,
            featured, display_order
        ]);
        
        res.json(item.rows[0]);
    } catch (error) {
        console.error('Error adding portfolio item:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Search photographers
router.get('/search', async (req, res) => {
    try {
        const {
            location, specialty, available,
            min_rate, max_rate, experience_level,
            tags, page = 1, limit = 20
        } = req.query;
        
        let query = `
            SELECT DISTINCT
                p.*,
                u.first_name,
                u.last_name,
                u.email,
                COUNT(DISTINCT pi.id) as portfolio_count,
                array_agg(DISTINCT t.name) as tag_names
            FROM photographer_profiles p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN photographer_portfolio_items pi ON pi.photographer_id = p.id
            LEFT JOIN photographer_tags pt ON pt.photographer_id = p.id
            LEFT JOIN tags t ON pt.tag_id = t.id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 0;
        
        if (location) {
            params.push(location);
            query += ` AND p.location ILIKE $${++paramCount}`;
        }
        
        if (specialty) {
            params.push(specialty);
            query += ` AND $${++paramCount} = ANY(p.specialty)`;
        }
        
        if (available === 'true') {
            query += ` AND p.available_for_work = true`;
        }
        
        if (min_rate) {
            params.push(min_rate);
            query += ` AND p.day_rate >= $${++paramCount}`;
        }
        
        if (max_rate) {
            params.push(max_rate);
            query += ` AND p.day_rate <= $${++paramCount}`;
        }
        
        if (experience_level) {
            params.push(experience_level);
            query += ` AND p.experience_level = $${++paramCount}`;
        }
        
        if (tags) {
            const tagArray = Array.isArray(tags) ? tags : [tags];
            params.push(tagArray);
            query += ` AND t.name = ANY($${++paramCount})`;
        }
        
        query += `
            GROUP BY p.id, u.id
            ORDER BY p.created_at DESC
            LIMIT $${++paramCount} OFFSET $${++paramCount}
        `;
        
        params.push(limit, (page - 1) * limit);
        
        const result = await db.query(query, params);
        
        // Get total count for pagination
        const countQuery = query.replace(
            /SELECT DISTINCT.*FROM/,
            'SELECT COUNT(DISTINCT p.id) FROM'
        ).replace(/GROUP BY.*$/, '');
        
        const countParams = params.slice(0, -2); // Remove limit and offset
        const countResult = await db.query(countQuery, countParams);
        
        res.json({
            photographers: result.rows,
            total: parseInt(countResult.rows[0]?.count || 0),
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(parseInt(countResult.rows[0]?.count || 0) / limit)
        });
    } catch (error) {
        console.error('Error searching photographers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
```

### Editor Endpoints (Similar Structure)

```javascript
// server/routes/editors.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const db = require('../db');

// Similar structure to photographers but with editor-specific fields
router.get('/profile/:userId', authenticate, async (req, res) => {
    try {
        const profile = await db.query(`
            SELECT e.*, u.email, u.first_name, u.last_name
            FROM editor_profiles e
            JOIN users u ON e.user_id = u.id
            WHERE e.user_id = $1
        `, [req.params.userId]);
        
        if (!profile.rows[0]) {
            return res.status(404).json({ error: 'Profile not found' });
        }
        
        res.json(profile.rows[0]);
    } catch (error) {
        console.error('Error fetching editor profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ... Additional editor endpoints following same pattern

module.exports = router;
```

---

## Phase 4: Unified Features

### Unified Search Service

```javascript
// server/services/unifiedSearchService.js
class UnifiedSearchService {
    constructor(db) {
        this.db = db;
    }
    
    async searchAllCreatives(filters) {
        const {
            query, // Text search
            roles = ['director', 'photographer', 'editor'], // Which roles to search
            location,
            available,
            min_rate,
            max_rate,
            tags,
            client, // Has worked with this client
            page = 1,
            limit = 20,
            sort = 'relevance' // 'relevance', 'rate_asc', 'rate_desc', 'experience'
        } = filters;
        
        // Build queries for each role
        const roleQueries = [];
        const roleParams = [];
        let paramOffset = 0;
        
        if (roles.includes('director')) {
            const directorQuery = this.buildDirectorQuery(filters, paramOffset);
            roleQueries.push(directorQuery.query);
            roleParams.push(...directorQuery.params);
            paramOffset += directorQuery.params.length;
        }
        
        if (roles.includes('photographer')) {
            const photographerQuery = this.buildPhotographerQuery(filters, paramOffset);
            roleQueries.push(photographerQuery.query);
            roleParams.push(...photographerQuery.params);
            paramOffset += photographerQuery.params.length;
        }
        
        if (roles.includes('editor')) {
            const editorQuery = this.buildEditorQuery(filters, paramOffset);
            roleQueries.push(editorQuery.query);
            roleParams.push(...editorQuery.params);
        }
        
        // Combine queries with UNION ALL
        const combinedQuery = `
            WITH all_results AS (
                ${roleQueries.join(' UNION ALL ')}
            )
            SELECT * FROM all_results
            ${this.buildOrderByClause(sort)}
            LIMIT $${roleParams.length + 1} OFFSET $${roleParams.length + 2}
        `;
        
        const finalParams = [...roleParams, limit, (page - 1) * limit];
        
        try {
            const results = await this.db.query(combinedQuery, finalParams);
            
            // Get total count
            const countQuery = `
                WITH all_results AS (
                    ${roleQueries.join(' UNION ALL ')}
                )
                SELECT COUNT(*) FROM all_results
            `;
            
            const countResult = await this.db.query(countQuery, roleParams);
            
            return {
                creatives: results.rows,
                total: parseInt(countResult.rows[0].count),
                page,
                limit,
                pages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
                facets: await this.getFacets(filters) // Optional: return available filters
            };
        } catch (error) {
            console.error('Unified search error:', error);
            throw error;
        }
    }
    
    buildDirectorQuery(filters, paramOffset) {
        const params = [];
        let paramCount = paramOffset;
        
        let query = `
            SELECT 
                'director' as role,
                d.id as profile_id,
                d.user_id,
                u.first_name,
                u.last_name,
                u.email,
                d.bio,
                d.location,
                d.day_rate,
                d.available_for_work,
                d.experience_level,
                d.photo_url,
                d.reel_url as primary_media_url,
                d.reel_thumbnail_url as thumbnail_url,
                COUNT(DISTINCT p.id) as portfolio_count,
                array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags,
                COALESCE(
                    ts_rank(
                        to_tsvector('english', COALESCE(d.bio, '') || ' ' || COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')),
                        plainto_tsquery('english', $${++paramCount})
                    ), 0
                ) as search_rank
            FROM director_profiles d
            JOIN users u ON d.user_id = u.id
            LEFT JOIN portfolio_items p ON p.director_id = d.id
            LEFT JOIN director_tags dt ON dt.director_id = d.id
            LEFT JOIN tags t ON dt.tag_id = t.id
            WHERE 1=1
        `;
        
        if (filters.query) {
            params.push(filters.query);
            query += ` AND (
                d.bio ILIKE $${++paramCount} OR 
                u.first_name ILIKE $${paramCount} OR 
                u.last_name ILIKE $${paramCount} OR
                d.location ILIKE $${paramCount}
            )`;
            params.push(`%${filters.query}%`);
        } else {
            params.push(''); // For search_rank
        }
        
        if (filters.location) {
            params.push(`%${filters.location}%`);
            query += ` AND d.location ILIKE $${++paramCount}`;
        }
        
        if (filters.available === 'true') {
            query += ` AND d.available_for_work = true`;
        }
        
        if (filters.min_rate) {
            params.push(filters.min_rate);
            query += ` AND d.day_rate >= $${++paramCount}`;
        }
        
        if (filters.max_rate) {
            params.push(filters.max_rate);
            query += ` AND d.day_rate <= $${++paramCount}`;
        }
        
        if (filters.client) {
            params.push(`%${filters.client}%`);
            query += ` AND EXISTS (
                SELECT 1 FROM portfolio_items pi 
                WHERE pi.director_id = d.id 
                AND pi.client_name ILIKE $${++paramCount}
            )`;
        }
        
        query += ` GROUP BY d.id, u.id`;
        
        return { query, params };
    }
    
    buildPhotographerQuery(filters, paramOffset) {
        // Similar structure but for photographers
        const params = [];
        let paramCount = paramOffset;
        
        let query = `
            SELECT 
                'photographer' as role,
                p.id as profile_id,
                p.user_id,
                u.first_name,
                u.last_name,
                u.email,
                p.bio,
                p.location,
                p.day_rate,
                p.available_for_work,
                p.experience_level,
                p.photo_url,
                p.portfolio_website as primary_media_url,
                p.photo_url as thumbnail_url,
                COUNT(DISTINCT pi.id) as portfolio_count,
                array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) as tags,
                COALESCE(
                    ts_rank(
                        to_tsvector('english', COALESCE(p.bio, '') || ' ' || COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')),
                        plainto_tsquery('english', $${++paramCount})
                    ), 0
                ) as search_rank
            FROM photographer_profiles p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN photographer_portfolio_items pi ON pi.photographer_id = p.id
            LEFT JOIN photographer_tags pt ON pt.photographer_id = p.id
            LEFT JOIN tags t ON pt.tag_id = t.id
            WHERE 1=1
        `;
        
        // Apply same filters as directors...
        // (Implementation similar to buildDirectorQuery)
        
        return { query, params };
    }
    
    buildEditorQuery(filters, paramOffset) {
        // Similar structure but for editors
        // (Implementation similar to buildDirectorQuery)
    }
    
    buildOrderByClause(sort) {
        switch (sort) {
            case 'rate_asc':
                return 'ORDER BY day_rate ASC NULLS LAST';
            case 'rate_desc':
                return 'ORDER BY day_rate DESC NULLS LAST';
            case 'experience':
                return `ORDER BY 
                    CASE experience_level 
                        WHEN 'veteran' THEN 1 
                        WHEN 'established' THEN 2 
                        WHEN 'mid-level' THEN 3 
                        WHEN 'emerging' THEN 4 
                    END`;
            case 'relevance':
            default:
                return 'ORDER BY search_rank DESC, portfolio_count DESC';
        }
    }
    
    async getFacets(filters) {
        // Return available filter options based on current results
        const facets = await Promise.all([
            this.getRoleCounts(filters),
            this.getLocationFacets(filters),
            this.getExperienceLevelFacets(filters),
            this.getRateRangeFacets(filters)
        ]);
        
        return {
            roles: facets[0],
            locations: facets[1],
            experienceLevels: facets[2],
            rateRanges: facets[3]
        };
    }
    
    async getRoleCounts(filters) {
        const query = `
            SELECT 
                role,
                COUNT(*) as count
            FROM (
                SELECT 'director' as role FROM director_profiles
                WHERE available_for_work = true
                UNION ALL
                SELECT 'photographer' as role FROM photographer_profiles
                WHERE available_for_work = true
                UNION ALL
                SELECT 'editor' as role FROM editor_profiles
                WHERE available_for_work = true
            ) as roles
            GROUP BY role
        `;
        
        const result = await this.db.query(query);
        return result.rows;
    }
    
    // Additional facet methods...
}

module.exports = UnifiedSearchService;
```

### Unified API Endpoints

```javascript
// server/routes/creatives.js
const express = require('express');
const router = express.Router();
const UnifiedSearchService = require('../services/unifiedSearchService');
const db = require('../db');

const searchService = new UnifiedSearchService(db);

// Unified search endpoint
router.get('/search', async (req, res) => {
    try {
        const results = await searchService.searchAllCreatives(req.query);
        res.json(results);
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get any creative profile by user ID (auto-detects role)
router.get('/profile/:userId', async (req, res) => {
    try {
        // First determine the user's role
        const roleCheck = await db.query(`
            SELECT 
                CASE 
                    WHEN EXISTS (SELECT 1 FROM director_profiles WHERE user_id = $1) THEN 'director'
                    WHEN EXISTS (SELECT 1 FROM photographer_profiles WHERE user_id = $1) THEN 'photographer'
                    WHEN EXISTS (SELECT 1 FROM editor_profiles WHERE user_id = $1) THEN 'editor'
                    ELSE NULL
                END as role
        `, [req.params.userId]);
        
        const role = roleCheck.rows[0]?.role;
        
        if (!role) {
            return res.status(404).json({ error: 'No creative profile found' });
        }
        
        // Fetch the appropriate profile
        let profile;
        switch (role) {
            case 'director':
                profile = await db.query(
                    'SELECT * FROM director_profiles WHERE user_id = $1',
                    [req.params.userId]
                );
                break;
            case 'photographer':
                profile = await db.query(
                    'SELECT * FROM photographer_profiles WHERE user_id = $1',
                    [req.params.userId]
                );
                break;
            case 'editor':
                profile = await db.query(
                    'SELECT * FROM editor_profiles WHERE user_id = $1',
                    [req.params.userId]
                );
                break;
        }
        
        res.json({
            role,
            profile: profile.rows[0]
        });
    } catch (error) {
        console.error('Error fetching creative profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get creatives by client
router.get('/by-client/:clientName', async (req, res) => {
    try {
        const results = await db.query(`
            WITH client_creatives AS (
                SELECT DISTINCT
                    'director' as role,
                    d.user_id,
                    u.first_name,
                    u.last_name,
                    d.location,
                    d.day_rate,
                    d.photo_url,
                    COUNT(DISTINCT p.id) as projects_with_client
                FROM director_profiles d
                JOIN users u ON d.user_id = u.id
                JOIN portfolio_items p ON p.director_id = d.id
                WHERE p.client_name ILIKE $1
                GROUP BY d.id, u.id
                
                UNION ALL
                
                SELECT DISTINCT
                    'photographer' as role,
                    ph.user_id,
                    u.first_name,
                    u.last_name,
                    ph.location,
                    ph.day_rate,
                    ph.photo_url,
                    COUNT(DISTINCT p.id) as projects_with_client
                FROM photographer_profiles ph
                JOIN users u ON ph.user_id = u.id
                JOIN photographer_portfolio_items p ON p.photographer_id = ph.id
                WHERE p.client_name ILIKE $1
                GROUP BY ph.id, u.id
                
                UNION ALL
                
                SELECT DISTINCT
                    'editor' as role,
                    e.user_id,
                    u.first_name,
                    u.last_name,
                    e.location,
                    e.day_rate,
                    e.photo_url,
                    COUNT(DISTINCT p.id) as projects_with_client
                FROM editor_profiles e
                JOIN users u ON e.user_id = u.id
                JOIN editor_portfolio_items p ON p.editor_id = e.id
                WHERE p.client_name ILIKE $1
                GROUP BY e.id, u.id
            )
            SELECT * FROM client_creatives
            ORDER BY projects_with_client DESC
        `, [`%${req.params.clientName}%`]);
        
        res.json(results.rows);
    } catch (error) {
        console.error('Error fetching creatives by client:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
```

### Unified Analytics Service

```javascript
// server/services/analyticsService.js
class UnifiedAnalyticsService {
    constructor(db) {
        this.db = db;
    }
    
    async getPlatformMetrics(dateRange = {}) {
        const { startDate, endDate } = dateRange;
        
        const metrics = await this.db.query(`
            WITH role_metrics AS (
                SELECT 
                    'director' as role,
                    COUNT(*) as total_count,
                    COUNT(*) FILTER (WHERE available_for_work = true) as available_count,
                    AVG(day_rate) as avg_day_rate,
                    MIN(day_rate) as min_day_rate,
                    MAX(day_rate) as max_day_rate,
                    COUNT(DISTINCT location) as unique_locations
                FROM director_profiles
                WHERE ($1::date IS NULL OR created_at >= $1)
                  AND ($2::date IS NULL OR created_at <= $2)
                
                UNION ALL
                
                SELECT 
                    'photographer' as role,
                    COUNT(*) as total_count,
                    COUNT(*) FILTER (WHERE available_for_work = true) as available_count,
                    AVG(day_rate) as avg_day_rate,
                    MIN(day_rate) as min_day_rate,
                    MAX(day_rate) as max_day_rate,
                    COUNT(DISTINCT location) as unique_locations
                FROM photographer_profiles
                WHERE ($1::date IS NULL OR created_at >= $1)
                  AND ($2::date IS NULL OR created_at <= $2)
                
                UNION ALL
                
                SELECT 
                    'editor' as role,
                    COUNT(*) as total_count,
                    COUNT(*) FILTER (WHERE available_for_work = true) as available_count,
                    AVG(day_rate) as avg_day_rate,
                    MIN(day_rate) as min_day_rate,
                    MAX(day_rate) as max_day_rate,
                    COUNT(DISTINCT location) as unique_locations
                FROM editor_profiles
                WHERE ($1::date IS NULL OR created_at >= $1)
                  AND ($2::date IS NULL OR created_at <= $2)
            )
            SELECT 
                role,
                total_count,
                available_count,
                ROUND(avg_day_rate::numeric, 2) as avg_day_rate,
                min_day_rate,
                max_day_rate,
                unique_locations,
                ROUND((available_count::numeric / NULLIF(total_count, 0) * 100), 2) as availability_percentage
            FROM role_metrics
            ORDER BY total_count DESC
        `, [startDate || null, endDate || null]);
        
        return metrics.rows;
    }
    
    async getProjectTeamAnalytics() {
        // Analyze which role combinations work together most
        const teamCompositions = await this.db.query(`
            WITH project_teams AS (
                SELECT 
                    p.id as project_id,
                    p.title as project_title,
                    p.status,
                    array_agg(DISTINCT 
                        CASE 
                            WHEN s.role = 'director' THEN 'director'
                            WHEN s.role = 'photographer' THEN 'photographer'
                            WHEN s.role = 'editor' THEN 'editor'
                        END
                    ) FILTER (WHERE s.role IS NOT NULL) as team_roles,
                    COUNT(DISTINCT s.id) as team_size
                FROM projects p
                LEFT JOIN shortlists s ON s.project_id = p.id AND s.selected = true
                WHERE p.status IN ('completed', 'in_progress')
                GROUP BY p.id
            )
            SELECT 
                team_roles,
                COUNT(*) as project_count,
                COUNT(*) FILTER (WHERE status = 'completed') as completed_count,
                ROUND(
                    COUNT(*) FILTER (WHERE status = 'completed')::numeric / 
                    NULLIF(COUNT(*), 0) * 100, 2
                ) as completion_rate
            FROM project_teams
            WHERE array_length(team_roles, 1) > 0
            GROUP BY team_roles
            ORDER BY project_count DESC
        `);
        
        return teamCompositions.rows;
    }
    
    async getClientRolePreferences() {
        // Analyze which clients use which roles
        const preferences = await this.db.query(`
            WITH client_role_usage AS (
                SELECT 
                    c.id as company_id,
                    c.name as company_name,
                    COUNT(DISTINCT p.id) as total_projects,
                    COUNT(DISTINCT p.id) FILTER (
                        WHERE EXISTS (
                            SELECT 1 FROM shortlists s 
                            WHERE s.project_id = p.id 
                            AND s.role = 'director'
                            AND s.selected = true
                        )
                    ) as director_projects,
                    COUNT(DISTINCT p.id) FILTER (
                        WHERE EXISTS (
                            SELECT 1 FROM shortlists s 
                            WHERE s.project_id = p.id 
                            AND s.role = 'photographer'
                            AND s.selected = true
                        )
                    ) as photographer_projects,
                    COUNT(DISTINCT p.id) FILTER (
                        WHERE EXISTS (
                            SELECT 1 FROM shortlists s 
                            WHERE s.project_id = p.id 
                            AND s.role = 'editor'
                            AND s.selected = true
                        )
                    ) as editor_projects
                FROM companies c
                JOIN client_profiles cp ON cp.company_id = c.id
                JOIN projects p ON p.client_id = cp.user_id
                GROUP BY c.id
            )
            SELECT 
                company_name,
                total_projects,
                director_projects,
                photographer_projects,
                editor_projects,
                CASE 
                    WHEN director_projects > photographer_projects 
                     AND director_projects > editor_projects THEN 'director-focused'
                    WHEN photographer_projects > director_projects 
                     AND photographer_projects > editor_projects THEN 'photographer-focused'
                    WHEN editor_projects > director_projects 
                     AND editor_projects > photographer_projects THEN 'editor-focused'
                    ELSE 'mixed'
                END as primary_role_preference
            FROM client_role_usage
            WHERE total_projects > 0
            ORDER BY total_projects DESC
        `);
        
        return preferences.rows;
    }
    
    async getGeographicDistribution() {
        const distribution = await this.db.query(`
            WITH all_locations AS (
                SELECT location, 'director' as role FROM director_profiles WHERE location IS NOT NULL
                UNION ALL
                SELECT location, 'photographer' as role FROM photographer_profiles WHERE location IS NOT NULL
                UNION ALL
                SELECT location, 'editor' as role FROM editor_profiles WHERE location IS NOT NULL
            )
            SELECT 
                location,
                COUNT(*) as total_creatives,
                COUNT(*) FILTER (WHERE role = 'director') as directors,
                COUNT(*) FILTER (WHERE role = 'photographer') as photographers,
                COUNT(*) FILTER (WHERE role = 'editor') as editors
            FROM all_locations
            GROUP BY location
            ORDER BY total_creatives DESC
            LIMIT 20
        `);
        
        return distribution.rows;
    }
    
    async getRevenuByRole(dateRange = {}) {
        const { startDate, endDate } = dateRange;
        
        const revenue = await this.db.query(`
            WITH project_revenue AS (
                SELECT 
                    p.id,
                    p.budget_min,
                    p.budget_max,
                    (p.budget_min + p.budget_max) / 2 as estimated_budget,
                    p.created_at,
                    array_agg(DISTINCT s.role) as roles_hired
                FROM projects p
                JOIN shortlists s ON s.project_id = p.id
                WHERE s.selected = true
                  AND s.winner = true
                  AND p.status = 'completed'
                  AND ($1::date IS NULL OR p.created_at >= $1)
                  AND ($2::date IS NULL OR p.created_at <= $2)
                GROUP BY p.id
            )
            SELECT 
                CASE 
                    WHEN 'director' = ANY(roles_hired) 
                     AND 'photographer' = ANY(roles_hired) 
                     AND 'editor' = ANY(roles_hired) THEN 'Full Team'
                    WHEN 'director' = ANY(roles_hired) 
                     AND 'photographer' = ANY(roles_hired) THEN 'Director + Photographer'
                    WHEN 'director' = ANY(roles_hired) 
                     AND 'editor' = ANY(roles_hired) THEN 'Director + Editor'
                    WHEN 'photographer' = ANY(roles_hired) 
                     AND 'editor' = ANY(roles_hired) THEN 'Photographer + Editor'
                    WHEN 'director' = ANY(roles_hired) THEN 'Director Only'
                    WHEN 'photographer' = ANY(roles_hired) THEN 'Photographer Only'
                    WHEN 'editor' = ANY(roles_hired) THEN 'Editor Only'
                    ELSE 'Unknown'
                END as team_composition,
                COUNT(*) as project_count,
                SUM(estimated_budget) as total_revenue,
                AVG(estimated_budget) as avg_project_value
            FROM project_revenue
            GROUP BY team_composition
            ORDER BY total_revenue DESC
        `, [startDate || null, endDate || null]);
        
        return revenue.rows;
    }
}

module.exports = UnifiedAnalyticsService;
```

### Unified Analytics Endpoints

```javascript
// server/routes/unified-analytics.js
const express = require('express');
const router = express.Router();
const UnifiedAnalyticsService = require('../services/analyticsService');
const { authenticate, requireAdmin } = require('../middleware/auth');
const db = require('../db');

const analyticsService = new UnifiedAnalyticsService(db);

// Platform overview metrics
router.get('/platform-overview', authenticate, requireAdmin, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const metrics = await analyticsService.getPlatformMetrics({ startDate, endDate });
        res.json(metrics);
    } catch (error) {
        console.error('Error fetching platform metrics:', error);
        res.status(500).json({ error: 'Failed to fetch metrics' });
    }
});

// Project team composition analytics
router.get('/team-compositions', authenticate, requireAdmin, async (req, res) => {
    try {
        const teamData = await analyticsService.getProjectTeamAnalytics();
        res.json(teamData);
    } catch (error) {
        console.error('Error fetching team analytics:', error);
        res.status(500).json({ error: 'Failed to fetch team analytics' });
    }
});

// Client preferences
router.get('/client-preferences', authenticate, requireAdmin, async (req, res) => {
    try {
        const preferences = await analyticsService.getClientRolePreferences();
        res.json(preferences);
    } catch (error) {
        console.error('Error fetching client preferences:', error);
        res.status(500).json({ error: 'Failed to fetch preferences' });
    }
});

// Geographic distribution
router.get('/geographic-distribution', authenticate, async (req, res) => {
    try {
        const distribution = await analyticsService.getGeographicDistribution();
        res.json(distribution);
    } catch (error) {
        console.error('Error fetching geographic distribution:', error);
        res.status(500).json({ error: 'Failed to fetch distribution' });
    }
});

// Revenue analytics
router.get('/revenue-by-role', authenticate, requireAdmin, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const revenue = await analyticsService.getRevenuByRole({ startDate, endDate });
        res.json(revenue);
    } catch (error) {
        console.error('Error fetching revenue analytics:', error);
        res.status(500).json({ error: 'Failed to fetch revenue data' });
    }
});

// Creative growth over time
router.get('/growth-metrics', authenticate, requireAdmin, async (req, res) => {
    try {
        const growthData = await db.query(`
            WITH monthly_signups AS (
                SELECT 
                    DATE_TRUNC('month', created_at) as month,
                    'director' as role,
                    COUNT(*) as signups
                FROM director_profiles
                WHERE created_at >= NOW() - INTERVAL '12 months'
                GROUP BY DATE_TRUNC('month', created_at)
                
                UNION ALL
                
                SELECT 
                    DATE_TRUNC('month', created_at) as month,
                    'photographer' as role,
                    COUNT(*) as signups
                FROM photographer_profiles
                WHERE created_at >= NOW() - INTERVAL '12 months'
                GROUP BY DATE_TRUNC('month', created_at)
                
                UNION ALL
                
                SELECT 
                    DATE_TRUNC('month', created_at) as month,
                    'editor' as role,
                    COUNT(*) as signups
                FROM editor_profiles
                WHERE created_at >= NOW() - INTERVAL '12 months'
                GROUP BY DATE_TRUNC('month', created_at)
            )
            SELECT 
                month,
                role,
                signups,
                SUM(signups) OVER (PARTITION BY role ORDER BY month) as cumulative_total
            FROM monthly_signups
            ORDER BY month, role
        `);
        
        res.json(growthData.rows);
    } catch (error) {
        console.error('Error fetching growth metrics:', error);
        res.status(500).json({ error: 'Failed to fetch growth data' });
    }
});

module.exports = router;
```

### Frontend Components for Unified Features

```javascript
// client/src/components/UnifiedSearch.jsx
import React, { useState, useEffect } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import CreativeCard from './CreativeCard';
import { useDebounce } from '../hooks/useDebounce';

const UnifiedSearch = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        roles: ['director', 'photographer', 'editor'],
        location: '',
        available: false,
        minRate: '',
        maxRate: '',
        experienceLevel: '',
        sort: 'relevance'
    });
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [facets, setFacets] = useState({});
    const [showFilters, setShowFilters] = useState(false);
    
    const debouncedSearchQuery = useDebounce(searchQuery, 500);
    
    useEffect(() => {
        performSearch();
    }, [debouncedSearchQuery, filters]);
    
    const performSearch = async () => {
        setLoading(true);
        try {
            const queryParams = new URLSearchParams({
                query: debouncedSearchQuery,
                roles: filters.roles.join(','),
                location: filters.location,
                available: filters.available,
                min_rate: filters.minRate,
                max_rate: filters.maxRate,
                experience_level: filters.experienceLevel,
                sort: filters.sort
            });
            
            const response = await fetch(`/api/creatives/search?${queryParams}`);
            const data = await response.json();
            
            setResults(data.creatives);
            setFacets(data.facets);
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setLoading(false);
        }
    };
    
    const toggleRole = (role) => {
        setFilters(prev => ({
            ...prev,
            roles: prev.roles.includes(role)
                ? prev.roles.filter(r => r !== role)
                : [...prev.roles, role]
        }));
    };
    
    return (
        <div className="unified-search">
            <div className="search-header">
                <div className="search-bar">
                    <Search className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search all creatives..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="filter-toggle"
                    >
                        <Filter size={20} />
                        Filters
                        <ChevronDown 
                            size={16} 
                            className={showFilters ? 'rotate-180' : ''}
                        />
                    </button>
                </div>
                
                {showFilters && (
                    <div className="filters-panel">
                        <div className="filter-group">
                            <label>Roles</label>
                            <div className="role-checkboxes">
                                {['director', 'photographer', 'editor'].map(role => (
                                    <label key={role} className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={filters.roles.includes(role)}
                                            onChange={() => toggleRole(role)}
                                        />
                                        {role.charAt(0).toUpperCase() + role.slice(1)}
                                        {facets.roles?.find(r => r.role === role)?.count && (
                                            <span className="count">
                                                ({facets.roles.find(r => r.role === role).count})
                                            </span>
                                        )}
                                    </label>
                                ))}
                            </div>
                        </div>
                        
                        <div className="filter-group">
                            <label>Location</label>
                            <input
                                type="text"
                                placeholder="e.g., Los Angeles"
                                value={filters.location}
                                onChange={(e) => setFilters({...filters, location: e.target.value})}
                            />
                        </div>
                        
                        <div className="filter-group">
                            <label>Day Rate Range</label>
                            <div className="rate-inputs">
                                <input
                                    type="number"
                                    placeholder="Min"
                                    value={filters.minRate}
                                    onChange={(e) => setFilters({...filters, minRate: e.target.value})}
                                />
                                <span>to</span>
                                <input
                                    type="number"
                                    placeholder="Max"
                                    value={filters.maxRate}
                                    onChange={(e) => setFilters({...filters, maxRate: e.target.value})}
                                />
                            </div>
                        </div>
                        
                        <div className="filter-group">
                            <label>Experience Level</label>
                            <select
                                value={filters.experienceLevel}
                                onChange={(e) => setFilters({...filters, experienceLevel: e.target.value})}
                            >
                                <option value="">All Levels</option>
                                <option value="emerging">Emerging</option>
                                <option value="mid-level">Mid-Level</option>
                                <option value="established">Established</option>
                                <option value="veteran">Veteran</option>
                            </select>
                        </div>
                        
                        <div className="filter-group">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={filters.available}
                                    onChange={(e) => setFilters({...filters, available: e.target.checked})}
                                />
                                Available for work only
                            </label>
                        </div>
                    </div>
                )}
            </div>
            
            <div className="search-results">
                <div className="results-header">
                    <h3>{results.length} Creatives Found</h3>
                    <select
                        value={filters.sort}
                        onChange={(e) => setFilters({...filters, sort: e.target.value})}
                        className="sort-select"
                    >
                        <option value="relevance">Most Relevant</option>
                        <option value="rate_asc">Rate: Low to High</option>
                        <option value="rate_desc">Rate: High to Low</option>
                        <option value="experience">Experience Level</option>
                    </select>
                </div>
                
                {loading ? (
                    <div className="loading">Searching...</div>
                ) : (
                    <div className="results-grid">
                        {results.map(creative => (
                            <CreativeCard
                                key={`${creative.role}-${creative.profile_id}`}
                                creative={creative}
                                role={creative.role}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default UnifiedSearch;
```

```javascript
// client/src/components/CreativeCard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, DollarSign, Briefcase, Tag } from 'lucide-react';

const CreativeCard = ({ creative, role }) => {
    const getRoleIcon = () => {
        switch (role) {
            case 'director':
                return '🎬';
            case 'photographer':
                return '📸';
            case 'editor':
                return '✂️';
            default:
                return '👤';
        }
    };
    
    const getRoleColor = () => {
        switch (role) {
            case 'director':
                return 'bg-blue-100 text-blue-800';
            case 'photographer':
                return 'bg-green-100 text-green-800';
            case 'editor':
                return 'bg-purple-100 text-purple-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };
    
    return (
        <Link
            to={`/${role}s/${creative.user_id}`}
            className="creative-card"
        >
            <div className="card-header">
                <img
                    src={creative.photo_url || '/default-avatar.png'}
                    alt={`${creative.first_name} ${creative.last_name}`}
                    className="avatar"
                />
                <div className="header-info">
                    <h4 className="name">
                        {creative.first_name} {creative.last_name}
                    </h4>
                    <span className={`role-badge ${getRoleColor()}`}>
                        {getRoleIcon()} {role}
                    </span>
                </div>
            </div>
            
            <div className="card-body">
                {creative.bio && (
                    <p className="bio">{creative.bio.substring(0, 100)}...</p>
                )}
                
                <div className="meta-info">
                    {creative.location && (
                        <div className="meta-item">
                            <MapPin size={16} />
                            <span>{creative.location}</span>
                        </div>
                    )}
                    
                    {creative.day_rate && (
                        <div className="meta-item">
                            <DollarSign size={16} />
                            <span>${creative.day_rate}/day</span>
                        </div>
                    )}
                    
                    {creative.experience_level && (
                        <div className="meta-item">
                            <Briefcase size={16} />
                            <span>{creative.experience_level}</span>
                        </div>
                    )}
                </div>
                
                {creative.tags && creative.tags.length > 0 && (
                    <div className="tags">
                        {creative.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="tag">
                                <Tag size={12} />
                                {tag}
                            </span>
                        ))}
                        {creative.tags.length > 3 && (
                            <span className="tag more">
                                +{creative.tags.length - 3}
                            </span>
                        )}
                    </div>
                )}
                
                <div className="card-footer">
                    <span className="portfolio-count">
                        {creative.portfolio_count} portfolio items
                    </span>
                    {creative.available_for_work && (
                        <span className="availability available">
                            Available
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
};

export default CreativeCard;
```

---

## Test Plan

### 1. Database Migration Tests

```sql
-- test/db/test_multi_role_schema.sql
-- Run these tests after applying schema changes

-- Test 1: Verify new tables exist
DO $$
BEGIN
    ASSERT (SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'photographer_profiles'
    )), 'photographer_profiles table should exist';
    
    ASSERT (SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'editor_profiles'
    )), 'editor_profiles table should exist';
    
    ASSERT (SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'project_role_requirements'
    )), 'project_role_requirements table should exist';
    
    RAISE NOTICE 'All new tables created successfully';
END $$;

-- Test 2: Verify column additions to existing tables
DO $$
BEGIN
    ASSERT (SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'portfolio_items' 
        AND column_name = 'role'
    )), 'portfolio_items.role column should exist';
    
    ASSERT (SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_name = 'availability_checks' 
        AND column_name = 'role'
    )), 'availability_checks.role column should exist';
    
    RAISE NOTICE 'All column additions successful';
END $$;

-- Test 3: Verify views are created and functional
DO $$
DECLARE
    view_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO view_count
    FROM all_creative_profiles;
    
    RAISE NOTICE 'all_creative_profiles view returned % rows', view_count;
    
    SELECT COUNT(*) INTO view_count
    FROM all_portfolio_items;
    
    RAISE NOTICE 'all_portfolio_items view returned % rows', view_count;
END $$;

-- Test 4: Verify existing director data still accessible
DO $$
DECLARE
    director_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO director_count
    FROM director_profiles;
    
    ASSERT director_count > 0, 'Director profiles should still be accessible';
    
    RAISE NOTICE 'Found % existing director profiles', director_count;
END $$;
```

### 2. API Integration Tests

```javascript
// test/api/multiRole.test.js
const request = require('supertest');
const app = require('../../server/app');
const db = require('../../server/db');

describe('Multi-Role API Tests', () => {
    let authToken;
    let testUserId;
    
    beforeAll(async () => {
        // Create test user and get auth token
        const userResult = await db.query(`
            INSERT INTO users (email, password, role, name)
            VALUES ('test@example.com', 'hashed_password', 'creative', 'Test User')
            RETURNING id
        `);
        testUserId = userResult.rows[0].id;
        
        // Mock authentication
        authToken = 'test-jwt-token';
    });
    
    afterAll(async () => {
        // Cleanup
        await db.query('DELETE FROM users WHERE email = $1', ['test@example.com']);
    });
    
    describe('Photographer Profile Tests', () => {
        test('Should create photographer profile', async () => {
            const profileData = {
                bio: 'Test photographer bio',
                location: 'Los Angeles',
                experience_level: 'mid-level',
                specialty: ['fashion', 'commercial'],
                studio_access: true,
                day_rate: 1500
            };
            
            const response = await request(app)
                .post('/api/photographers/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .send(profileData);
            
            expect(response.status).toBe(200);
            expect(response.body.bio).toBe(profileData.bio);
            expect(response.body.specialty).toEqual(profileData.specialty);
        });
        
        test('Should retrieve photographer profile', async () => {
            const response = await request(app)
                .get(`/api/photographers/profile/${testUserId}`)
                .set('Authorization', `Bearer ${authToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body.user_id).toBe(testUserId);
        });
        
        test('Should search photographers', async () => {
            const response = await request(app)
                .get('/api/photographers/search')
                .query({
                    location: 'Los Angeles',
                    specialty: 'fashion',
                    available: true
                });
            
            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('photographers');
            expect(response.body).toHaveProperty('total');
        });
    });
    
    describe('Editor Profile Tests', () => {
        test('Should create editor profile', async () => {
            const profileData = {
                bio: 'Test editor bio',
                location: 'New York',
                experience_level: 'established',
                software_proficiency: {
                    'Adobe Premiere': 'expert',
                    'DaVinci Resolve': 'intermediate'
                },
                editing_style: 'narrative',
                color_grading_capable: true,
                day_rate: 1200
            };
            
            const response = await request(app)
                .post('/api/editors/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .send(profileData);
            
            expect(response.status).toBe(200);
            expect(response.body.software_proficiency).toEqual(profileData.software_proficiency);
        });
    });
    
    describe('Unified Search Tests', () => {
        test('Should search across all roles', async () => {
            const response = await request(app)
                .get('/api/creatives/search')
                .query({
                    query: 'test',
                    roles: 'director,photographer,editor'
                });
            
            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('creatives');
            expect(response.body).toHaveProperty('facets');
        });
        
        test('Should filter by specific roles', async () => {
            const response = await request(app)
                .get('/api/creatives/search')
                .query({
                    roles: 'photographer',
                    location: 'Los Angeles'
                });
            
            expect(response.status).toBe(200);
            expect(response.body.creatives.every(c => c.role === 'photographer')).toBe(true);
        });
    });
    
    describe('Backward Compatibility Tests', () => {
        test('Existing director endpoints should work', async () => {
            const response = await request(app)
                .get('/api/directors');
            
            expect(response.status).toBe(200);
        });
        
        test('Director profile creation should be unchanged', async () => {
            const directorData = {
                bio: 'Director bio',
                location: 'LA',
                reel_url: 'https://vimeo.com/12345'
            };
            
            const response = await request(app)
                .post('/api/director-profiles')
                .set('Authorization', `Bearer ${authToken}`)
                .send(directorData);
            
            expect(response.status).toBe(200);
        });
    });
});
```

### 3. Frontend Component Tests

```javascript
// test/components/UnifiedSearch.test.jsx
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import UnifiedSearch from '../../src/components/UnifiedSearch';

// Mock fetch
global.fetch = jest.fn();

describe('UnifiedSearch Component', () => {
    beforeEach(() => {
        fetch.mockClear();
    });
    
    test('Should render search interface', () => {
        render(
            <BrowserRouter>
                <UnifiedSearch />
            </BrowserRouter>
        );
        
        expect(screen.getByPlaceholderText('Search all creatives...')).toBeInTheDocument();
        expect(screen.getByText('Filters')).toBeInTheDocument();
    });
    
    test('Should toggle filter panel', () => {
        render(
            <BrowserRouter>
                <UnifiedSearch />
            </BrowserRouter>
        );
        
        const filterButton = screen.getByText('Filters');
        fireEvent.click(filterButton);
        
        expect(screen.getByLabelText('Roles')).toBeInTheDocument();
        expect(screen.getByLabelText('Location')).toBeInTheDocument();
    });
    
    test('Should perform search on input', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                creatives: [
                    {
                        role: 'photographer',
                        profile_id: 1,
                        user_id: 1,
                        first_name: 'John',
                        last_name: 'Doe',
                        location: 'LA'
                    }
                ],
                facets: {}
            })
        });
        
        render(
            <BrowserRouter>
                <UnifiedSearch />
            </BrowserRouter>
        );
        
        const searchInput = screen.getByPlaceholderText('Search all creatives...');
        fireEvent.change(searchInput, { target: { value: 'John' } });
        
        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/creatives/search?query=John')
            );
        });
        
        await waitFor(() => {
            expect(screen.getByText('John Doe')).toBeInTheDocument();
        });
    });
    
    test('Should filter by role', async () => {
        render(
            <BrowserRouter>
                <UnifiedSearch />
            </BrowserRouter>
        );
        
        // Open filters
        fireEvent.click(screen.getByText('Filters'));
        
        // Uncheck director
        const directorCheckbox = screen.getByLabelText('Director');
        fireEvent.click(directorCheckbox);
        
        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('roles=photographer,editor')
            );
        });
    });
});
```

### 4. Performance Tests

```javascript
// test/performance/unifiedSearch.perf.js
const db = require('../../server/db');

describe('Unified Search Performance', () => {
    test('Search across all roles should complete within 500ms', async () => {
        const start = Date.now();
        
        const result = await db.query(`
            SELECT * FROM all_creative_profiles
            WHERE location ILIKE '%Los Angeles%'
            LIMIT 50
        `);
        
        const duration = Date.now() - start;
        
        console.log(`Search completed in ${duration}ms with ${result.rows.length} results`);
        expect(duration).toBeLessThan(500);
    });
    
    test('Faceted search should complete within 1s', async () => {
        const start = Date.now();
        
        // Run multiple queries in parallel (simulating facet generation)
        await Promise.all([
            db.query('SELECT role, COUNT(*) FROM all_creative_profiles GROUP BY role'),
            db.query('SELECT location, COUNT(*) FROM all_creative_profiles GROUP BY location LIMIT 20'),
            db.query('SELECT experience_level, COUNT(*) FROM all_creative_profiles GROUP BY experience_level')
        ]);
        
        const duration = Date.now() - start;
        
        console.log(`Faceted search completed in ${duration}ms`);
        expect(duration).toBeLessThan(1000);
    });
});
```

---

## Staged Rollout & Verification

### Stage 1: Database Setup (Week 1)

```bash
#!/bin/bash
# scripts/deploy-stage1.sh

echo "Stage 1: Database Setup"
echo "======================="

# 1. Create new tables
echo "Creating new role tables..."
psql $DATABASE_URL -f migrations/001_create_photographer_tables.sql
psql $DATABASE_URL -f migrations/002_create_editor_tables.sql
psql $DATABASE_URL -f migrations/003_create_shared_tables.sql

# 2. Add columns to existing tables
echo "Adding role columns to existing tables..."
psql $DATABASE_URL -f migrations/004_add_role_columns.sql

# 3. Create views
echo "Creating unified views..."
psql $DATABASE_URL -f migrations/005_create_unified_views.sql

# 4. Run verification tests
echo "Running database tests..."
psql $DATABASE_URL -f test/db/test_multi_role_schema.sql

echo "Stage 1 complete!"
```

**AI Verification Checklist for Stage 1:**
```markdown
## Stage 1 Verification Checklist

- [ ] All new tables created successfully
  - [ ] photographer_profiles exists
  - [ ] photographer_portfolio_items exists
  - [ ] photographer_tags exists
  - [ ] editor_profiles exists
  - [ ] editor_portfolio_items exists
  - [ ] editor_tags exists
  - [ ] project_role_requirements exists

- [ ] Existing tables modified correctly
  - [ ] portfolio_items has 'role' column with default 'director'
  - [ ] availability_checks has 'role' column with default 'director'
  - [ ] shortlists has 'role' column with default 'director'

- [ ] Views created and returning data
  - [ ] all_creative_profiles combines all roles
  - [ ] all_portfolio_items combines all portfolios

- [ ] No impact on existing data
  - [ ] Director profiles still accessible
  - [ ] Existing portfolio items have role='director'
  - [ ] No data loss in migration
```

### Stage 2: API Implementation (Week 2)

```bash
#!/bin/bash
# scripts/deploy-stage2.sh

echo "Stage 2: API Implementation"
echo "==========================="

# 1. Deploy new API endpoints
echo "Deploying role-specific endpoints..."
npm run build
pm2 restart api

# 2. Run API tests
echo "Running API integration tests..."
npm test -- test/api/multiRole.test.js

# 3. Load test new endpoints
echo "Load testing new endpoints..."
npm run test:load

echo "Stage 2 complete!"
```

**AI Verification for Stage 2:**
```javascript
// test/stage2-verification.js
async function verifyStage2() {
    console.log('Stage 2 API Verification');
    console.log('========================');
    
    const tests = [
        {
            name: 'Photographer profile creation',
            endpoint: '/api/photographers/profile',
            method: 'POST',
            expectedStatus: 200
        },
        {
            name: 'Editor profile creation',
            endpoint: '/api/editors/profile',
            method: 'POST',
            expectedStatus: 200
        },
        {
            name: 'Photographer search',
            endpoint: '/api/photographers/search',
            method: 'GET',
            expectedStatus: 200
        },
        {
            name: 'Backward compatibility - Director endpoints',
            endpoint: '/api/directors',
            method: 'GET',
            expectedStatus: 200
        }
    ];
    
    for (const test of tests) {
        try {
            const response = await fetch(`${API_URL}${test.endpoint}`, {
                method: test.method,
                headers: { 'Authorization': `Bearer ${TEST_TOKEN}` }
            });
            
            console.log(`✓ ${test.name}: ${response.status === test.expectedStatus ? 'PASS' : 'FAIL'}`);
        } catch (error) {
            console.log(`✗ ${test.name}: ERROR - ${error.message}`);
        }
    }
}
```

### Stage 3: Frontend Deployment (Week 3)

```bash
#!/bin/bash
# scripts/deploy-stage3.sh

echo "Stage 3: Frontend Deployment"
echo "============================"

# 1. Build frontend with new components
echo "Building frontend..."
npm run build:frontend

# 2. Deploy to staging
echo "Deploying to staging..."
npm run deploy:staging

# 3. Run E2E tests
echo "Running E2E tests..."
npm run test:e2e

echo "Stage 3 complete!"
```

### Stage 4: Unified Features & Analytics (Week 4)

```bash
#!/bin/bash
# scripts/deploy-stage4.sh

echo "Stage 4: Unified Features"
echo "========================="

# 1. Deploy unified search
echo "Deploying unified search..."
pm2 restart api

# 2. Deploy analytics dashboards
echo "Deploying analytics..."
npm run deploy:analytics

# 3. Run full system tests
echo "Running system tests..."
npm run test:system

echo "All stages complete!"
```

**Final Verification Script:**
```javascript
// test/final-verification.js
async function runFinalVerification() {
    console.log('Final System Verification');
    console.log('=========================');
    
    const checks = {
        database: await verifyDatabase(),
        api: await verifyAPI(),
        frontend: await verifyFrontend(),
        performance: await verifyPerformance(),
        analytics: await verifyAnalytics()
    };
    
    console.log('\nSummary:');
    console.log('--------');
    Object.entries(checks).forEach(([component, result]) => {
        console.log(`${component}: ${result.success ? '✓ PASS' : '✗ FAIL'}`);
        if (!result.success) {
            console.log(`  Issues: ${result.issues.join(', ')}`);
        }
    });
    
    const allPassed = Object.values(checks).every(r => r.success);
    console.log(`\nOverall: ${allPassed ? '✓ ALL TESTS PASSED' : '✗ FAILURES DETECTED'}`);
    
    return allPassed;
}

async function verifyDatabase() {
    // Check all tables exist
    // Check views return data
    // Check no data loss
    // Return { success: boolean, issues: string[] }
}

async function verifyAPI() {
    // Test all endpoints
    // Verify backward compatibility
    // Check response times
    // Return { success: boolean, issues: string[] }
}

async function verifyFrontend() {
    // Check new components render
    // Verify search functionality
    // Test role-specific pages
    // Return { success: boolean, issues: string[] }
}

async function verifyPerformance() {
    // Test search performance
    // Check database query times
    // Verify caching works
    // Return { success: boolean, issues: string[] }
}

async function verifyAnalytics() {
    // Check analytics endpoints
    // Verify data accuracy
    // Test dashboard rendering
    // Return { success: boolean, issues: string[] }
}

// Run verification
runFinalVerification().then(success => {
    process.exit(success ? 0 : 1);
});
```

This comprehensive PRD provides everything needed to implement the multi-role expansion while maintaining backward compatibility. The staged approach ensures minimal disruption to existing functionality while systematically adding new capabilities.