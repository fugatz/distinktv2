# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform connecting clients with creative talent (directors, photographers, editors, creators) for commercial projects. Its core purpose is to intelligently match project briefs with compatible talent across creative, technical, practical, and personal dimensions. The platform streamlines the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion. Distinkt.co aims to revolutionize creative talent acquisition by leveraging advanced AI to optimize compatibility and efficiency, offering a significant market advantage in the creative industry.

## Recent Updates (August 2025)
- **CRITICAL: PostgreSQL Session Store Migration Complete**: Replaced memory-based sessions with PostgreSQL for production persistence across deployments and restarts
- **Enhanced Authentication Reliability**: Added `req.session.save()` calls to all authentication flows (login, registration, Google OAuth, Apple OAuth, role setting)
- **Session Configuration Optimized**: Configured `resave: false` and `saveUninitialized: false` for PostgreSQL store, automatic session cleanup every 15 minutes
- **Production Security Enhanced**: SSL configuration, secure cookies, proper CORS settings, and comprehensive session debugging capabilities
- **Authentication Infrastructure Hardened**: Sessions now survive server restarts, deployments, and high-traffic loads with PostgreSQL backing
- **Debug Tooling Enhanced**: Expanded `/api/debug-session` endpoint with comprehensive session state logging and authentication troubleshooting
- **Image Upload System Fixed**: Completely resolved image upload issues by removing all problematic remove buttons from profile components
- **Creator Profile Management Complete**: Full creator profile editing system implemented with proper API endpoints
- **Multi-Role Support**: Platform now supports all four talent types (directors, photographers, editors, creators) with consistent functionality

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Core Design Principles
The platform follows a multi-role architecture, standardizing processes and AI matching across all talent types while providing role-specific experiences where necessary. Emphasis is placed on comprehensive profile schemas, questionnaire-driven data collection, and AI-powered analysis for multi-dimensional compatibility scoring.

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS with shadcn/ui for consistent UI components
- **State Management**: React Query for server state management and caching
- **Form Handling**: React Hook Form with Zod validation
- **Interactive Elements**: Custom WebGL animations (AILoadingOrbWebGL, AILoadingModal) for loading states, enhanced animated tabs, and interactive world map for location preferences.

### Backend Architecture
- **Technology Stack**: Node.js/Express with TypeScript
- **Authentication**: Session-based with PostgreSQL session storage, multi-provider support (Replit, OAuth - Google, Apple), and role-based access control.
- **API Design**: RESTful API with structured input/output leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations and schema management.
- **AI Integration**: OpenAI GPT-4.1 for intelligent matching, brief analysis, and document processing.

### Database Architecture
- **Database**: PostgreSQL 16
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Admin) with comprehensive profile schemas stored using JSONB for flexible data structures.
- **Key Features**: Geographic matching with location strategies (anywhere, inclusive, exclusive, home_base_only), tag-based categorization for skills and specializations, and detailed questionnaire responses.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts and parallel processing. Utilizes multi-dimensional scoring (Creative, Technical, Practical, Personal) and geographic compatibility. Includes intelligent brief analysis and budget-scope validation.
- **8-Phase Workflow**: Standardized project lifecycle from Draft to Completed, including AI Matching, Admin Review, Availability Checks, Client Review, Treatments, and Awarding.
- **Authentication & User Management**: Secure multi-provider authentication, comprehensive profile completion via questionnaires, and digital agreement management with BoldSign.
- **Document Processing**: AI-powered extraction of structured fields from PDF/Word documents, supporting multi-format content and providing intelligence for budget and scope analysis.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows via BoldSign API, with real-time status updates and audit trails.
- **Notification System**: Comprehensive multi-channel push and email notification system with user preference management.

## External Dependencies
- **OpenAI API**: GPT-4.1 for all AI-powered matching, brief analysis, and content processing.
- **BoldSign API**: Digital signature and agreement management.
- **OneSignal**: Multi-channel push notification system and email delivery.
- **Google Workspace Email**: Professional email delivery via nodemailer.
- **PostgreSQL**: Primary database.
- **react-phone-number-input**: International phone number input and validation.
- **@dnd-kit/core & @dnd-kit/sortable**: Drag-and-drop functionality for portfolio reordering.
- **pdf-parse**: PDF text extraction.
- **mammoth.js**: Word document processing.
- **multer**: File upload handling.
- **Natural Earth GeoJSON**: Geographic data for interactive world map.