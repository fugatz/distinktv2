# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform connecting clients with creative talent (directors, photographers, editors, creators) for commercial projects. It intelligently matches project briefs with compatible talent based on creative, technical, practical, and personal criteria. The platform streamlines the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion, aiming to provide a significant advantage in the creative industry.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Core Design Principles
The platform employs a multi-role architecture, standardizing processes and AI matching across all talent types while offering role-specific experiences. It emphasizes comprehensive profile schemas, questionnaire-driven data collection, and AI-powered analysis for multi-dimensional compatibility scoring.

### Frontend Architecture
- **Framework**: React 18 with TypeScript.
- **Build Tool**: Vite.
- **Styling**: Tailwind CSS with shadcn/ui.
- **State Management**: React Query.
- **Form Handling**: React Hook Form with Zod validation.
- **Interactive Elements**: Custom WebGL animations for loading states and an interactive world map.
- **Image System**: Standardized profile image management using `user.profileImageUrl` field with proper component priority ordering.

### Backend Architecture
- **Technology Stack**: Node.js/Express with TypeScript.
- **Authentication**: Production-grade session-based authentication with PostgreSQL persistence, multi-provider OAuth (Google, Apple), bcrypt password security, and role-based access control. Features environment-specific cookie configuration (secure: isProd || isReplit) with proper HTTPS handling and trust proxy settings.
- **Session Management**: Unified session system with both /api/me and /api/auth/me endpoints returning 200 for anonymous users, eliminating landing page 401 errors while maintaining protected route security. Implements cache prevention headers and standardized 'sid' cookie naming. **PRODUCTION VERIFIED** - Complete session regeneration, cookie persistence, and Passport deserialization working correctly. **HARDENED** - Session fixation prevention with regeneration before login, non-caching identity headers, and consistent response contracts.
- **File Serving**: Optimized static file serving with proper MIME types and atomic upload transactions, including base64 encoding workaround for persistent file uploads.
- **Security**: Production-grade security headers, CORS configuration with credentials support, and CSP policies.
- **API Design**: RESTful API with structured input/output leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations.
- **Diagnostics**: Comprehensive monitoring endpoints for route tracking, database pool status, and session debugging.
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing. Uses GPT-5-mini for cost-optimized high-frequency operations with reasoning token capabilities. Includes comprehensive output validation with regex patterns and schema enforcement. Features comprehensive prompt templates with database field substitution for all talent types. Enhanced with robust PDF thumbnail generation using PDF.js legacy build with dynamic imports, canvas rendering, and SVG fallbacks for document visualization. **SECURITY HARDENED** - Complete prompt injection protection with multi-layer input sanitization, real-time threat detection, and comprehensive security monitoring for all AI endpoints.
- **OneSignal Integration**: Complete availability check automation with email sequences, webhook tracking, admin management endpoints, cron job processing, and professional response forms. **Phase 1 Enhanced** - Comprehensive analytics system with event tracking, performance monitoring, real-time dashboard, A/B testing capabilities, and engagement scoring for all notification activities. **User Sync Complete** - Automated user synchronization across all registration flows (traditional, OAuth, admin-created) using Users API with external_id mapping, role-based segmentation tags, and email subscription management following recommended best practices. **Enhanced Projector Sync LIVE** - Comprehensive tag mapping with 16 segmentation tags (vs 5 previously), hash-based sync optimization preventing unnecessary API calls, role-specific data extraction from all profile tables, normalized location processing, and professional status tracking for precise audience targeting. **Language Enhancement Complete** - Added comprehensive language support across all talent role profiles (director, photographer, editor, creator) enabling sophisticated multilingual segmentation and messaging automation with proper schema integration and OneSignal projector sync. **Journey Automation PRODUCTION READY** - Complete welcome journey system with email verification flow: users receive simple verification email at registration, then OneSignal's journey system handles welcome messaging after verification. Email verification enforces name collection before sending and syncs complete personalization data (first_name, full_name, role tags) to OneSignal without duplicate emails. System includes database tracking (`users.welcome_event_sent_at`), idempotent operation, and comprehensive error handling. **SUBSCRIPTION FIX COMPLETE** - Always create email subscription during user sync (resolves OneSignal "requires subscription" error) with enabled flag controlling job alert preferences. Single API request includes all user data, tags, and subscription preventing timing issues and 404 errors. **NAME PERSONALIZATION COMPLETE** - All OneSignal messaging now receives proper first name extraction for "Hi [FirstName]" personalization with duplicate email prevention and production-ready journey automation.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Creator, Admin) with comprehensive profile schemas stored using JSONB.
- **Key Features**: Geographic matching, tag-based categorization for skills, and detailed questionnaire responses.
- **Image Storage**: Profile images stored in standardized `users.profileImageUrl` field.
- **Portfolio Schema Standardization**: All portfolio item schemas (director, photographer, editor, creator) now use standardized `imageUrl` and `thumbnailUrl` fields, eliminating TypeScript type mismatches and ensuring consistent UI behavior across all talent types.
- **Enhanced OneSignal Fields**: Cached location data (`homeCityNormalized`, `homeCountryCode`), sync optimization (`onesignalSyncHash`, `onesignalLastSyncedAt`), and communication preferences (`newsletterOptIn`, `jobAlertsOptIn`) for efficient segmentation. **Language Support** - All role profile tables now include standardized `languages` TEXT[] fields defaulting to ['English'] enabling multilingual talent segmentation and automated messaging in user's preferred language.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring (Creative, Technical, Practical, Personal), geographic compatibility, intelligent brief analysis, and budget-scope validation.
- **8-Phase Workflow**: Standardized project lifecycle from Draft to Completed.
- **Authentication & User Management**: Secure multi-provider authentication, comprehensive profile completion via questionnaires, and digital agreement management.
- **Document Processing**: AI-powered extraction of structured fields from PDF/Word documents for budget and scope analysis, including automatic PDF thumbnail generation.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows.
- **Notification System**: Comprehensive multi-channel push and email notification system with user preference management.
- **OneSignal Availability Automation**: Complete workflow automation for talent availability checks including email sequences, webhook tracking, admin management, and professional response forms.
- **Admin Dashboard**: Complete management interface with bulk operations, analytics, and real-time monitoring.
- **Tag Extraction System**: Comprehensive AI-powered tag detection and creation system for content.
- **TikTok Integration**: Complete TikTok Display API integration with OAuth authentication, content fetching, and portfolio import functionality. System enables creators to connect TikTok accounts and import their videos directly into portfolios using TikTok's Display API endpoints. **LIVE IN PRODUCTION** at distinkt.co with working OAuth endpoints (/api/auth/tiktok), Display API routes (/api/tiktok/videos, /api/tiktok/status), and domain verification active for TikTok app review process.

## External Dependencies
- **OpenAI API**: For AI-powered matching, brief analysis, and content processing.
- **BoldSign API**: For digital signature and agreement management.
- **OneSignal**: For multi-channel push notifications and email delivery.
- **Google Workspace Email**: For professional email delivery.
- **PostgreSQL**: Primary database.
- **TikTok API**: Complete Display API integration with OAuth authentication, user profile/stats fetching, and video content import. Features TikTok Login Kit for authentication and Display API for content management. Scopes: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`. Backend endpoints support video fetching and connection status checking.
- **react-phone-number-input**: For international phone number input.
- **@dnd-kit/core & @dnd-kit/sortable**: For drag-and-drop functionality.
- **pdf-parse**: For PDF text extraction.
- **mammoth.js**: For Word document processing.
- **multer**: For file upload handling.
- **Natural Earth GeoJSON**: For geographic data.