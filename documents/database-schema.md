# Distinkt.co Database Schema

## Core Authentication Tables

### sessions
Session storage for authentication
- `sid` (varchar, primary key)
- `sess` (jsonb, not null) 
- `expire` (timestamp, not null)
- Index: `IDX_session_expire` on expire

### replit_users  
Replit authentication users
- `id` (varchar, primary key)
- `email` (varchar, unique)
- `firstName` (varchar)
- `lastName` (varchar) 
- `profileImageUrl` (varchar)
- `role` (text) - UserRole enum
- `createdAt` (timestamp, default now)
- `updatedAt` (timestamp, default now)

### provider_users
OAuth provider users (Google, Apple, etc.)
- `id` (serial, primary key)
- `provider` (text, not null)
- `providerId` (text, not null)
- `email` (varchar)
- `firstName` (varchar)
- `lastName` (varchar)
- `profileImageUrl` (varchar)
- `role` (text) - UserRole enum
- `createdAt` (timestamp, default now)
- `updatedAt` (timestamp, default now)

### users
Main user table for traditional auth
- `id` (serial, primary key)
- `email` (text, not null, unique)
- `password` (text, not null)
- `role` (text, not null, default 'client') - UserRole enum
- `name` (text, not null)
- `createdAt` (timestamp, default now, not null)
- `profileImageUrl` (text)
- `verified` (boolean, default false)
- `status` (text, not null, default 'active') - UserStatus enum

## User Profile Tables

### director_profiles
Director-specific profile data
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `bio` (text)
- `location` (text)
- `website` (text)
- `availableForWork` (boolean, default true)
- `experienceLevel` (text)
- `portfolioUrls` (jsonb) - string[]
- `reelUrl` (text)
- `reelThumbnailUrl` (text)
- `photoUrl` (text)
- `gender` (text)
- `nationality` (text)
- `territories` (text)
- `dayRate` (integer)
- `passports` (jsonb) - string[]
- `instagramUrl` (text)
- `snapchatUrl` (text)
- `phoneNumber` (text)
- `immigrationStatus` (text)
- Agreement fields:
  - `agreementAccepted` (boolean, default false)
  - `agreementAcceptedDate` (timestamp)
  - `agreementAcceptedByAdmin` (boolean, default false)
  - `agreementVersion` (text)
  - `lastAgreementReminderSent` (timestamp)
- Electronic signature fields:
  - `signatureRequestId` (text)
  - `signatureUrl` (text)
  - `signatureStatus` (text, default 'not_started')
  - `signatureCompletedAt` (timestamp)
- Spotify integration:
  - `spotifyUsername` (text)
  - `allowPlaylistAnalysis` (boolean, default false)
  - `spotifyConnected` (boolean, default false)
  - `spotifyAccessToken` (text)
  - `spotifyRefreshToken` (text)
  - `spotifyTokenExpiry` (timestamp)
- Enhanced profile:
  - `pressContent` (text)
  - `extendedBio` (text)
  - `contactInfo` (text)
- Work authorization:
  - `visaDetails` (jsonb) - {country, type, expiration}[]
  - `workRestrictions` (text)

### client_profiles
Client-specific profile data
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `companyId` (integer) → companies.id
- `companyName` (text, not null)
- `industry` (text)
- `website` (text)
- `companySize` (text)
- `useCompanyResources` (boolean, default false)
- Agreement fields:
  - `agreementAccepted` (boolean, default false)
  - `agreementAcceptedDate` (timestamp)
- Electronic signature fields:
  - `signatureRequestId` (text)
  - `signatureUrl` (text)
  - `signatureCompletedAt` (timestamp)
  - `signatureStatus` (text, default 'not_started')

## Company Management

### companies
Company/organization profiles
- `id` (serial, primary key)
- `name` (text, not null)
- `clientType` (text) - Agency, Production Company, Brand, Producer
- `industry` (text)
- `website` (text)
- `companySize` (text)
- `logo` (text)
- `createdAt` (timestamp, default now, not null)
- `updatedAt` (timestamp, default now, not null)
- Brand information:
  - `brandHistory` (text)
  - `brandGuidelines` (text)
  - `styleGuide` (text)
  - `previousWork` (jsonb) - string[]
- `createdBy` (integer) → users.id

### company_members
User-company relationships
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `companyId` (integer, not null) → companies.id
- `role` (text, default 'member', not null)
- `joinedAt` (timestamp, default now, not null)
- `invitedBy` (integer) → users.id

### team_members
Team member management
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `companyId` (integer, not null) → companies.id
- `role` (text, default 'member')
- `permissions` (jsonb) - string[]
- `invitedBy` (integer) → users.id
- `joinedAt` (timestamp, default now)

## Project Management

### projects
Main project table
- `id` (serial, primary key)
- `clientId` (integer, not null) → users.id
- `companyId` (integer) → companies.id
- `title` (text, not null)
- `description` (text)
- `status` (text, default 'draft')
- `projectType` (text)
- `budgetMin` (integer)
- `budgetMax` (integer)
- `budgetCurrency` (text, default 'USD')
- `deadline` (date)
- `location` (text)
- `createdAt` (timestamp, default now, not null)
- `updatedAt` (timestamp, default now, not null)
- AI-extracted fields:
  - `keyInsights` (text)
  - `creativeDirection` (text)
  - `campaignProposition` (text)
  - `toneAndManner` (text)
  - `briefSummary` (text)
  - `extractedTags` (jsonb) - string[]
- Enhanced budget analysis:
  - `budgetStatus` (text, default 'unconfirmed')
  - `budgetNotes` (text)
  - `budgetContextualFactors` (jsonb)
- Analytics:
  - `briefProcessingTime` (integer)
  - `extractionConfidence` (real)
  - `aiModel` (text, default 'gpt-4o')

### project_documents
Document attachments for projects
- `id` (serial, primary key)
- `projectId` (integer, not null) → projects.id
- `filename` (text, not null)
- `originalName` (text, not null)
- `mimeType` (text, not null)
- `size` (integer, not null)
- `uploadedAt` (timestamp, default now, not null)

### project_shortlists
Director shortlists for projects
- `id` (serial, primary key)
- `projectId` (integer, not null) → projects.id
- `directorId` (integer, not null) → users.id
- `addedAt` (timestamp, default now, not null)
- `addedBy` (integer, not null) → users.id
- `notes` (text)
- `status` (text, default 'pending')

## Tagging System

### tags
Global tag definitions
- `id` (serial, primary key)
- `name` (text, not null, unique)
- `category` (text)

### director_tags
Director-tag relationships
- `directorId` (integer, not null) → director_profiles.id
- `tagId` (integer, not null) → tags.id
- Primary key: (directorId, tagId)

### project_tags
Project-tag relationships  
- `projectId` (integer, not null) → projects.id
- `tagId` (integer, not null) → tags.id
- Primary key: (projectId, tagId)

## Questionnaire System

### questionnaire_responses
Questionnaire response data
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `questionId` (text, not null)
- `response` (jsonb, not null)
- `submittedAt` (timestamp, default now, not null)

### director_open_ended_responses
Director questionnaire responses
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `questionKey` (text, not null)
- `response` (text, not null)
- `submittedAt` (timestamp, default now, not null)

### director_questionnaires
Director questionnaire completion tracking
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `responses` (jsonb, not null)
- `completedAt` (timestamp, default now, not null)
- `version` (text, default '1.0')

## Music Integration

### director_music_preferences
Director music preference data
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `spotifyPlaylistId` (text)
- `playlistName` (text)
- `playlistDescription` (text)
- `trackCount` (integer)
- `genres` (jsonb) - string[]
- `audioFeatures` (jsonb)
- `topArtists` (jsonb) - string[]
- `moodProfile` (jsonb)
- `lastAnalyzed` (timestamp)
- `analysisVersion` (text, default '1.0')
- `createdAt` (timestamp, default now)
- `updatedAt` (timestamp, default now)

### director_music_analysis
Music analysis results
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `spotifyPlaylistId` (text)
- `analysisData` (jsonb, not null)
- `confidence` (real, default 0.0)
- `version` (text, default '1.0')
- `processedAt` (timestamp, default now)

### project_music_references
Music references for projects
- `id` (serial, primary key)
- `projectId` (integer, not null) → projects.id
- `referenceType` (text, not null)
- `spotifyTrackId` (text)
- `trackName` (text)
- `artistName` (text)
- `description` (text)
- `audioFeatures` (jsonb)
- `addedAt` (timestamp, default now)

### music_compatibility_scores
Music compatibility between directors and projects
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `projectId` (integer, not null) → projects.id
- `compatibilityScore` (real, not null)
- `matchingFactors` (jsonb)
- `calculatedAt` (timestamp, default now)

## Analytics & AI

### ai_extraction_analytics
AI extraction performance tracking
- `id` (serial, primary key)
- `projectId` (integer) → projects.id
- `extractionTimeMs` (integer, not null)
- `fieldsExtracted` (integer, not null)
- `confidenceScores` (jsonb) - Record<string, number>
- `userModifications` (jsonb) - Record<string, any>
- `documentType` (text)
- `documentSizeBytes` (integer)
- `processingModel` (text, default 'gpt-4o')
- `errorDetails` (jsonb)
- `benchmarkDataGenerated` (boolean, default false)
- `scopeWarningsTriggered` (integer, default 0)
- `valueOptimizationsCount` (integer, default 0)
- `similarityScore` (real)
- `createdAt` (timestamp, default now, not null)

### matching_analytics
Director-project matching analytics
- `id` (serial, primary key)
- `projectId` (integer) → projects.id
- `directorId` (integer) → director_profiles.id
- `compatibilityScore` (real, not null)
- `matchingFactors` (jsonb) - {budget, location, style, experience, availability}
- `selectedForShortlist` (boolean, default false)
- `clientFeedback` (text)
- `directorResponse` (text)
- `finalOutcome` (text)
- `createdAt` (timestamp, default now, not null)

### performance_cache
Performance optimization cache
- `id` (serial, primary key)
- `cacheKey` (text, not null, unique)
- `cacheData` (jsonb, not null)
- `documentHash` (text)
- `expiresAt` (timestamp, not null)
- `hitCount` (integer, default 0)
- `createdAt` (timestamp, default now, not null)
- `updatedAt` (timestamp, default now, not null)

## Feedback & Reviews

### reel_feedback
Feedback on director reels
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `projectId` (integer, not null) → projects.id
- `feedbackType` (text, not null) - thumbs_up, thumbs_down, neutral
- `comments` (text)
- `createdAt` (timestamp, default now, not null)

### treatment_feedback
Feedback on director treatments
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `projectId` (integer, not null) → projects.id
- `rating` (integer, not null)
- `comments` (text)
- `createdAt` (timestamp, default now, not null)

## Curation System

### director_curation_status
Director curation tracking
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `projectId` (integer, not null) → projects.id
- `status` (text, not null) - added, removed, unchanged
- `curatedBy` (integer, not null) → users.id
- `reason` (text)
- `createdAt` (timestamp, default now, not null)

### curation_notes
Curation notes and comments
- `id` (serial, primary key)
- `directorId` (integer, not null) → director_profiles.id
- `projectId` (integer, not null) → projects.id
- `note` (text, not null)
- `createdBy` (integer, not null) → users.id
- `createdAt` (timestamp, default now, not null)

### curation_metrics
Curation performance metrics
- `id` (serial, primary key)
- `projectId` (integer, not null) → projects.id
- `totalDirectorsReviewed` (integer, default 0)
- `directorsAdded` (integer, default 0)
- `directorsRemoved` (integer, default 0)
- `averageReviewTime` (real)
- `createdAt` (timestamp, default now, not null)

## System Management

### system_settings
System-wide configuration
- `id` (serial, primary key)
- `key` (text, not null, unique)
- `value` (jsonb, not null)
- `createdAt` (timestamp, default now, not null)
- `updatedAt` (timestamp, default now, not null)

### feature_flags
Feature flag management
- `id` (serial, primary key)
- `name` (text, not null, unique)
- `enabled` (boolean, default false)
- `description` (text)
- `createdAt` (timestamp, default now)

### signature_requests
Electronic signature tracking
- `id` (serial, primary key)
- `userId` (integer, not null) → users.id
- `documentType` (text, not null)
- `signatureRequestId` (text, not null)
- `status` (text, default 'pending')
- `signedAt` (timestamp)
- `createdAt` (timestamp, default now)

## Enums

### UserRole
- director
- client  
- admin
- team_member

### UserStatus
- active
- inactive
- suspended
- archived

### FeedbackType
- thumbs_up
- thumbs_down
- neutral

### CurationStatus
- added
- removed
- unchanged