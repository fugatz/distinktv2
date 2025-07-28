# Distinkt.co Database Schema Documentation

## Overview

This document provides a comprehensive overview of the database schema for the Distinkt.co director matchmaking platform. The database is designed to support the core functionality of connecting commercial directors with clients through a guided matching approach, rather than self-directed browsing.

## Entity Relationship Diagram (ERD)

```
+----------------+       +-------------------+       +-------------------+
|     users      |       | director_profiles |       |  client_profiles  |
+----------------+       +-------------------+       +-------------------+
| id             |<----->| id                |       | id                |
| email          |       | userId            |<----->| userId            |
| password       |       | bio               |       | companyName       |
| role           |       | location          |       | industry          |
| name           |       | website           |       | website           |
| createdAt      |       | availableForWork  |       | companySize       |
| profileImageUrl|       | experienceLevel   |       +-------------------+
| verified       |       | portfolioUrls     |
| status         |       | reelUrl           |
+----------------+       | photoUrl          |
                         | gender            |
                         | nationality       |        +---------------+
                         | territories       |        |     tags      |
                         | dayRate           |        +---------------+
                         | passports         |        | id            |
                         | instagramUrl      |        | name          |
                         | snapchatUrl       |        | category      |
                         | phoneNumber       |        | type          |
                         | immigrationStatus |        +---------------+
                         | agreementAccepted |              ^
                         | agreementAcceptedDate |          |
                         | agreementAcceptedByAdmin |       |
                         | lastAgreementReminderSent |      |
                         +-------------------+        |
                                ^                    |
                                |                    |
                                v                    v
                         +----------------+    +----------------+
                         | director_tags  |    |  project_tags  |
                         +----------------+    +----------------+
                         | id             |    | id             |
                         | directorId     |    | projectId      |
                         | tagId          |    | tagId          |
                         +----------------+    +----------------+
                                                      |
                                                      v
+-----------------------+                     +----------------+
| director_questionnaire|                     |    projects    |
+-----------------------+                     +----------------+
| id                    |                     | id             |
| directorId            |                     | clientId       |
| visualStyles          |                     | title          |
| influencingDirectors  |                     | description    |
| influenceAspects      |                     | brief          |
| otherInfluences       |                     | creativeLinks  |
| projectTypeRankings   |                     | budgetMin      |
| projectTypesAvoid     |                     | budgetMax      |
| directingStyle        |                     | projectType    |
| talentApproach        |                     | location       |
| clientCollaboration   |                     | buildRequired  |
| developmentAreas      |                     | prelightDays   |
| projectScalePreference|                     | fullProductionBid |
| completionStatus      |                     | awardDate      |
+-----------------------+                     | deadline       |
                                              | createdAt      |
                                              | status         |
                                              +----------------+
                                                     |
     +-----------------------------------+------------+-------------+
     |                                   |                          |
     v                                   v                          v
+--------------------+         +--------------------+     +-------------------+
|director_project_interests|   |     shortlists     |     |  project_metrics  |
+--------------------+         +--------------------+     +-------------------+
| id                 |         | id                 |     | id                |
| projectId          |         | projectId          |     | projectId         |
| directorId         |         | directorId         |     | briefSubmissionDate|
| availabilityStatus |         | matchScore         |     | aiMatchingDate    |
| interestStatus     |         | selected           |     | adminReviewDate   |
| responseDate       |         | createdAt          |     | clientShortlistDate|
| invitationSentDate |         | notificationSentDate|    | treatmentsReceivedDate|
| followUpSentDate   |         | commitmentConfirmed|     | winnerSelectedDate|
| createdAt          |         | commitmentDate     |     | projectCompletedDate|
| availableFrom      |         | treatmentDeadline  |     | totalDirectorsMatched|
| availableTo        |         | isWinner           |     | totalDirectorsInterested|
| additionalNotes    |         | selectionDate      |     | totalDirectorsShortlisted|
+--------------------+         | notifiedOfSelection|     | totalTreatmentsSubmitted|
                               | notificationDate   |     | clientSatisfactionScore|
                               | feedbackProvided   |     | directorSatisfactionScore|
                               | selectionRationale |     | projectSuccessNotes|
                               +--------------------+     | createdAt         |
                                        |                 | updatedAt         |
                                        v                 +-------------------+
                               +--------------------+
                               |     treatments     |
                               +--------------------+
                               | id                 |
                               | shortlistId        |
                               | content            |
                               | attachments        |
                               | status             |
                               | feedback           |
                               | submittedAt        |
                               | updatedAt          |
                               | reviewedByClient   |
                               | reviewDate         |
                               | clientNotes        |
                               +--------------------+
                                        |
                                        v
                               +------------------------+
                               | treatment_evaluations  |
                               +------------------------+
                               | id                     |
                               | treatmentId            |
                               | userId                 |
                               | creativeScore          |
                               | feasibilityScore       |
                               | alignmentScore         |
                               | overallScore           |
                               | comments               |
                               | createdAt              |
                               +------------------------+
```

## Tables and Relationships

### User Authentication and Profiles

#### Users Table
The central table for user authentication and basic information.

| Field           | Type     | Description                                   |
|----------------|----------|-----------------------------------------------|
| id             | serial   | Primary key                                   |
| email          | text     | User's email (unique)                         |
| password       | text     | Hashed password                               |
| role           | text     | User role: "director", "client", or "admin"   |
| name           | text     | User's full name                              |
| createdAt      | timestamp| Account creation date                         |
| profileImageUrl| text     | URL to profile image                          |
| verified       | boolean  | Whether user is verified                      |
| status         | text     | User status: "active", "inactive", "suspended", "archived" |

#### Director Profiles Table
Extended information for users with the "director" role.

| Field                   | Type     | Description                                  |
|------------------------|----------|----------------------------------------------|
| id                     | serial   | Primary key                                  |
| userId                 | integer  | Foreign key to users.id                      |
| bio                    | text     | Director's biography                         |
| location               | text     | Director's location                          |
| website                | text     | Director's personal website                  |
| availableForWork       | boolean  | Indicates if director is available           |
| experienceLevel        | text     | Director's experience level                  |
| portfolioUrls          | jsonb    | Array of portfolio URLs                      |
| reelUrl                | text     | Director's showreel URL                      |
| photoUrl               | text     | URL to director's photo                      |
| gender                 | text     | Director's gender                            |
| nationality            | text     | Director's nationality                       |
| territories            | text     | Territories director can work in             |
| dayRate                | integer  | Director's day rate                          |
| passports              | jsonb    | Array of countries for which director holds passports |
| instagramUrl           | text     | Director's Instagram URL                     |
| snapchatUrl            | text     | Director's Snapchat URL                      |
| phoneNumber            | text     | Director's phone number                      |
| immigrationStatus      | text     | Director's immigration status                |
| agreementAccepted      | boolean  | Whether director accepted the platform agreement |
| agreementAcceptedDate  | timestamp| When the agreement was accepted              |
| agreementAcceptedByAdmin| boolean | Whether admin accepted on behalf of director |
| lastAgreementReminderSent| timestamp| When the last reminder was sent            |

#### Client Profiles Table
Extended information for users with the "client" role.

| Field         | Type     | Description                                  |
|--------------|----------|----------------------------------------------|
| id           | serial   | Primary key                                  |
| userId       | integer  | Foreign key to users.id                      |
| companyName  | text     | Client's company name                        |
| industry     | text     | Client's industry                            |
| website      | text     | Client's company website                     |
| companySize  | text     | Size of client's company                     |

### Tagging System

#### Tags Table
Reference table of all available tags.

| Field         | Type     | Description                                  |
|--------------|----------|----------------------------------------------|
| id           | serial   | Primary key                                  |
| name         | text     | Tag name                                     |
| category     | text     | Category (style, industry, experience, etc.) |
| type         | text     | "self" (director-selected) or "curator" (admin-applied) |

#### Director Tags Table
Junction table linking directors to their tags.

| Field         | Type     | Description                                  |
|--------------|----------|----------------------------------------------|
| id           | serial   | Primary key                                  |
| directorId   | integer  | Foreign key to director_profiles.id          |
| tagId        | integer  | Foreign key to tags.id                       |

### Project Management

#### Projects Table
Information about client projects.

| Field            | Type     | Description                                  |
|-----------------|----------|----------------------------------------------|
| id              | serial   | Primary key                                  |
| clientId        | integer  | Foreign key to client_profiles.id            |
| title           | text     | Project title                                |
| description     | text     | Project description                          |
| brief           | text     | Detailed project brief                       |
| creativeLinks   | jsonb    | Array of inspirational/reference links       |
| budgetMin       | integer  | Minimum budget                               |
| budgetMax       | integer  | Maximum budget                               |
| projectType     | text     | Type of project                              |
| location        | text     | Project location                             |
| buildRequired   | boolean  | Whether set construction is required         |
| prelightDays    | integer  | Number of pre-light days required            |
| fullProductionBid| boolean | Whether a full production bid is needed      |
| awardDate       | timestamp| When the project was awarded                 |
| deadline        | timestamp| Project deadline                             |
| createdAt       | timestamp| When the project was created                 |
| status          | text     | Project status: "draft", "matching", "shortlisting", "selection", "completed", "cancelled" |

#### Project Tags Table
Junction table linking projects to relevant tags.

| Field         | Type     | Description                                  |
|--------------|----------|----------------------------------------------|
| id           | serial   | Primary key                                  |
| projectId    | integer  | Foreign key to projects.id                   |
| tagId        | integer  | Foreign key to tags.id                       |

### Director Matching and Selection

#### Director Project Interests Table
Tracks director interest and availability for projects.

| Field             | Type     | Description                                  |
|------------------|----------|----------------------------------------------|
| id               | serial   | Primary key                                  |
| projectId        | integer  | Foreign key to projects.id                   |
| directorId       | integer  | Foreign key to director_profiles.id          |
| availabilityStatus| text    | "available", "unavailable", "tentative"      |
| interestStatus   | text     | "interested", "not_interested", "no_response"|
| responseDate     | timestamp| When the director responded                  |
| invitationSentDate| timestamp| When invitation was sent                    |
| followUpSentDate | timestamp| When follow-up was sent                      |
| createdAt        | timestamp| Creation timestamp                           |
| availableFrom    | date     | Start date of availability                   |
| availableTo      | date     | End date of availability                     |
| additionalNotes  | text     | Notes about availability/interest            |

#### Shortlists Table
Tracks shortlisted directors for projects.

| Field               | Type     | Description                                  |
|--------------------|----------|----------------------------------------------|
| id                 | serial   | Primary key                                  |
| projectId          | integer  | Foreign key to projects.id                   |
| directorId         | integer  | Foreign key to director_profiles.id          |
| matchScore         | real     | AI-calculated match score                    |
| selected           | boolean  | Whether director is selected for treatment    |
| createdAt          | timestamp| When added to shortlist                      |
| notificationSentDate| timestamp| When notified about shortlisting            |
| commitmentConfirmed | boolean  | Whether director confirmed commitment       |
| commitmentDate     | timestamp| When commitment was confirmed                |
| treatmentDeadline  | timestamp| Deadline for treatment submission            |
| isWinner           | boolean  | Whether this director won the project        |
| selectionDate      | timestamp| When the winner was selected                 |
| notifiedOfSelection| boolean  | Whether director was notified of selection   |
| notificationDate   | timestamp| When selection notification was sent         |
| feedbackProvided   | boolean  | Whether feedback was provided                |
| selectionRationale | text     | Rationale for selection decision             |

### Treatment Submission and Evaluation

#### Treatments Table
Stores treatment submissions from directors.

| Field            | Type     | Description                                  |
|-----------------|----------|----------------------------------------------|
| id              | serial   | Primary key                                  |
| shortlistId     | integer  | Foreign key to shortlists.id                 |
| content         | text     | Treatment content                            |
| attachments     | jsonb    | Array of attachment URLs                     |
| status          | text     | "submitted", "approved", "rejected"          |
| feedback        | text     | Feedback on treatment                        |
| submittedAt     | timestamp| Submission timestamp                         |
| updatedAt       | timestamp| Last update timestamp                        |
| reviewedByClient| boolean  | Whether client has reviewed                  |
| reviewDate      | timestamp| When the treatment was reviewed              |
| clientNotes     | text     | Client notes on treatment                    |

#### Treatment Evaluations Table
Stores evaluations of treatments.

| Field           | Type     | Description                                  |
|----------------|----------|----------------------------------------------|
| id             | serial   | Primary key                                  |
| treatmentId    | integer  | Foreign key to treatments.id                 |
| userId         | integer  | Foreign key to users.id (evaluator)          |
| creativeScore  | integer  | Score for creativity (1-10)                  |
| feasibilityScore| integer | Score for feasibility (1-10)                 |
| alignmentScore | integer  | Score for alignment with brief (1-10)        |
| overallScore   | integer  | Overall score (1-10)                         |
| comments       | text     | Evaluation comments                          |
| createdAt      | timestamp| Evaluation timestamp                         |

### Project Metrics and Analysis

#### Project Metrics Table
Tracks project timeline and outcome metrics.

| Field                 | Type     | Description                                  |
|----------------------|----------|----------------------------------------------|
| id                   | serial   | Primary key                                  |
| projectId            | integer  | Foreign key to projects.id                   |
| briefSubmissionDate  | timestamp| When brief was submitted                     |
| aiMatchingDate       | timestamp| When AI matching was performed               |
| adminReviewDate      | timestamp| When admin reviewed matches                  |
| clientShortlistDate  | timestamp| When client created shortlist                |
| treatmentsReceivedDate| timestamp| When treatments were received               |
| winnerSelectedDate   | timestamp| When winner was selected                     |
| projectCompletedDate | timestamp| When project was completed                   |
| totalDirectorsMatched| integer  | Number of directors matched                  |
| totalDirectorsInterested| integer| Number of interested directors             |
| totalDirectorsShortlisted| integer| Number of shortlisted directors           |
| totalTreatmentsSubmitted| integer| Number of treatments submitted             |
| clientSatisfactionScore| integer| Client satisfaction score (1-10)            |
| directorSatisfactionScore| integer| Director satisfaction score (1-10)        |
| projectSuccessNotes  | text     | Notes on project success                     |
| createdAt            | timestamp| Creation timestamp                           |
| updatedAt            | timestamp| Last update timestamp                        |

### Director Questionnaire

Comprehensive questionnaire for understanding director styles and preferences.

| Field                 | Type     | Description                                  |
|----------------------|----------|----------------------------------------------|
| id                   | serial   | Primary key                                  |
| directorId           | integer  | Foreign key to director_profiles.id         |
| visualStyles         | jsonb    | Array of visual style preferences            |
| influencingDirectors | jsonb    | Array of creative influences who influenced them |
| influenceAspects     | jsonb    | Aspects of influences they admire            |
| otherInfluences      | text     | Other creative influences                    |
| projectTypeRankings  | jsonb    | Rankings of project types                    |
| projectTypesAvoid    | jsonb    | Types of projects they avoid                 |
| directingStyle       | text     | Directing style description                  |
| talentApproach       | text     | Approach to talent direction                 |
| clientCollaboration  | text     | Approach to client collaboration             |
| developmentAreas     | jsonb    | Areas they want to develop                   |
| projectScalePreference| text    | Preference for project scale                 |
| completionStatus     | text     | Questionnaire completion status              |

## Recent Schema Updates

### User Archiving System (04/27/2025)
- Added user status field to users table with values: "active", "inactive", "suspended", "archived"
- Created logic to prevent archived users from logging in
- Added unarchiveUser endpoint to allow admins to restore archived accounts
- Implemented soft delete functionality by setting user status to "archived"

### Director Agreement System (04/27/2025)
- Added fields to director_profiles table:
  - agreementAccepted: Tracks whether the director accepted the platform agreement
  - agreementAcceptedDate: When the agreement was accepted
  - agreementAcceptedByAdmin: Whether an admin accepted on behalf of the director
  - lastAgreementReminderSent: When the last reminder was sent