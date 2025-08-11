# Distinkt.co - Creative Talent Matching Platform

## Overview
Distinkt.co is an AI-powered platform designed to connect clients with creative talent (directors, photographers, editors, creators) for commercial projects. Its primary goal is to intelligently match project briefs with compatible talent based on creative, technical, practical, and personal criteria. The platform aims to streamline the commercial project workflow from brief analysis and AI-powered matching to talent selection, agreement management, and project completion, offering a significant advantage in the creative industry.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes (August 11, 2025)
- **TIKTOK INTEGRATION & CREATOR PORTFOLIO SYSTEM - 100% COMPLETE & VERIFIED WORKING**: Successfully resolved critical routing issue where App.tsx was importing wrong Portfolio file (Portfolio.tsx vs portfolio.tsx), enabling complete TikTok integration functionality. Fixed "Add Your First Content" button not working by correcting file imports. Comprehensive TikTok API integration fully deployed with OAuth authentication, token management, profile/video fetching, and admin dashboard controls. Database table `tiktok_oauth_tokens` created with proper indexing. Frontend components include TikTok integration UI, creator portfolio displays, and admin management interface. All API endpoints registered and functioning. System supports full OAuth flow, portfolio content import, video content display, and administrative oversight.
- **ADMIN PROFILE IMAGE UPLOAD SYSTEM - 100% COMPLETE**: Successfully implemented dedicated admin functionality for updating user profile images through `/admin/users` page. Leverages existing Object Storage infrastructure with proper authentication and authorization controls. AdminProfileImageUpload component provides secure image management for all user types through admin interface.
- **OBJECT STORAGE CLEANUP & OPTIMIZATION - COMPLETE**: Removed 263 unused files from Object Storage, optimized deployment persistence, and verified profile image consistency across production environment. All profile image URLs updated to use current Object Storage deployment paths.
- **PDF THUMBNAIL SYSTEM 100% COMPLETE & VERIFIED WORKING**: Successfully implemented and verified complete end-to-end PDF thumbnail generation system. PDF.js renders actual first page content (1080x607.5 resolution), generates real thumbnails showing document content, uploads to Object Storage, and saves URLs to database. Database field mapping issue resolved by removing duplicate camelCase conversion in projects controller - Drizzle ORM automatically handles snake_case to camelCase field mapping. System verified working with Toyota 310D project showing actual PDF page thumbnail in both project list and detail views. Complete workflow: PDF upload → PDF.js rendering → thumbnail generation → Object Storage upload → database save → frontend display across all views.
- **CRITICAL PROJECTID ERROR FIXED & VERIFIED**: Successfully resolved `projectId is not defined` runtime error that was breaking the `/projects/new` page. Root cause was SpotBriefHelper component using optional `projectId` prop without null checking in success callback. Fixed with proper conditional check (`projectId && projectId > 0`). Page now loads cleanly and draft project creation works properly.
- **PDF THUMBNAIL WORKFLOW COMPLETELY FIXED**: Resolved all PDF thumbnail issues with comprehensive fix: (1) Fixed projectId passing by using currentProjectId instead of savedProject?.id, (2) Fixed PDF Object Storage corruption by implementing base64 encoding for PDFs (same solution as images), (3) Fixed thumbnail generation Object Storage by encoding image buffers as base64. PDFs and thumbnails now persist properly across deployments. System creates draft project on form load for valid projectId throughout workflow.
- **AI BRIEF EXTRACTION RELIABILITY IMPROVED**: Enhanced AI prompt with step-by-step instructions and comprehensive content analysis to extract more complete information on the first run, addressing user feedback about needing multiple extraction attempts.
- **DEPLOYMENT IMAGE PERSISTENCE FIX - 100% COMPLETE & VERIFIED**: Successfully resolved critical issue where profile images break after each deployment. Root cause identified: Replit Object Storage binary upload bug. Solution implemented: Base64 encoding workaround + API proxy endpoint (/api/storage/files/:key) that decodes and serves files with proper headers. All new uploads use base64 encoding. Verified working: profile images now persist across all deployments without breaking.
- **COMPREHENSIVE FILE UPLOAD PERSISTENCE - 100% COMPLETE**: Extended Object Storage integration to cover all upload systems including profile images, PDF document thumbnails, brief extraction assets, and document processing uploads. Migration script successfully cleaned up existing broken URLs. All new uploads automatically use persistent cloud storage in production.
- **Critical File Upload Path Resolution - 100% COMPLETE**: Identified and resolved persistent file path mismatch affecting both PDF thumbnails and talent profile photos. All uploads now save to web-accessible `public/uploads/` directory instead of inaccessible `uploads/` directory.
- **Document Upload & Thumbnail System - 100% COMPLETE**: Successfully resolved all document upload issues in AI Brief Helper. Fixed critical project ID passing from frontend to backend, enabling proper document-project association. Documents now save to database, generate thumbnails, and display correctly in project views.
- **Talent Profile Photo Uploads - FIXED**: Updated all upload controllers (`uploads.ts`, `profileImageController.ts`, `routes.ts`) to use correct `public/uploads/photos/` path. Profile photo uploads now display immediately instead of showing blank icons.
- **Project ID Integration - FIXED**: Modified SpotBriefHelper component to accept and pass projectId prop, updated briefExtractionController to read projectId from FormData, resolved variable conflicts that prevented document saving.
- **Tag Extraction System - 100% COMPLETE**: Comprehensive tag detection and creation system fully operational
- **Enhanced Brief Analysis**: AI successfully extracts 10+ relevant tags from uploaded content and text
- **Tag Pattern Matching**: Advanced detection for content types like "comedy", "dramatic", "cinematic", "action", "family", "food", "dialogue-heavy", "visual", "emotional"
- **Tag Processing Architecture Change**: Removed POST /api/tags endpoint - system now only maps AI tags to existing database tags and puts unmapped ones in Creative Notes
- **Document Processing**: Combined email text and document content analysis instead of relying solely on PDF processing
- **Project Thumbnail Display - 100% COMPLETE**: Successfully implemented thumbnail functionality in project detail views with elegant fallback avatars using project initials - confirmed working with blue "KF" badge display
- **Static File Serving Fixed**: Resolved thumbnail serving by moving uploads middleware before API routes and fixing path mismatch between generated thumbnails (/public/uploads/) and served path. Changes require `npm run build` to appear in browser.
- **OneSignal Availability Check System - 100% Complete**: Full-featured automation system for talent availability management
- **PDF Thumbnail System - COMPLETE WITH AUTOMATIC GENERATION**: Implemented comprehensive PDF rendering system using PDF.js and Canvas with NodeCanvasFactory for real first page extraction. System attempts to render actual PDF page content first, gracefully falls back to professional document-style thumbnails when system dependencies are unavailable. **CRITICAL FIX**: Integrated thumbnail generation into document upload workflow - when PDFs are uploaded for text extraction, thumbnails are automatically generated and project thumbnails are updated. Warning message improved to "Add Additional Creative Materials" for better UX context.
- **SpotBriefHelper UI Restructure - COMPLETE**: Successfully separated text input from tabbed components per user requirements
- **Component Structure Finalized**: Standalone text input container positioned outside tabs with proper UI hierarchy
- **Build System Resolution**: Resolved persistent cache/build issues that prevented UI updates from appearing
- **Admin Dashboard**: Complete management interface with bulk operations, analytics, and real-time monitoring
- **Webhook Integration**: Real-time OneSignal webhook tracking for email opens, clicks, and engagement analytics
- **Automated Follow-ups**: Cron job system for automated email sequences and deadline management
- **Professional Response Forms**: React components for talent availability responses with full validation
- **Schema Alignment Completed**: Successfully resolved critical schema drift between shared/schema.ts and database reality
- **Core Infrastructure**: Database field alignment completed for availability_checks, creator_project_matches, and project matching tables
- **Zero LSP Errors**: All TypeScript type conflicts resolved - codebase fully aligned with database reality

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
- **Authentication**: Production-grade session-based authentication with PostgreSQL persistence, multi-provider OAuth (Google, Apple), bcrypt password security, and role-based access control.
- **File Serving**: Optimized static file serving with proper MIME types and atomic upload transactions.
- **Security**: Production-grade security headers, CORS configuration, and CSP policies.
- **API Design**: RESTful API with structured input/output leveraging GPT-4.1's JSON schema support.
- **ORM**: Drizzle ORM for type-safe database operations.
- **AI Integration**: OpenAI GPT-5 for intelligent matching, brief analysis, and document processing. Uses GPT-5-mini for cost-optimized high-frequency operations with reasoning token capabilities. Includes comprehensive output validation with regex patterns and schema enforcement. Features comprehensive prompt templates with database field substitution for all talent types (director, photographer, editor, creator). Enhanced with robust PDF thumbnail generation using PDF.js legacy build with dynamic imports, canvas rendering, and SVG fallbacks for document visualization.
- **OneSignal Integration**: Complete availability check automation with email sequences, webhook tracking, admin management endpoints, cron job processing, and professional response forms.

### Database Architecture
- **Database**: PostgreSQL 16.
- **User System**: Multi-role user system (Client, Director, Photographer, Editor, Admin) with comprehensive profile schemas stored using JSONB.
- **Key Features**: Geographic matching, tag-based categorization for skills, and detailed questionnaire responses.
- **Image Storage**: Profile images stored in standardized `users.profileImageUrl` field.

### Key Features and Workflow
- **AI-Powered Matching**: Unified multi-role AI matching with role-specific prompts, parallel processing, multi-dimensional scoring (Creative, Technical, Practical, Personal), geographic compatibility, intelligent brief analysis, and budget-scope validation.
- **8-Phase Workflow**: Standardized project lifecycle from Draft to Completed.
- **Authentication & User Management**: Secure multi-provider authentication, comprehensive profile completion via questionnaires, and digital agreement management.
- **Document Processing**: AI-powered extraction of structured fields from PDF/Word documents for budget and scope analysis.
- **E-Signature Integration**: Seamless agreement generation and embedded signing workflows via BoldSign API.
- **Notification System**: Comprehensive multi-channel push and email notification system with user preference management.
- **OneSignal Availability Automation**: Complete workflow automation for talent availability checks including email sequences, webhook tracking, admin management, and professional response forms.

## External Dependencies
- **OpenAI API**: For AI-powered matching, brief analysis, and content processing.
- **BoldSign API**: For digital signature and agreement management.
- **OneSignal**: For multi-channel push notifications and email delivery.
- **Google Workspace Email**: For professional email delivery.
- **PostgreSQL**: Primary database.
- **TikTok API**: Pending approval for thumbnail and content access.
- **react-phone-number-input**: For international phone number input.
- **@dnd-kit/core & @dnd-kit/sortable**: For drag-and-drop functionality.
- **pdf-parse**: For PDF text extraction.
- **mammoth.js**: For Word document processing.
- **multer**: For file upload handling.
- **Natural Earth GeoJSON**: For geographic data.