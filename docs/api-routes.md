# Distinkt.co API Documentation

## Overview

This document outlines the API endpoints for the Distinkt.co director matchmaking platform. The API follows RESTful conventions and requires authentication for most endpoints.

## Authentication and User Management

### Authentication
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/auth/register` | POST | Register a new user | No | N/A |
| `/api/auth/login` | POST | Log in a user | No | N/A |
| `/api/auth/logout` | POST | Log out the current user | Yes | Any |
| `/api/auth/me` | GET | Get the current authenticated user | Yes | Any |
| `/api/auth/users` | GET | Get all users (limited data) | Yes | Any |

### User Management
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/admin/users/:id/status` | PATCH | Update user status (active, inactive, suspended, archived) | Yes | Admin |
| `/api/admin/users/:id/unarchive` | PATCH | Unarchive a previously archived user | Yes | Admin |
| `/api/admin/users/:id/verify` | PATCH | Update user verification status | Yes | Admin |
| `/api/admin/users/:id` | DELETE | Archive a user (soft delete) | Yes | Admin |

## Director Management

### Director Profiles
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/directors` | GET | Get all director profiles | No | N/A |
| `/api/directors/:id` | GET | Get a director profile by ID | No | N/A |
| `/api/directors` | POST | Create a new director profile | Yes | Director/Admin |
| `/api/directors/:id` | PUT/PATCH | Update a director profile | Yes | Director/Admin |
| `/api/directors/:id/photo` | PATCH | Update a director's profile photo | Yes | Director/Admin |
| `/api/directors/:id/photo/upload` | POST | Upload a director's photo | Yes | Director/Admin |
| `/api/directors/:id/portfolio` | POST | Add a portfolio item | Yes | Director/Admin |
| `/api/directors/:id/portfolio/:itemId` | DELETE | Remove a portfolio item | Yes | Director/Admin |
| `/api/users/:userId/director-profile` | GET | Get director profile by user ID | Yes | Admin |

### Director Agreements
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/directors/:id/accept-agreement` | PATCH | Accept the director agreement | Yes | Director/Admin |
| `/api/directors/:id/agreement-status` | GET | Get director agreement status | Yes | Director/Admin |
| `/api/admin/directors/agreement-status` | GET | Get all directors' agreement statuses | Yes | Admin |
| `/api/admin/directors/:id/send-agreement-reminder` | POST | Send an agreement reminder to a director | Yes | Admin |

### Director Questionnaire
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/directors/:directorId/profile/init` | POST | Initialize director profile | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire` | GET | Get director questionnaire data | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/creative-style` | POST | Save creative style responses | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/project-preferences` | POST | Save project preferences | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/working-style` | POST | Save working style responses | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/career-focus` | POST | Save career focus responses | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/open-ended-responses` | POST | Save open-ended responses | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/complete` | POST | Mark questionnaire as complete | Yes | Director/Admin |
| `/api/directors/:directorId/questionnaire/completion` | GET | Calculate completion percentage | Yes | Director/Admin |

## Project Management

### Projects
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/projects` | GET | Get all projects | Yes | Client/Admin |
| `/api/projects/:id` | GET | Get a project by ID | Yes | Client/Admin |
| `/api/projects` | POST | Create a new project | Yes | Client/Admin |
| `/api/projects/:id` | PUT | Update a project | Yes | Client/Admin |
| `/api/projects/:id` | DELETE | Delete a project | Yes | Client/Admin |

### Shortlists
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/projects/:id/shortlist` | GET | Get project shortlist | Yes | Client/Admin |
| `/api/projects/:id/shortlist` | POST | Add director to shortlist | Yes | Client/Admin |
| `/api/projects/:id/shortlist/:directorId` | DELETE | Remove director from shortlist | Yes | Client/Admin |
| `/api/projects/:id/shortlist/:directorId/select` | PUT | Select director from shortlist | Yes | Client/Admin |

### Director Dashboard
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/director/projects` | GET | Get director's projects | Yes | Director |
| `/api/shortlist/:shortlistId/treatments` | GET | Get treatments for a shortlist | Yes | Director/Client/Admin |
| `/api/treatments` | POST | Submit a treatment | Yes | Director |
| `/api/treatments/:id` | PATCH | Update a treatment | Yes | Director |

## Tagging System

### Tags
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/tags` | GET | Get all tags | No | N/A |
| `/api/tags/type/:type` | GET | Get tags by type | No | N/A |
| `/api/tags/category/:category` | GET | Get tags by category | No | N/A |
| `/api/tags/category/:category/type/:type` | GET | Get tags by category and type | No | N/A |
| `/api/tags` | POST | Create a new tag | Yes | Admin |

### Director Tags
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/directors/:directorId/tags` | POST | Add a tag to a director | Yes | Director/Admin |
| `/api/directors/:directorId/tags/:tagId` | DELETE | Remove a tag from a director | Yes | Director/Admin |

### Project Tags
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/projects/:projectId/tags` | POST | Add tags to a project | Yes | Client/Admin |
| `/api/projects/:projectId/tags` | DELETE | Remove tags from a project | Yes | Client/Admin |

## AI Matching

### Matching Endpoints
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/projects/:projectId/top-matches` | GET | Find top matching directors for a project | Yes | Client/Admin |
| `/api/projects/:projectId/directors/:directorId/match-score` | GET | Calculate match score for a director and project | Yes | Client/Admin |
| `/api/projects/:projectId/directors/:directorId/match-analysis` | GET | Get detailed match analysis | Yes | Client/Admin |

## Messaging

### Messages
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/messages` | POST | Send a message | Yes | Any |
| `/api/messages` | GET | Get all messages for current user | Yes | Any |
| `/api/messages/conversation/:userId` | GET | Get conversation with a specific user | Yes | Any |
| `/api/messages/:messageId/read` | PUT | Mark message as read | Yes | Any |
| `/api/messages/:messageId/flag` | PUT | Flag a message | Yes | Any |

### Message Moderation
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/admin/messages/:messageId/moderate` | PUT | Moderate a message | Yes | Admin |
| `/api/admin/conversations` | GET | Get all conversations | Yes | Admin |

## Admin Controls

### Admin Project Management
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/admin/projects/:id` | GET | Get project by ID (admin version) | Yes | Admin |
| `/api/admin/projects` | POST | Create a project (admin version) | Yes | Admin |
| `/api/admin/projects/:id` | PATCH | Update a project (admin version) | Yes | Admin |
| `/api/admin/projects/:id` | DELETE | Delete a project (admin version) | Yes | Admin |

### Admin Dashboard
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/admin/tags` | GET | Get all tags (admin version) | Yes | Admin |
| `/api/admin/stats` | GET | Get dashboard statistics | Yes | Admin |
| `/api/admin/client-profiles` | GET | Get all client profiles | Yes | Admin |

## File Uploads

### Uploads
| Endpoint | Method | Description | Auth Required | Roles |
|----------|--------|-------------|--------------|-------|
| `/api/upload` | POST | Upload a file | Yes | Any |
| `/api/upload/:filename` | GET | Get an uploaded file | No | N/A |

## Recent API Updates

### User Archiving System (04/27/2025)
- Added `/api/admin/users/:id/unarchive` endpoint to restore archived accounts
- Enhanced existing authentication endpoints to handle archived user status:
  - `/api/auth/login` now returns a 403 status with a specific error message for archived users
  - `/api/auth/me` now destroys sessions and rejects archived users
  - Authentication middleware (requireAuth and requireAdmin) now checks for archived status

### Director Agreement System (04/27/2025)
- Enhanced `/api/directors/:id/accept-agreement` to track whether acceptance was by admin
- Added `/api/directors/:id/agreement-status` endpoint to check agreement status
- Added `/api/admin/directors/agreement-status` to get all directors' agreement statuses
- Added `/api/admin/directors/:id/send-agreement-reminder` to send agreement reminders

## Authentication Errors

When a user with status="archived" attempts to access protected endpoints, the system returns specific error responses:

```json
{
  "message": "This account has been archived. Please contact support for assistance.",
  "archived": true
}
```

These responses use HTTP status code 403 (Forbidden) rather than 401 (Unauthorized) to distinguish from regular authentication failures.