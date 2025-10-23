# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform connecting clients with creative talent (directors, photographers, editors, creators) for commercial projects. It offers intelligent matching based on creative, technical, practical, and personal criteria, streamlining the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion. The platform aims to enhance efficiency and compatibility within the creative industry.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes
- **Production-Ready OAuth Provider System** (October 2025): Implemented configuration-based OAuth authentication with enterprise-grade features. Created type-safe provider configuration system (`client/src/types/auth.ts`) with provider config interface. Enhanced AuthProviderButtons component with: (1) provider configuration array for easy management, (2) loading states with spinner to prevent double-clicks, (3) analytics integration via onAuthStart/onAuthError callbacks tracking auth events, (4) error handling with toast notifications, (5) disabled states during auth flow, (6) test IDs for e2e verification. Login and registration pages now use callbacks for analytics (`trackEvent('auth_provider_clicked')`) and user-friendly error messages. Apple Sign In ready to activate by uncommenting config entry - automatically appears on all 6 auth pages. Benefits: scalable (add providers by config), type-safe (full TypeScript), maintainable (single source of truth), professional UX (loading feedback).
- **TikTok Authentication Cleanup** (October 2025): Removed non-functional TikTok OAuth login buttons from authentication pages. TikTok OAuth is only implemented for content integration (linking TikTok accounts to creator profiles), not for user authentication. Removed TikTok login buttons from login page and auth-provider-buttons component, and removed the unnecessary `/auth/tiktok` redirect route. Users can still log in via Google OAuth or email/password. TikTok content integration remains fully functional at `/api/tiktok/oauth/start` and `/api/tiktok/auth/:creatorId`.
- **Public Portfolio Privacy Enhancement** (October 2025): Removed talent website URLs from displaying on public portfolio pages. Website URLs are now private and only visible to the talent in their profile edit pages, not on their public-facing portfolio BIO sections. This change applies to all talent types (director, photographer, editor, creator) through the shared EnhancedTalentPortfolio component.
- **Citizenship Selector Complete Overhaul** (October 2025): Comprehensively fixed citizenship/immigration status selector across all talent types with multi-layered data validation and cleanup:
  - **UI Redesign**: Replaced complex Radix UI Command/Popover with simple checkbox-based dropdown using native HTML checkboxes (shadcn Checkbox), conditional rendering instead of portals, eliminating z-index/layering issues that prevented dropdown from opening in production browsers.
  - **Frontend Data Cleaning**: All profile-edit pages (director, photographer, editor, creator) now normalize immigration status values to strip JSON artifacts (quotes, braces, brackets, backslashes) before rendering and before saving. Implemented in useEffect hooks with proper value cleaning: `value.map(v => typeof v === 'string' ? v : String(v)).filter(Boolean)`.
  - **Backend Data Validation**: Enhanced all GET functions (getDirectorProfileByUserId, getPhotographerProfile, getEditorProfile, getCreatorProfile, getCreatorProfileByUserId) with filtering to remove malformed values (empty strings, "[]", "{", "\", etc.) when reading from database. Existing validation already cleaned values on write.
  - **Form Reset Guard**: Implemented `formInitialized` ref pattern in all profile-edit pages to prevent repeated form.reset() calls that were closing dropdowns during user interaction.
  - **Database Cleanup**: Performed comprehensive cleanup removing 5 empty array placeholders and fixing 1 malformed PostgreSQL array value that contained double-escaped quotes. All legacy data sanitized.
  - The simpler approach maintains all features (search, multi-select, badges, remove buttons) while providing consistent behavior and clean data across Chrome, Safari, and Firefox.
- **Questionnaire Completion Message Update** (October 2025): Improved UX by removing misleading "submit" language from 100% completion alert. Changed from "Ready to Submit! All required sections are complete. Review your answers and submit when ready." to "Questionnaire Complete! All sections have been completed and saved." This eliminates confusion since questionnaire data auto-saves and there's no explicit submit action required.
- **Authentication Page Improvements** (October 2025): Cleaned up /auth page by removing Replit OAuth option and fixed critical edge case where network failures would incorrectly redirect authenticated users back to login. Improved React Query error handling for /api/me endpoint with intelligent retry logic (retries network errors but not authentication failures) and changed networkMode to 'online' to prevent offline fetch attempts. Email/password login verified working correctly. TikTok OAuth login identified as needing full implementation (currently only exists for content integration) - requires TikTok app credentials and passport strategy setup.
- **Questionnaire Form Repopulation Fix** (October 2025): Fixed critical UX issue where questionnaire form fields failed to repopulate when users navigated back to previously completed tabs. Added useEffect hooks to all form components (basic-info, professional-links, creative-style, project-preferences, integrations) to call form.reset() when initialData changes. The fix applies universally across all roles (director, photographer, editor, creator) since they share the same EnhancedQuestionnaire component and form components. Verified via end-to-end testing with director questionnaire. Users now experience seamless tab navigation with proper data persistence.
- **Elegant Portfolio Redesign** (October 2025): Completely redesigned public talent portfolios with minimal aesthetic inspired by reference design. Implemented centered hero header with uppercase name and role subtitle, dynamic category-based navigation with item counts (e.g., "COMMERCIAL (5)"), and clean 3-column thumbnail grid without cards or drop shadows. Simplified filtering from multi-dimensional (category+platform+niche) to category-only for cleaner UX. Fixed React #310 infinite loop by removing all `stableStringify()` and `useMemo` hooks - data now processed directly from React Query cache. Navigation dynamically builds from portfolio categories with BIO and CONTACT as special navigation items.
- **Database-Backed OAuth State Store** (October 2025): Implemented production-grade OAuth state validation using PostgreSQL instead of session cookies. The oauth_states table stores OAuth state tokens with 10-minute TTL, eliminating reliance on third-party cookies for cross-browser reliability (Safari ITP, Chrome 3P cookie deprecation). Automatic cleanup scheduler runs every 15 minutes. This approach provides bulletproof OAuth flows across all browsers and will be reused for YouTube, Spotify, and future OAuth integrations.
- **Persona SDK Lazy Loading** (October 2025): Optimized Persona SDK to load only when users start identity verification (~100KB+ savings on all non-verification pages). SDK loads on-demand via personaLoader.ts utility with proper cleanup and error handling.
- **Integration Consistency Fix** (October 2025): Fixed TikTok and YouTube integration status inconsistency between /creator/portfolio and /creator/profile-edit pages. Both pages now use the same TikTokIntegration and YouTubeIntegration components, ensuring identical integration status display across the platform.

## System Architecture
### Core Design Principles
The platform uses a multi-role architecture with standardized processes and AI matching. It emphasizes comprehensive profile schemas, questionnaire-driven data collection, and AI for multi-dimensional compatibility scoring.

### Frontend Architecture
- **Framework**: React 18 with TypeScript (Vite).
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
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing, including prompt injection protection and robust PDF thumbnail generation. Enhanced image-based PDF processing.
- **OneSignal Integration**: Comprehensive availability check automation with email sequences, webhooks, and an analytics system, including automated user synchronization with role-based segmentation.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows via BoldSign, with dynamic template discovery.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Creator, Admin) with comprehensive profile schemas using JSONB.
- **Key Features**: Geographic matching, tag-based categorization, and detailed questionnaire responses.
- **Data Consolidation**: Automatic two-way sync between questionnaire and profile fields.
- **Questionnaire Pre-population**: Talent questionnaires automatically pre-populate with existing profile data.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring, geographic compatibility, intelligent brief analysis, and budget-scope validation. Includes a comprehensive location preference system.
- **8-Phase Workflow**: Standardized project lifecycle.
- **Authentication & User Management**: Secure multi-provider authentication, profile completion, and digital agreement management.
- **Enhanced Document Processing & Brief Extraction System**: AI-powered extraction system for creative agency workflows from image-heavy documents (PDFs + emails).
- **Notification System**: Comprehensive multi-channel push and email notification system.
- **Admin Dashboard**: Management interface with bulk operations, analytics, monitoring, and platform settings.
- **Tag Management System**: AI-powered tag detection and creation, with self-service tag management pages for talent.
- **Social Media Integrations**:
    - **TikTok Integration**: Complete TikTok Display API integration with OAuth, content fetching, and portfolio import.
    - **YouTube Integration**: Production-ready YouTube Data API v3 integration with custom multi-user OAuth flow for video content import and curation.
    - **Spotify Music Personality Matching**: Cross-role OAuth-based integration fetching top artists/tracks for AI-powered personality analysis.
- **Portfolio Content Selection System**: Multi-platform content curation system for creators, allowing selection from synced content (TikTok, YouTube) and manual entries. Includes drag-and-drop ordering.
- **Portfolio Platform Ordering**: Creators can set custom display order for platform sections in their public portfolio using drag-and-drop. Platform order preferences are stored in the database (JSONB) and respected in public portfolio views with proper capitalization (TikTok, YouTube, etc.).
- **Portfolio Filtering System**: Production-ready multi-dimensional filtering for creator portfolios (category, platform, niche) with server-side processing and facet generation.
- **Portfolio Tagging System**: Backend infrastructure for categorizing creator portfolio content with brand names, product types, and industries using a join table for many-to-many relationships.
- **Persona Identity Verification**: Comprehensive KYC/identity verification integration for all talent types using Persona's modal verification flow, including webhook processing and inquiry history.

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
- **@tanstack/react-query**: API state management.
- **@dnd-kit/core & @dnd-kit/sortable**: Drag-and-drop functionality.
- **pdf-parse**: PDF text extraction.
- **mammoth.js**: Word document processing.
- **multer**: File upload handling.
- **Canvas API**: PDF-to-PNG conversion.