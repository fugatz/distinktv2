# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform designed to connect clients with creative talent (directors, photographers, editors, creators) for commercial projects. It facilitates intelligent matching based on creative, technical, practical, and personal criteria, streamlining the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion. The platform aims to provide a significant advantage in the creative industry by enhancing efficiency and compatibility.

## User Preferences
Preferred communication style: Simple, everyday language.

## Legal Documents
- **Privacy Policy**: Updated October 12, 2025 - Includes Persona identity verification disclosures, expanded email communications sections (consent, management, service providers), and third-party service provider links (Persona, OneSignal)
- **Terms of Service**: Updated October 12, 2025 - Includes Section 3.4 "Identity Verification Requirement" detailing Persona integration for talent verification and payment eligibility

## System Architecture
### Core Design Principles
The platform utilizes a multi-role architecture with standardized processes and AI matching across all talent types, offering role-specific experiences. It emphasizes comprehensive profile schemas, questionnaire-driven data collection, and AI-powered analysis for multi-dimensional compatibility scoring.

### Email System Architecture
**Email Delivery Strategy:**
- **Google Workspace**: Used for transactional/system emails (password resets, confirmations, verification emails)
  - Configured via `server/services/email-services.ts` using nodemailer
  - Environment variables: `GOOGLE_EMAIL_ADDRESS`, `GOOGLE_APP_PASSWORD`
  - Supports `GMAIL_USER`, `GMAIL_APP_PASSWORD` as fallback for backward compatibility
- **OneSignal Email API**: Used for marketing campaigns, email newsletters, and availability check sequences
  - Configured for bulk email delivery and user engagement
  - Environment variables: `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY`

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite as a build tool.
- **Styling**: Tailwind CSS with shadcn/ui.
- **State Management**: React Query.
- **Form Handling**: React Hook Form with Zod validation.
- **Interactive Elements**: Custom WebGL animations and an interactive world map.
- **Image System**: Standardized profile image management.

### Backend Architecture
- **Technology Stack**: Node.js/Express with TypeScript.
- **Authentication**: Production-grade session-based authentication with PostgreSQL persistence, multi-provider OAuth, bcrypt password security, and role-based access control. Features environment-specific cookie configuration and HTTPS handling. Includes robust session management with fixation prevention.
- **File Serving**: Optimized static file serving with atomic upload transactions.
- **Security**: Production-grade security headers, CORS configuration, and CSP policies.
- **API Design**: RESTful API leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations.
- **Diagnostics**: Monitoring endpoints for system health.
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing. Utilizes GPT-5-mini for cost-optimized operations with reasoning token capabilities and comprehensive output validation. Includes prompt injection protection and robust PDF thumbnail generation with dynamic imports and SVG fallbacks. Features an enhanced image-based PDF processing system with two-pass batching, dynamic token scaling, intelligent field repopulation, and a combined PDF+email workflow for improved extraction quality.
- **OneSignal Integration**: Comprehensive availability check automation with email sequences, webhooks, admin management, and cron jobs. Includes an analytics system with event tracking, performance monitoring, and A/B testing. Automated user synchronization across all registration flows with role-based segmentation tags and email subscription management. Features advanced tag mapping, hash-based sync optimization, and language support for multilingual segmentation. Implements a complete welcome journey system with email verification.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Creator, Admin) with comprehensive profile schemas using JSONB.
- **Key Features**: Geographic matching, tag-based categorization, and detailed questionnaire responses.
- **Image Storage**: Profile images stored in `users.profileImageUrl`.
- **Portfolio Schema Standardization**: Standardized `imageUrl` and `thumbnailUrl` fields across all portfolio item schemas.
- **Enhanced OneSignal Fields**: Cached location data, sync optimization, and communication preferences. Includes `languages` TEXT[] fields for multilingual talent segmentation.
- **Data Consolidation**: Eliminated duplicate data entry with automatic two-way sync between questionnaire and profile fields:
  - **Experience Level**: Auto-populates questionnaire from `director_profiles.experienceLevel`, syncs back on save for AI matching consistency
  - **Website/Portfolio**: Auto-populates questionnaire from `director_profiles.website`, syncs updates and clears back to profile (handles null/undefined/empty string edge cases)
  - **Day Rate**: Automatically syncs from availability questionnaire to profile tables for all talent types (directors, photographers, editors, creators). Parses formatted string (e.g., "$8,000") to integer for database storage
  - **Profile Photos**: Automatically syncs to both `users.profile_image_url` and talent-specific `photo_url` fields (e.g., `director_profiles.photo_url`) on upload via unified storage methods

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring (Creative, Technical, Practical, Personal), geographic compatibility, intelligent brief analysis, and budget-scope validation. **Pre-filtering removed** (Oct 2025): AI now receives full active talent catalog (100 max per role) instead of pre-filtered subsets (20 max), enabling better match quality. Comprehensive token guardrails include automatic batching (80 profiles/batch), hard token limit enforcement (40k max), sequential batch processing with delays, timeout/retry logic, and profile truncation safeguards.
- **8-Phase Workflow**: Standardized project lifecycle.
- **Authentication & User Management**: Secure multi-provider authentication, profile completion via questionnaires, and digital agreement management.
- **Enhanced Document Processing & Brief Extraction System**: AI-powered extraction system for creative agency workflows, achieving high extraction quality from image-heavy documents.
    - **Brief Extraction Flow**: Document upload, classification, image-based processing for PDFs, content extraction from PDF + email, intelligent field mapping to 24+ project fields, data transformation, form population, and user review.
    - **Technical Features**: Two-pass batching, intelligent field repopulation, dynamic token scaling, budget schema support, priority content ordering, robust timeout & retry logic, enhanced error handling, and data sanitization.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows.
- **Notification System**: Comprehensive multi-channel push and email notification system with user preference management.
- **OneSignal Availability Automation**: Workflow automation for talent availability checks.
- **Admin Dashboard**: Management interface with bulk operations, analytics, and monitoring.
- **Tag Extraction System**: AI-powered tag detection and creation.
- **TikTok Integration**: Complete TikTok Display API integration with OAuth authentication, content fetching, and portfolio import functionality.
- **Spotify Music Personality Matching**: Cross-role OAuth-based integration that automatically fetches top 50 artists and tracks after authorization for all creative talent types (directors, photographers, editors, creators). Features unified architecture with userId-based lookups using `music_profiles` and `music_analyses` tables. GPT-4o analysis generates Big Five personality traits, creative working style insights, musical dimensions, and project recommendations. Stores comprehensive personality data including creativity scores, energy levels, mood analysis, and tailored project matching suggestions. Includes backward compatibility methods for legacy code.
- **Persona Identity Verification**: Comprehensive KYC/identity verification integration for all talent types (directors, photographers, editors, creators) using Persona's modal verification flow (Oct 2025 fix: switched from inquiry-first to template-direct approach to avoid X-Frame-Options blocking). Architecture updated Oct 2025 to follow Persona's proper Inquiry/Verification model with stable reference IDs and complete inquiry history tracking. Features include:
  - **Database Schema**: 
    - **Primary Table**: `persona_inquiries` - Source of truth for all verification attempts with inquiry lifecycle tracking (created, completed, approved timestamps), Persona Account ID capture, and environment tracking
    - **Legacy Fields** [CACHE ONLY]: `users.personaInquiryId`, `users.personaReferenceId`, `users.personaVerificationStatus`, `users.personaVerifiedAt` - Maintained for backward compatibility but `persona_inquiries` is authoritative
    - **Stable Reference IDs**: Uses `user_${userId}` pattern (no timestamps) to enable Persona's account consolidation and retry tracking across multiple verification attempts
  - **Backend Architecture**: 
    - **Config endpoint**: Provides templateId/environmentId/stable referenceId for modal initialization
    - **Inquiry creation**: Returns inquiryId and Persona Account ID from API response relationships
    - **Webhook handler**: Updates inquiry history table, backfills missing records for legacy data, dual lookup strategy (inquiryId preferred, referenceId fallback), captures Account ID when available
    - **Inquiry history API**: `/api/persona/inquiries` endpoint to fetch complete verification attempt history per user
    - **Status check**: Fetches latest status from Persona API and updates cache fields
  - **Frontend Integration**: Persona Client SDK v5.1.2 with direct template initialization (modal approach - no iframe blocking). Loads **synchronously** (no async attribute) from https://cdn.withpersona.com/dist/persona-v5.1.2.js to prevent white screen race conditions on first modal load
  - **Security Implementation**: Removed X-Frame-Options header (CSP frame-src controls iframe sources). Proper CSP wildcards (`*.video-dns.com`), POST request body handling for edge infrastructure compatibility. **Permissions-Policy header** configured for camera access: `camera=(self "https://*.withpersona.com")` to enable Government ID and Selfie verification per Persona security requirements
  - **Modal Flow with Persistence**: GET /api/persona/config → Initialize Persona.Client with templateId/environmentId/referenceId → Opens modal overlay → onComplete: POST /api/persona/save-inquiry (stores inquiryId) → POST /api/persona/complete (validates ownership) → Success only if both persist. Comprehensive error handling aborts flow on failure
  - **Account Consolidation**: Stable reference IDs enable Persona to consolidate all verification attempts under single Persona Account, tracks Account ID in inquiry history for proper user identity management
  - **Dashboard Integration**: All talent dashboards display verification status with "Identity Verified" StatusCheck component
  - **Environment Configuration**: Automatic environment detection (sandbox vs production) based on API key prefix. Supports manual override via `PERSONA_ENVIRONMENT` variable. Validates configuration on startup with mismatch warnings. Full documentation in `docs/PERSONA_ENVIRONMENT_SETUP.md`
  - **Environment Variables**: `PERSONA_API_KEY`, `PERSONA_ENVIRONMENT_ID`, `PERSONA_TEMPLATE_ID`, `PERSONA_ENVIRONMENT` (optional)
  - **Verification States**: pending, created, needs-review, approved, declined (synced via webhooks)
  - **Routes**: `/verify-identity` page for all talent roles, backend routes at `/api/persona/*`

## External Dependencies
- **OpenAI API**: For AI matching, brief analysis, and content processing.
- **BoldSign API**: For digital signature and agreement management.
- **OneSignal**: For multi-channel push notifications and email delivery.
- **Google Workspace Email**: For professional email delivery.
- **PostgreSQL**: Primary database.
- **TikTok API**: For OAuth authentication, user profile/stats fetching, and video content import using Display API endpoints.
- **Spotify API**: For OAuth authentication, fetching user's top artists/tracks, and music-based personality analysis.
- **Persona API**: For identity verification and KYC compliance with embedded verification flows and webhook status updates.
- **react-phone-number-input**: For international phone number input.
- **@dnd-kit/core & @dnd-kit/sortable**: For drag-and-drop functionality.
- **pdf-parse**: For PDF text extraction.
- **mammoth.js**: For Word document processing.
- **multer**: For file upload handling.
- **Natural Earth GeoJSON**: For geographic data.
- **@tanstack/react-query**: For API state management.
- **react-dropzone**: For document upload interface.
- **Canvas API**: For PDF-to-PNG conversion.
- **AbortController**: For request timeout management and cancellation.