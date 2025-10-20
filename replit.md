# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform designed to connect clients with creative talent (directors, photographers, editors, creators) for commercial projects. It facilitates intelligent matching based on creative, technical, practical, and personal criteria, streamlining the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion. The platform aims to provide a significant advantage in the creative industry by enhancing efficiency and compatibility.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Core Design Principles
The platform utilizes a multi-role architecture with standardized processes and AI matching across all talent types, offering role-specific experiences. It emphasizes comprehensive profile schemas, questionnaire-driven data collection, and AI-powered analysis for multi-dimensional compatibility scoring.

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite.
- **Styling**: Tailwind CSS with shadcn/ui.
- **State Management**: React Query.
- **Form Handling**: React Hook Form with Zod validation.
- **Interactive Elements**: Custom WebGL animations and an interactive world map.

### Backend Architecture
- **Technology Stack**: Node.js/Express with TypeScript.
- **Authentication**: Production-grade session-based authentication with PostgreSQL persistence, multi-provider OAuth, bcrypt, and role-based access control.
- **Security**: Production-grade security headers, CORS, and CSP policies.
- **API Design**: RESTful API leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations.
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing, utilizing GPT-5-mini for cost-optimized operations. Includes prompt injection protection and robust PDF thumbnail generation. Enhanced image-based PDF processing uses two-pass batching, dynamic token scaling, intelligent field repopulation, and a combined PDF+email workflow.
- **OneSignal Integration**: Comprehensive availability check automation with email sequences, webhooks, admin management, cron jobs, and an analytics system. Automated user synchronization with role-based segmentation tags and email subscription management using UUID-based external_id (uuidv4) for proper deduplication. Enhanced welcome email system triggers automatically after email verification and uses OneSignal dashboard template (ID: 681290b5-183b-4d1a-9085-e79466425af4) with 15+ Liquid personalization variables in custom_data field. All template variables use `message.custom_data.*` prefix per OneSignal API requirements. Supports role-specific personalized content for directors, photographers, editors, and creators with experience-level-based messaging, portfolio count tracking, location/timezone display, specialty tags, and comprehensive user profile data including first_name, last_name, preferred_name, role, experience_level, city, country, timezone, portfolio_count, portfolio_url, primary_specialty, top_tags, instagram, onboarding_complete, dashboard_url, support_email, and language preferences.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Creator, Admin) with comprehensive profile schemas using JSONB.
- **Key Features**: Geographic matching, tag-based categorization, and detailed questionnaire responses.
- **Data Consolidation**: Automatic two-way sync between questionnaire and profile fields for experience level, website/portfolio, and day rate. Profile photos sync to `users.profile_image_url` and talent-specific `photo_url` fields.
- **Questionnaire Pre-population**: All talent questionnaires (directors, creators, editors, photographers) automatically pre-populate with existing profile data to eliminate duplicate data entry. Implementation uses cascading fallback logic: `questionnaireField || userField || profileField || ""`. Backend joins the `users` table for canonical name/email and maps `profile.experienceLevel` to `questionnaire.yearsExperience`. Full profile data included in API responses for seamless form initialization.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring, geographic compatibility, intelligent brief analysis, and budget-scope validation. AI receives the full active talent catalog (100 max per role) without pre-filtering. Token guardrails include automatic batching, hard token limits, sequential processing, and profile truncation.
  - **Location Preference System**: Comprehensive location compatibility validation with four strategies ("anywhere", "inclusive", "exclusive", "home_base_only") and automated pre-filtering for AI matching. Availability checks validate location compatibility, and AI prompts receive detailed location data.
- **8-Phase Workflow**: Standardized project lifecycle.
- **Authentication & User Management**: Secure multi-provider authentication, profile completion via questionnaires, and digital agreement management.
- **Enhanced Document Processing & Brief Extraction System**: AI-powered extraction system for creative agency workflows from image-heavy documents. Includes document upload, classification, image-based PDF processing, content extraction from PDF + email, intelligent field mapping, data transformation, form population, and user review.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows via BoldSign. Dynamic template discovery system fetches all available templates from BoldSign API with pagination, caches results (5-minute TTL), and displays templates in admin settings with automatic role detection (Director, Photographer, Creator, Editor, Client).
- **Notification System**: Comprehensive multi-channel push and email notification system.
- **Admin Dashboard**: Management interface with bulk operations, analytics, and monitoring. Platform settings system persists General (site info), Matching (thresholds), Security (email verification), and Agreement configurations to database using nullish coalescing to preserve zero/false values.
- **Tag Extraction System**: AI-powered tag detection and creation.
- **Tag Management Pages**: Self-service tag management for all talent types (directors, photographers, editors, creators) at `/[role]/tags`. Pages allow talent to add/remove tags from their profiles with category grouping, search functionality, and error handling. Experience category tags filtered from talent view since they're duplicative of profile experience level. Creator tags page includes full sidebar navigation via `CreatorLayout` component for consistent navigation across all creator pages.
- **TikTok Integration**: Complete TikTok Display API integration with OAuth, content fetching, and portfolio import.
- **YouTube Integration**: Production-ready YouTube Data API v3 integration with custom multi-user OAuth flow. Architecture follows TikTok pattern with OAuth routes (`/api/youtube/oauth/start`, `callback`, `disconnect`, `refresh`, `sync`), stores tokens in `youTubeOAuthTokens` table with channel metadata (channelTitle, channelCustomUrl, channelThumbnail), and syncs videos to `platform_synced_content` table. OAuth implementation uses environment-aware redirect URI handling (`getYouTubeRedirectUri`) for consistent callback URLs across production, Replit, and local development environments. Frontend includes YouTubeIntegration component with connect/disconnect/sync functionality and full integration with PlatformContentSelector for content curation. Video sync retrieves up to 50 videos with complete metadata (title, description, thumbnails, views, likes, comments, duration) from creator's YouTube channel. Creators select videos via checkbox UI in PlatformContentSelector and add them to their curated portfolio with drag-and-drop ordering. OAuth credentials (YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET) configured from Google Cloud Console.
- **Portfolio Content Selection System**: Multi-platform content curation system for creators. Architecture separates synced integration content (`platform_synced_content` table) from curated portfolio items (`creator_portfolio_items` table). Creators connect platforms (TikTok, YouTube, Vimeo), view all synced content, and checkbox-select specific videos/posts for their public portfolio. Supports source tracking (contentSource: manual vs integration), platform content ID linking, and bidirectional sync between platforms and portfolio. Includes PlatformContentSelector component with multi-platform tabs, bulk selection actions, and visual curation indicators. Selection APIs update both portfolio items and synced content curation status for state consistency. Public portfolio endpoints (`getPublicCreatorPortfolioItems`) filter to show only manual items (backward compatibility) and curated integration items (contentSource='integration' AND isPublic=true). Vimeo uses manual entry workflow (no OAuth integration needed). Full drag-and-drop ordering with `@dnd-kit` integration - portfolio items ordered by `displayOrder` field (ASC), selection API assigns sequential displayOrder (max+1), reorder API (`/api/creators/:id/portfolio/reorder`) updates order, and public portfolio respects displayOrder for consistent UX across My Portfolio and public-facing portfolio pages.
- **Portfolio Filtering System**: Production-ready multi-dimensional filtering for creator portfolios with conjunctive filtering logic (category AND platform AND niche). Backend (`getPublicCreatorPortfolioWithFacets`) accepts filter parameters (?category, ?platform, ?niche) via query string and filters portfolio items server-side. Returns {portfolioItems, filterFacets} where facets show available filter options with counts from ALL items. Filtering based on portfolio content tags stored in `contentTags` array field on `creator_portfolio_items` table. Supports filtering by platform (TikTok, YouTube, Vimeo), content niches (fashion, beauty, fitness, food, travel, tech, comedy, education, lifestyle, business), and portfolio categories. Frontend (EnhancedTalentPortfolio) properly handles new API response format with destructured {portfolioItems, filterFacets} and displays filtering UI with category buttons, platform toggles, and niche tag selection. Niche tags applied during content selection via PlatformContentSelector bulk actions and AddPortfolioItemModal UI.
- **Portfolio Tagging System**: Production-ready backend infrastructure for categorizing creator portfolio content with brand names, product types, and industries to enable AI-powered brand-creator matching. Architecture uses `creator_portfolio_item_tags` join table with unique constraint on (portfolioItemId, tagId) for many-to-many relationships. Backend features automatic tag deduplication, atomic transaction-based tag updates, comprehensive input validation (numeric checks, existence verification), and safe return types. API endpoints: GET/POST/DELETE at `/api/creators/portfolio/:itemId/tags` with ownership validation and proper error handling (400 for invalid inputs, 404 for missing resources, 403 for unauthorized access). Storage layer provides `addTagToPortfolioItem()`, `removeTagFromPortfolioItem()`, `getPortfolioItemTags()`, `setPortfolioItemTags()` (transaction-based replace), and `getCreatorPortfolioItemsByTags()` for filtering. Frontend integration pending.
- **Spotify Music Personality Matching**: Cross-role OAuth-based integration fetching top artists/tracks for all creative talent. GPT-4o analysis generates Big Five personality traits, creative working style insights, musical dimensions, and project recommendations.
- **Persona Identity Verification**: Comprehensive KYC/identity verification integration for all talent types using Persona's modal verification flow. Architecture uses `persona_inquiries` as the source of truth for all verification attempts, captures Persona Account ID, and utilizes stable reference IDs (`user_${userId}`). Backend provides config endpoints, handles inquiry creation, processes webhooks, and offers an inquiry history API. Frontend uses Persona Client SDK v5.1.2 for direct template initialization. Security includes proper CSP configuration and a Permissions-Policy header for camera access. The modal flow includes persistence for `inquiryId` and validation of ownership.

## External Dependencies
- **OpenAI API**: AI matching, brief analysis, and content processing.
- **BoldSign API**: Digital signature and agreement management.
- **OneSignal**: Multi-channel push notifications and email delivery.
- **Google Workspace Email**: Professional transactional email delivery.
- **PostgreSQL**: Primary database.
- **TikTok API**: OAuth, user profile/stats, and video content import.
- **YouTube Data API v3**: Custom OAuth flow, channel information, and video content import.
- **Spotify API**: OAuth, top artists/tracks, and music-based personality analysis.
- **Persona API**: Identity verification and KYC compliance.
- **react-phone-number-input**: International phone number input.
- **@dnd-kit/core & @dnd-kit/sortable**: Drag-and-drop functionality.
- **pdf-parse**: PDF text extraction.
- **mammoth.js**: Word document processing.
- **multer**: File upload handling.
- **Natural Earth GeoJSON**: Geographic data.
- **@tanstack/react-query**: API state management.
- **react-dropzone**: Document upload interface.
- **Canvas API**: PDF-to-PNG conversion.
- **AbortController**: Request timeout management and cancellation.