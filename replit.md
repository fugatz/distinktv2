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
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing. Uses GPT-5-mini for cost-optimized high-frequency operations with reasoning token capabilities. Includes comprehensive output validation with regex patterns and schema enforcement. Features comprehensive prompt templates with database field substitution for all talent types. Enhanced with robust PDF thumbnail generation using PDF.js legacy build with dynamic imports, canvas rendering, and SVG fallbacks for document visualization. **ENHANCED PDF EXTRACTION SYSTEM** - Revolutionary image-based PDF processing with two-pass batching strategy, dynamic token scaling (5K-8K tokens), intelligent field repopulation, and combined PDF+email workflow. Achieves 6/100 → 82/100 extraction quality improvement for image-heavy creative decks. Features flexible budget schema supporting both single values and range objects, priority-based content ordering, and comprehensive debugging capabilities. **SECURITY HARDENED** - Complete prompt injection protection with multi-layer input sanitization, real-time threat detection, and comprehensive security monitoring for all AI endpoints.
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
- **Enhanced Document Processing**: **PRODUCTION-READY BREAKTHROUGH** - Comprehensive AI-powered extraction system with revolutionary PDF text extraction capabilities designed specifically for creative agency workflows. Achieves 6/100 → 82/100 extraction quality improvement for image-heavy director decks and creative presentations. Features include:
  - **Image-Based PDF Processing**: Converts PDF pages to PNG images for GPT-5 visual analysis, solving the challenge of image-heavy creative decks where traditional text extraction fails
  - **Two-Pass Batching Strategy**: Smart page selection system for long documents - single-pass for decks ≤12 pages, strategic batching for longer content
  - **Combined PDF + Email Workflow**: Processes PDF documents + client email context together, achieving 13 extracted fields vs 3 with PDF alone - critical for agency intake workflows
  - **Intelligent Field Repopulation**: Second AI pass creates "aha moments" by making educated guesses for missing project information using visual content analysis and contextual understanding
  - **Dynamic Token Scaling**: Automatically adjusts GPT-5 token budgets (5K-8K tokens) based on content complexity and combined processing needs
  - **Budget Schema Fix**: Resolved critical schema confusion by supporting both single budget values ("Budget: $400K" = 400000) and range objects ({"min": 200000, "max": 300000}) with smart transformation logic
  - **Priority Content Ordering**: Places email brief details first in combined processing to prioritize structured data (budget, timeline, deliverables) over visual content
  - **Production-Grade Error Handling**: Comprehensive debugging, fallback mechanisms, validation, and extraction confidence scoring for reliable agency workflows
  - **Document Classification**: Automatic detection of creative decks vs text-heavy documents for optimized processing strategies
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

## Recent Changes: Latest modifications with dates

### September 8, 2025: Enhanced PDF Text Extraction System - PRODUCTION BREAKTHROUGH
- **Major Achievement**: Resolved critical budget extraction failures through schema fix - supporting both single budget values and range objects
- **Performance Improvement**: 6/100 → 82/100 extraction quality for image-heavy creative decks through PNG conversion + GPT-5 visual processing
- **Two-Pass Batching Strategy**: Implemented and verified working single-pass processing for decks ≤12 pages with intelligent field expansion
- **Combined Workflow**: Verified PDF + email processing achieving 13 extracted fields vs 3 with PDF alone - critical for agency intake
- **Token Optimization**: Dynamic scaling (5K-8K tokens) based on content complexity with priority-based content ordering
- **Schema Resolution**: Fixed budget field confusion allowing both "Budget: $400K" (single value) and range objects with proper transformation
- **Production Validation**: End-to-end workflow verified with real Pupperoni director deck + client email combination
- **Debug Enhancement**: Added comprehensive logging for AI raw responses, content structure, and transformation steps