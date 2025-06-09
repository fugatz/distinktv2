# PDF Processing & AI Document Extraction Implementation Guide

## Overview
This guide covers implementing a comprehensive PDF scraping and AI-powered document processing system for creative brief analysis, including multi-format support, intelligent field extraction, and confidence scoring.

## Core Architecture

### Technology Stack
- **Backend**: Node.js/Express with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Processing**: OpenAI GPT-4o (latest model)
- **File Processing**: pdf-parse, mammoth.js, multer
- **Frontend**: React with TypeScript, shadcn/ui components

### Required Package Installations
```bash
# Backend dependencies
npm install pdf-parse mammoth multer @types/multer
npm install openai@latest  # Use latest v5+ for new features
npm install drizzle-orm drizzle-kit
npm install @types/node @types/express

# Frontend dependencies  
npm install @tanstack/react-query
npm install @hookform/resolvers zod
npm install lucide-react framer-motion
```

## Implementation Approach

### 1. Database Schema Design
First establish the data model in `shared/schema.ts`:

```typescript
// Core tables needed:
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }),
  status: varchar("status", { length: 50 }).default("draft"),
  clientId: integer("client_id"),
  aiExtractedData: jsonb("ai_extracted_data"),
  extractionConfidence: integer("extraction_confidence"),
  // Add other project fields...
});

export const projectDocuments = pgTable("project_documents", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  fileName: varchar("file_name", { length: 255 }),
  filePath: varchar("file_path", { length: 500 }),
  fileType: varchar("file_type", { length: 100 }),
  processingStatus: varchar("processing_status", { length: 50 }).default("pending"),
  aiExtractedData: jsonb("ai_extracted_data"),
  extractedImages: jsonb("extracted_images"),
  processingStartedAt: timestamp("processing_started_at"),
  processingCompletedAt: timestamp("processing_completed_at"),
});

export const aiExtractionAnalytics = pgTable("ai_extraction_analytics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  extractionTimeMs: integer("extraction_time_ms"),
  fieldsExtracted: integer("fields_extracted"),
  confidenceScores: jsonb("confidence_scores"),
  createdAt: timestamp("created_at").defaultNow(),
});
```

### 2. File Upload Configuration
Set up multer for handling file uploads in `server/routes.ts`:

```typescript
import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type'));
    }
  }
});
```

### 3. AI Processing Service
Create `server/services/documentProcessor.ts` with these key capabilities:

- **Multi-format text extraction** (PDF, Word, text)
- **OpenAI GPT-4o integration** for structured data extraction
- **Confidence scoring** for extracted fields
- **Image extraction** from PDFs
- **Processing analytics** tracking

Key methods to implement:
- `processDocument(filePath, fileType)` - Main processing entry point
- `extractFromPDF(filePath)` - PDF text and image extraction
- `extractStructuredData(textContent)` - AI field extraction
- `calculateConfidenceScores(extractedData)` - Quality assessment

### 4. API Endpoints Structure
Essential endpoints to implement:

```typescript
// Document upload and processing
POST /api/ai/extract-brief - Multi-file upload with AI processing
POST /api/projects/:id/documents - Document upload to project
POST /api/documents/:id/process - Process uploaded document
GET /api/documents/:id/status - Check processing status

// Project management
GET /api/projects/:id/documents - List project documents
PATCH /api/projects/:id - Update project with extracted data
```

### 5. Frontend Components Architecture
Key React components to build:

- **DocumentProcessor** - Main upload and processing interface
- **ExtractionResults** - Display and edit extracted fields  
- **UploadProgress** - Real-time processing status
- **ConfidenceIndicator** - Visual confidence scoring

## Critical Implementation Details

### OpenAI Integration Best Practices
```typescript
// Use GPT-4o (latest model released May 2024)
const response = await openai.chat.completions.create({
  model: "gpt-4o", // Latest model, don't change to gpt-4
  messages: [
    {
      role: "system", 
      content: "Extract structured data from creative briefs..."
    },
    {
      role: "user",
      content: textContent
    }
  ],
  response_format: { type: "json_object" }, // Force JSON response
  temperature: 0.1 // Low temperature for consistent extraction
});
```

### PDF Processing with Error Handling
```typescript
// Handle both text-based and image-based PDFs
const pdfData = await pdfParse(file.buffer);
if (pdfData.text.trim().length < 100) {
  console.log('PDF appears to be image-based with minimal text content');
  // Implement OCR fallback or user notification
}
```

### Confidence Scoring System
Implement scoring based on:
- Field completeness (required vs optional fields)
- Text clarity and specificity  
- AI model confidence indicators
- Cross-field consistency validation

## Key Files to Share

### Essential Backend Files
1. `server/services/documentProcessor.ts` - Core processing logic
2. `server/controllers/documents.ts` - Document management endpoints
3. `server/routes.ts` - API routing with upload handling
4. `shared/schema.ts` - Database models and types

### Frontend Components
1. `client/src/components/ai/document-processor.tsx` - Upload interface
2. `client/src/hooks/use-document-processing.tsx` - Processing state management
3. `client/src/pages/client/brief-creation.tsx` - Main brief creation flow

### Configuration & Testing
1. `package.json` - Dependencies and scripts
2. `drizzle.config.ts` - Database configuration
3. `test-ai-brief-*.js` - Comprehensive test suites for various scenarios

### Documentation
1. `attached_assets/AI_Brief_Analysis_Mega_PRD.md` - Complete product requirements
2. `database-schema.md` - Database structure documentation

## Processing Flow Architecture

### Happy Path Workflow
1. **File Upload** → Multer handles multi-file uploads
2. **Format Detection** → Identify PDF/Word/text and validate
3. **Text Extraction** → Use appropriate parser (pdf-parse/mammoth)
4. **AI Processing** → Send to GPT-4o for structured extraction
5. **Confidence Scoring** → Calculate field-level confidence
6. **Data Storage** → Save to database with analytics
7. **User Review** → Present results for editing/approval

### Error Handling Strategy
- **Corrupted Files** → Log error, request new upload
- **Image-only PDFs** → Detect and offer OCR or manual entry
- **AI Timeouts** → Implement retry logic with exponential backoff
- **Processing Failures** → Update status and provide fallback options

## Performance Optimizations

### Caching Strategy
- Cache frequently extracted field patterns
- Store processing analytics for benchmarking
- Implement Redis for session-based processing state

### Async Processing
- Use background job queues for large documents
- Provide real-time status updates via WebSocket
- Implement processing timeouts and retry mechanisms

## Security Considerations

### File Validation
- Strict MIME type checking
- File size limitations (50MB PDF, 25MB Word)
- Virus scanning for uploaded content
- Secure file storage with access controls

### Data Privacy
- Encrypt sensitive extracted data
- Implement data retention policies
- Secure API endpoints with proper authentication
- Log access and processing activities

## Testing Strategy

### Test Coverage Areas
1. **Unit Tests** - Individual processing functions
2. **Integration Tests** - End-to-end document workflows  
3. **Performance Tests** - Large document processing
4. **Error Handling** - Edge cases and failure scenarios

### Sample Test Cases
- Minimal content PDFs
- Image-heavy documents
- Multi-format batch processing
- Malformed or corrupted files
- API timeout scenarios

## Deployment Notes

### Environment Variables
```bash
OPENAI_API_KEY=your_openai_key
DATABASE_URL=your_postgres_url
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800
```

### Production Considerations
- Configure proper file storage (AWS S3/local filesystem)
- Set up monitoring for processing queues
- Implement rate limiting for API endpoints
- Configure logging and error tracking
- Set up backup strategies for uploaded files

This implementation provides a robust, scalable foundation for AI-powered document processing with comprehensive error handling, performance optimization, and security considerations.