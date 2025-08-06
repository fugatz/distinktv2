# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform designed to connect clients with creative talent (directors, photographers, editors, creators) for commercial projects. Its primary goal is to intelligently match project briefs with compatible talent based on creative, technical, practical, and personal criteria. The platform aims to streamline the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion, offering a significant advantage in the creative industry.

## 🚨 WARNING TO REPLIT AI / AUTOMATIONS

**CRITICAL PRODUCTION PROTECTION:**
Do NOT enable proxy logic in production environments.
Ensure `ENABLE_LIVE_PROXY` is ONLY true when `NODE_ENV === 'development'`

Any change that enables proxy in live production = breaks image loading system.

Use the DEV_ONLY() function for development-only features:
```javascript
function DEV_ONLY(): boolean {
  return process.env.NODE_ENV === 'development';
}
```

## Image System Best Practices
**Critical Rule**: Always prioritize `user.profileImageUrl` over legacy `*_profiles.photoUrl` fields in all components.

**Correct Pattern:**
```javascript
// ✅ CORRECT - Check user field first
const imageUrl = user?.profileImageUrl || profile?.photoUrl;
```

**Wrong Pattern (causes bugs):**
```javascript
// ❌ WRONG - Don't check profile field first  
const imageUrl = profile?.photoUrl || user?.profileImageUrl;
```

**Files to check when adding new image components:**
- `client/src/hooks/use-profile-image.ts` - Main image priority logic
- All portfolio pages - Should use corrected priority
- Admin components - Should prioritize user field
- Profile edit pages - Must use standardized priority

## Recent Changes
- **August 6, 2025**: **Critical Image MIME Type Fix - Production Issue Resolved** - Fixed critical issue where images served as HTML instead of proper JPEG/PNG content type in production. Root cause: Express static file serving was intercepting image requests before custom routes could set proper Content-Type headers. Disabled conflicting static middleware for image files and ensured custom image routes in routes.ts take priority. Images now serve with correct `image/jpeg` headers instead of `text/html`, fixing browser rendering and direct URL access.
- **August 6, 2025**: **Production Protection System Implemented** - Added comprehensive safeguards to prevent automated systems from breaking production functionality. Created `shared/dev-utils.ts` with DEV_ONLY(), PROD_ONLY(), and GUARD_DEV_ONLY() functions to protect critical environment-dependent features. Added prominent warning section in replit.md specifically targeting AI automations. System now blocks proxy enablement in production and provides safe environment variable validation. Essential protection against automated "fixes" that could compromise live systems.
- **August 5, 2025**: **Image Priority Fix - System-Wide Profile Photo Display Issue Resolved** - Fixed critical issue where components were displaying old cached profile photos instead of latest uploads. Root cause: Components were checking outdated `directorProfile.photoUrl` field before standardized `user.profileImageUrl` field. Applied priority fix across director profile edit, portfolio pages, photographer hooks, admin curation, sidebar avatar components, and public portfolio APIs. Updated both frontend components and backend API endpoints (`/api/portfolio/:slug` and `/api/public/directors/:id/portfolio`) to prioritize `user.profileImageUrl || profile.photoUrl`. Required fresh build deployment to resolve browser caching. All profile image displays now prioritize the standardized user field containing latest uploads.
- **August 5, 2025**: **Profile Photo Upload System Completely Standardized** - Fixed critical issue where profile photos weren't loading and standardized all upload systems to use `profileImageUpload` instead of old `photoUpload`. Updated all frontend endpoints from `/api/directors/:id/photo` to `/api/directors/:id/profile-image`, changed form field names from `photo` to `profileImage`, and deprecated old upload routes. Enhanced upload system with comprehensive file verification, atomic transactions, rollback mechanisms, file integrity checks, zero-size detection, and proper error handling to prevent database corruption. Added backward compatibility to accept both field names during transition. System now prevents database updates unless file is successfully saved and verified on disk.
- **August 5, 2025**: **Role-Based Tag Visibility System Implemented** - Implemented sophisticated tag visibility management with role-based filtering. Experience tags (Junior, Mid-level, Senior, Expert, 1-3 Years, 4-7 Years, 8-12 Years, 12+ Years) are now restricted to clients and admins only, since talent users have their own experience dropdown selectors. Added visibilityRoles JSONB field to tags schema, updated API endpoints to filter tags by user role, and enhanced Professional Links form to fetch award tags dynamically from database instead of hardcoded values. System now properly displays 5 new award tags (British Arrows, Creative Circle, Cresta, Kinsale Sharks, Ciclope) with Self categorization. Merged duplicate award categories by moving all "Award" tags into "Awards" category for consistency.
- **August 5, 2025**: **Questionnaire Form Repopulation Fix Implemented Across All Roles** - Fixed critical issue where Career and About You sections (and other forms) wouldn't display saved content without logout/login. Added React Query cache invalidation to all 9 questionnaire form components after successful mutations. The fix applies universally to Directors, Photographers, Editors, and Creators since they all use the same shared form components via EnhancedQuestionnaire. Enhanced WorkflowStatus counter to fetch match data directly from API endpoints for accurate counts.
- **August 5, 2025**: **AI Matching System Fully Operational** - Resolved critical issues blocking AI talent matching. Fixed photographer equipment data type error (JSONB object vs string), upgraded OpenAI model to gpt-4o, enhanced JSON response parsing, and added explicit format requirements to prompts. System now successfully generates intelligent matches with detailed reasoning and scores. Fixed project approval workflow to use 'matching' status for admin interface visibility.
- **August 4, 2025**: Fixed admin project approval functionality. Added missing `/api/admin/projects/:id/approve` and `/api/admin/projects/:id/reject` endpoints to handle project review workflow. Admin users can now properly approve pending projects from the review interface, updating status from 'pending_review' to 'matching' for AI processing.
- **August 4, 2025**: Implemented enterprise-grade password reset system following security best practices. Features include: secure token generation (1-hour expiry), enhanced password validation (8+ chars, uppercase, lowercase, number, special character), rate limiting (1 request per 15 minutes per email), audit logging with IP/user agent tracking, and automatic confirmation emails from support@distinkt.co. Routes: `/api/auth/forgot-password` and `/api/auth/reset-password`. Production-ready with environment-aware domain handling. Fixed location selector radio button issues in creator profile edit by restructuring label associations and adding direct click handlers.
- **August 4, 2025**: Enhanced client dashboard design with modern card-style layout. Added rounded corners (rounded-2xl) and larger gaps (gap-6) between dashboard sections for improved visual hierarchy. Updated project counting logic to include 'pending_review' status in active projects and added real-time cache invalidation when new projects are created. Dashboard now displays proper project counts with immediate updates.
- **August 4, 2025**: Implemented friendly portfolio URLs with automatic slug generation. All talent users now have clean URLs like `/portfolio/steve_green` instead of `/portfolio/director/60`. Fixed React Query array-style queryKey issue that was causing incorrect API calls. System works across all talent types (directors, photographers, editors, creators) with 8 users successfully assigned slugs. Updated all role layout components to use slug-based links and added automatic slug generation for new users.
- **August 4, 2025**: Fixed client dashboard redirect issue. Changed all client authentication redirects from `/client/dashboard` to `/client/` to preserve existing dependencies. Updated login.tsx, authProviders.ts, agreement-complete.tsx, client-profile-create.tsx, useBoldSignHandler.ts, and constants.ts. Client users now properly redirect to the correct dashboard route.
- **August 4, 2025**: Fixed authenticated user redirect issue on homepage. Users were landing on homepage instead of their role-specific dashboards due to incorrect authentication hook imports and session domain mismatch. Fixed useAuth import path and corrected API endpoint from `/api/auth/me` to `/api/me`. Authentication redirect now works properly when accessing via the Replit domain URL.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### Core Design Principles
The platform employs a multi-role architecture, standardizing processes and AI matching across all talent types while offering role-specific experiences. It emphasizes comprehensive profile schemas, questionnaire-driven data collection, and AI-powered analysis for multi-dimensional compatibility scoring.

### Frontend Architecture
- **Framework**: React 18 with TypeScript.
- **Build Tool**: Vite, optimized for Replit with async defineConfig and output to `dist/public/`.
- **Development Tools**: Replit-specific plugins for enhanced development.
- **Styling**: Tailwind CSS with shadcn/ui for consistent UI.
- **State Management**: React Query for server state management.
- **Form Handling**: React Hook Form with Zod validation.
- **Interactive Elements**: Custom WebGL animations for loading states and an interactive world map.
- **Image System**: Standardized profile image management using `user.profileImageUrl` field with proper component priority ordering.

### Backend Architecture
- **Technology Stack**: Node.js/Express with TypeScript and ES module compatibility.
- **Authentication**: Production-grade session-based authentication with PostgreSQL persistence, multi-provider OAuth (Google, Apple), bcrypt password security, and role-based access control.
- **File Serving**: Optimized static file serving with proper MIME types, conditional security headers, and atomic upload transactions. Dynamic photo serving uses environment-aware endpoints for consistent path resolution.
- **Security**: Production-grade security headers, CORS configuration, and CSP policies.
- **API Design**: RESTful API with structured input/output leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations.
- **AI Integration**: OpenAI GPT-4.1 for intelligent matching, brief analysis, and document processing.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Admin) with comprehensive profile schemas stored using JSONB.
- **Key Features**: Geographic matching, tag-based categorization for skills, and detailed questionnaire responses.
- **Image Storage**: Profile images stored in standardized `users.profileImageUrl` field. Legacy `*_profiles.photoUrl` fields deprecated but maintained for backward compatibility.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring (Creative, Technical, Practical, Personal), geographic compatibility, intelligent brief analysis, and budget-scope validation.
- **8-Phase Workflow**: Standardized project lifecycle from Draft to Completed.
- **Authentication & User Management**: Secure multi-provider authentication, comprehensive profile completion via questionnaires, and digital agreement management.
- **Document Processing**: AI-powered extraction of structured fields from PDF/Word documents for budget and scope analysis.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows via BoldSign API.
- **Notification System**: Comprehensive multi-channel push and email notification system with user preference management.

## External Dependencies
- **OpenAI API**: For AI-powered matching, brief analysis, and content processing.
- **BoldSign API**: For digital signature and agreement management.
- **OneSignal**: For multi-channel push notifications and email delivery.
- **Google Workspace Email**: For professional email delivery.
- **PostgreSQL**: Primary database.
- **TikTok API**: Pending approval for thumbnail and content access (currently blocked by CDN restrictions).
- **react-phone-number-input**: For international phone number input.
- **@dnd-kit/core & @dnd-kit/sortable**: For drag-and-drop functionality.
- **pdf-parse**: For PDF text extraction.
- **mammoth.js**: For Word document processing.
- **multer**: For file upload handling.
- **Natural Earth GeoJSON**: For geographic data.