# Distinkt.co Platform Documentation

## Introduction

Distinkt.co is an AI-powered global director matchmaking platform that connects commercial directors with clients through intelligent project matching and personalized collaboration tools. This documentation serves as a comprehensive guide to the platform's architecture, features, and implementation details.

## Core Documentation

- [Database Schema](database-schema.md): Comprehensive overview of the database structure, tables, relationships, and recent updates.
- [API Routes](api-routes.md): Complete API reference with endpoints, authentication requirements, and example responses.
- [User Archiving System](user-archiving.md): Detailed documentation of the user archiving ("soft delete") functionality.
- [Director Agreements](director-agreements.md): Documentation of the director agreement acceptance and tracking system.

## Key Features

### User Management

- Multi-role user system (directors, clients, admins)
- User status tracking (active, inactive, suspended, archived)
- Secure authentication with session management
- Admin-controlled user verification

### Director Profiles

- Comprehensive profile information
- Portfolio and showreel management
- Director questionnaire for style and preference tracking
- Agreement acceptance tracking
- Detailed tagging system

### Project Management

- Project creation and lifecycle tracking
- Brief submission and management
- Budget and timeline tracking
- Location and production requirements

### AI-Powered Matching

- Intelligent director-project matching
- Match score calculation and analysis
- Customizable matching criteria
- Automated shortlist generation

### Director Selection Process

- Shortlisting with director availability tracking
- Treatment submission system
- Client review and feedback tools
- Winner selection and notification

### Communication System

- Internal messaging with context awareness
- Admin moderation capabilities
- Automated notifications
- Message flagging system

## Recent Updates (04/27/2025)

### User Archiving System
- Added soft delete functionality through user status field
- Implemented comprehensive checks in authentication system
- Created account recovery workflow for archived users

### Director Agreement System
- Added agreement acceptance tracking with timestamps
- Implemented admin-assisted acceptance capability
- Created agreement status dashboard for administrators
- Fixed UI issue with Info icon import in status component

## Getting Started

### For Developers

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables (see `.env.example`)
4. Start the development server: `npm run dev`

### For Administrators

1. Access the admin dashboard at `/admin`
2. Use the admin credentials: admin@distinkt.co / admin123
3. Review platform metrics on the dashboard
4. Manage users, director agreements, and projects

## Technical Stack

- **Frontend**: React.js with TypeScript, Tailwind CSS
- **Backend**: Node.js with Express
- **Database**: PostgreSQL with Row-Level Security (RLS)
- **ORM**: Drizzle ORM
- **State Management**: React Query
- **UI Components**: Shadcn/UI
- **AI Integration**: OpenAI API
- **File Storage**: Server-based with structured directories for uploads, agreements, and user assets.