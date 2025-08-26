import { Request, Response } from "express";
import { storage } from "../storage";
import { openai } from "../utils/openaiClient";
import { buildBriefIntel, buildTagMapping } from '../services/brief/extraction';
import { foldStructuredIntoLegacy } from '../services/brief/compatMapper';
import { generateThumbnails } from '../services/brief/assetWorker';
import type { Tag } from '../services/brief/types';
import { z } from "zod";

// Extract the utility function from routes
const sendError = (res: any, statusCode: number, message: string, details?: any) => {
  const errorResponse: any = { error: message };
  if (details) errorResponse.details = details;
  return res.status(statusCode).json(errorResponse);
};

// === CHATGPT'S ZOD VALIDATION SCHEMA ===
const Deliverable = z.object({
  type: z.string(),
  count: z.number().nullable().default(null),
  duration_sec: z.number().nullable().default(null),
  aspect_ratio: z.string().nullable().default(null),
  notes: z.string().nullable().default(null)
});

const ExtractionSchema = z.object({
  project: z.object({
    title: z.string().nullable(),
    summary: z.string().nullable(),
    business_challenge: z.string().nullable(),
    objectives: z.array(z.string()),
    kpis: z.array(z.string())
  }),
  budget: z.object({
    currency: z.string().nullable(),
    min: z.number().nullable(),
    max: z.number().nullable(),
    confidence: z.number().min(0).max(1),
    evidence: z.string().nullable()
  }),
  timeline: z.object({
    start_date: z.string().nullable(),
    end_date: z.string().nullable(),
    milestones: z.array(z.object({ name: z.string(), date: z.string().nullable() })),
    confidence: z.number().min(0).max(1),
    evidence: z.string().nullable(),
    production_requirements: z.object({
      schedule_notes: z.string().nullable(),
      technical_specs: z.array(z.string()),
      resource_requirements: z.array(z.string())
    }).nullable()
  }),
  deliverables: z.array(Deliverable),
  locations: z.array(z.string()),
  target_audience: z.object({
    demographics: z.array(z.string()),
    psychographics: z.array(z.string()),
    markets: z.array(z.string()),
    evidence: z.string().nullable()
  }),
  creative_direction: z.object({
    tone: z.array(z.string()),
    style_refs: z.array(z.string()),
    notes: z.string().nullable(),
    creative_references: z.object({
      mood_board_insights: z.array(z.string()),
      visual_style: z.array(z.string()),
      reference_notes: z.string().nullable()
    }).nullable()
  }),
  tags: z.object({
    raw: z.array(z.string()),
    canonical: z.array(z.string())
  }),
  additional_insights: z.object({
    supporting_materials: z.array(z.string()),
    context_notes: z.string().nullable(),
    special_requirements: z.array(z.string())
  }).nullable(),
  meta: z.object({
    source_type: z.enum(["email","pdf","doc"]).nullable(),
    extraction_version: z.string(),
    document_types_processed: z.array(z.string()),
    no_data_flags: z.object({
      budget: z.boolean(),
      timeline: z.boolean(),
      deliverables: z.boolean(),
      audience: z.boolean(),
      objectives: z.boolean(),
      creative_references: z.boolean(),
      production_requirements: z.boolean(),
      additional_materials: z.boolean()
    })
  })
});

// === SAFE PARSING FUNCTION ===
function safeParseExtraction(jsonString: string) {
  try {
    console.log("🔍 RAW AI RESPONSE:", {
      length: jsonString.length,
      first200: jsonString.substring(0, 200),
      last200: jsonString.substring(Math.max(0, jsonString.length - 200))
    });
    
    const data = JSON.parse(jsonString);
    const parsed = ExtractionSchema.safeParse(data);
    if (!parsed.success) {
      console.error("❌ ZOD VALIDATION FAILED:", parsed.error.flatten());
      return { ok: false, error: parsed.error.flatten() };
    }
    console.log("✅ ZOD VALIDATION PASSED");
    return { ok: true, data: parsed.data };
  } catch (e) {
    console.error("❌ JSON PARSING FAILED:", String(e));
    return { ok: false, error: String(e) };
  }
}

// === TEXT PRE-PROCESSING FUNCTIONS ===
function normalizeTextForExtraction(text: string): { normalized: string, hints: string[] } {
  const hints: string[] = [];
  let normalized = text;
  
  // Collapse multiple spaces, standardize bullets
  normalized = normalized.replace(/\s+/g, ' ').replace(/[•*]/g, '-');
  
  // Extract budget hints using regex
  const budgetMatches = normalized.match(/\b(\$?\d+(\.\d+)?\s?(k|m|mm)|\$\d{2,3}(,\d{3})*)\b/gi);
  if (budgetMatches) {
    hints.push(`Budget hints detected: ${budgetMatches.join(', ')}`);
  }
  
  // Extract timeline hints
  const timelineMatches = normalized.match(/\b(20\d{2}-\d{2}-\d{2}|Q[1-4]\s+20\d{2}|[A-Za-z]{3,9}\s+\d{1,2},?\s+20\d{2})\b/gi);
  if (timelineMatches) {
    hints.push(`Timeline hints detected: ${timelineMatches.join(', ')}`);
  }
  
  // Extract deliverable hints
  const deliverableMatches = normalized.match(/\b(:\d{2}|\d{1,2}x|\d+\s?(videos?|stills?|cuts?|reels?|stories?))\b/gi);
  if (deliverableMatches) {
    hints.push(`Deliverable hints detected: ${deliverableMatches.join(', ')}`);
  }
  
  // Normalize money formats
  normalized = normalized.replace(/(\$|USD|US\$|USD\$)/g, 'USD');
  normalized = normalized.replace(/(\d+)k\b/gi, (match, num) => `${parseInt(num) * 1000}`);
  normalized = normalized.replace(/(\d+)m\b/gi, (match, num) => `${parseInt(num) * 1000000}`);
  normalized = normalized.replace(/(\d+)mm\b/gi, (match, num) => `${parseInt(num) * 1000000}`);
  
  return { normalized, hints };
}

// Extract generateBenchmarkData function from routes
async function generateBenchmarkData(extractedData: any) {
  try {
    // Get historical project data for benchmarking  
    const projects = await storage.getAllProjects();
    const validProjects = projects.filter(p => p.budgetMin && p.budgetMax && p.status === 'completed');
    
    if (validProjects.length === 0) {
      return {
        budgetBenchmark: { average: 75000, median: 60000, range: { min: 25000, max: 150000 } },
        timelineBenchmark: { average: "8-12 weeks", typical: "10 weeks" },
        industryComparison: { position: "median", note: "Limited historical data available" },
        valueOptimizations: [
          "Consider defining more specific deliverables for better budget accuracy",
          "Timeline could be optimized with parallel production phases"
        ]
      };
    }

    // Calculate budget benchmarks using average of min and max
    const budgets = validProjects.map((p: any) => (p.budgetMin + p.budgetMax) / 2).filter((b: any) => b > 0);
    const avgBudget = budgets.reduce((a: any, b: any) => a + b, 0) / budgets.length;
    const sortedBudgets = budgets.sort((a: any, b: any) => a - b);
    const medianBudget = sortedBudgets[Math.floor(sortedBudgets.length / 2)];

    // Industry-specific analysis
    const extractedBudget = extractedData.fields?.budget?.min || 50000;
    const budgetPosition = extractedBudget < avgBudget * 0.8 ? "below average" : 
                          extractedBudget > avgBudget * 1.2 ? "above average" : "average";

    return {
      budgetBenchmark: {
        average: Math.round(avgBudget),
        median: Math.round(medianBudget),
        range: { min: Math.min(...budgets), max: Math.max(...budgets) }
      },
      timelineBenchmark: {
        average: "8-12 weeks",
        typical: "10 weeks"
      },
      industryComparison: {
        position: budgetPosition,
        note: `Based on ${validProjects.length} completed projects`
      },
      valueOptimizations: [
        "Consider breaking down deliverables for better cost estimation",
        "Timeline optimization possible through parallel workflows",
        "Budget allocation could be optimized based on industry standards"
      ]
    };
  } catch (error) {
    console.error('Benchmarking error:', error);
    return {
      budgetBenchmark: { average: 75000, median: 60000, range: { min: 25000, max: 150000 } },
      timelineBenchmark: { average: "8-12 weeks", typical: "10 weeks" },
      industryComparison: { position: "median", note: "Benchmarking service temporarily unavailable" },
      valueOptimizations: [
        "Consider defining more specific deliverables",
        "Timeline could be optimized with better planning"
      ]
    };
  }
}

// Extract scope analysis function from routes
function performBudgetScopeAnalysis(extractedData: any) {
  const suggestions = [];
  const fields = extractedData.fields || {};
  
  // Extract key metrics
  const budget = fields.budget?.value || fields.budget;
  const deliverables = fields.deliverables?.value || [];
  const locations = fields.location?.value || '';
  
  let budgetMin = 0;
  let budgetMax = 0;
  
  // Parse budget data
  if (budget && typeof budget === 'object') {
    budgetMin = budget.min || 0;
    budgetMax = budget.max || budgetMin;
  } else if (budget && typeof budget === 'number') {
    budgetMin = budgetMax = budget;
  }
  
  // Count complexity factors
  const deliverableCount = Array.isArray(deliverables) ? deliverables.length : 0;
  
  // Handle both array and string formats for locations
  let locationCount = 1;
  if (Array.isArray(locations)) {
    locationCount = locations.length;
  } else if (typeof locations === 'string' && locations.trim()) {
    locationCount = locations.split(',').filter((l: string) => l.trim()).length;
  }
  const isMultiLocation = locationCount > 1;
  
  // Scope analysis rules
  if (budgetMax > 0 && budgetMax < 10000) {
    if (deliverableCount >= 4 || isMultiLocation) {
      suggestions.push(`Budget of $${budgetMax.toLocaleString()} appears insufficient for ${deliverableCount} deliverables${isMultiLocation ? ' across multiple locations' : ''}. Consider budget range of $15,000-$25,000 for this scope.`);
    }
  }
  
  if (budgetMax > 0 && budgetMax < 20000 && isMultiLocation && deliverableCount >= 3) {
    suggestions.push(`Multi-location productions typically require $20,000+ budgets. Current budget may limit production quality or deliverable count.`);
  }
  
  if (deliverableCount >= 5 && budgetMax < 30000) {
    suggestions.push(`Large deliverable scope (${deliverableCount} items) typically requires higher production budgets. Consider prioritizing key deliverables or increasing budget allocation.`);
  }
  
  return { suggestions };
}

export async function extractBrief(req: Request, res: Response) {
  const requestStartTime = Date.now();
  console.log('🚨 BRIEF EXTRACTION CALLED - Function entry point reached');
  try {
    const { text, url, uploadMethod, projectId, uploadField } = req.body;
    const projectIdNum = projectId ? parseInt(projectId, 10) : null;
    
    console.log('🔍 DEBUG - Request body projectId:', projectId, 'Parsed projectIdNum:', projectIdNum);
    console.log('🔍 DEBUG - Full req.body keys:', Object.keys(req.body));
    
    // Handle both single files array and multiple field names
    let files: Express.Multer.File[] = [];
    
    if (req.files) {
      if (Array.isArray(req.files)) {
        // If files is an array (from upload.array())
        files = req.files;
      } else {
        // If files is an object (from upload.fields())
        const fileFields = req.files as { [fieldname: string]: Express.Multer.File[] };
        files = [
          ...(fileFields.file || []),
          ...(fileFields.files || [])
        ];
      }
    }
    
    console.log('Request body:', { text: text ? 'provided' : 'missing', url, uploadMethod, uploadField, filesCount: files.length });
    
    let contentToProcess = text;
    let emailContext = text; // Store original text as email context
    
    // Initialize documentsByType at function scope
    const documentsByType: { [key: string]: string[] } = {
      brief: [],
      creative_deck: [],
      schedule: [],
      budget: [],
      contract: [],
      reference: []
    };
    
    // Handle file uploads
    if (files && files.length > 0) {
      try {
        // Classify document types based on upload field context, fallback to filename patterns
        const classifyDocument = (filename: string, uploadField?: string) => {
          // Priority 1: Use upload field context if provided
          if (uploadField) {
            console.log(`🔍 UPLOAD FIELD CLASSIFICATION: Using upload field "${uploadField}" for file "${filename}"`);
            switch (uploadField.toLowerCase()) {
              case 'brief': return 'brief';
              case 'creative_deck': return 'creative_deck';
              case 'creative_reference': return 'creative_deck';
              case 'production_requirements': return 'schedule';
              case 'additional_materials': return 'reference';
              case 'schedule': return 'schedule';
              case 'budget': return 'budget';
              case 'contract': return 'contract';
              case 'reference': return 'reference';
              default: break;
            }
          }
          
          // Priority 2: Fallback to filename patterns
          console.log(`🔍 FILENAME CLASSIFICATION: Using filename patterns for file "${filename}"`);
          const lower = filename.toLowerCase();
          if (lower.includes('brief') || lower.includes('briefing')) return 'brief';
          if (lower.includes('creative') || lower.includes('deck') || lower.includes('presentation')) return 'creative_deck';
          if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('timeline')) return 'schedule';
          if (lower.includes('budget') || lower.includes('cost')) return 'budget';
          if (lower.includes('contract') || lower.includes('agreement')) return 'contract';
          return 'reference'; // Default for other supporting documents
        };

        // documentsByType is now defined at function scope above

        for (const file of files) {
          console.log(`Processing file: ${file.originalname} (${file.mimetype})`);
          
          const docType = classifyDocument(file.originalname, uploadField);
          console.log(`Classified as: ${docType}`);
          
          let extractedText = '';
          
          if (file.mimetype === 'application/pdf') {
            try {
              // Import pdf-parse using dynamic import
              const pdfParse = (await import('pdf-parse')).default;
              
              console.log('🔍 PDF DEBUG - About to parse PDF buffer of size:', file.buffer.length);
              const pdfData = await pdfParse(file.buffer);
              console.log('🔍 PDF DEBUG - Successfully parsed PDF, text length:', pdfData.text.length);
              extractedText = pdfData.text;
              
              // If minimal text extracted, likely image-based PDF
              if (extractedText.trim().length < 100) {
                console.log('PDF appears to be image-based with minimal text content');
                console.log(`Only extracted ${extractedText.trim().length} characters from PDF`);
                
                // For now, continue with the limited text we have
                // Future enhancement: implement OCR conversion when reliable libraries are available
                if (extractedText.trim().length === 0) {
                  extractedText = `[Image-based PDF document: ${file.originalname}. Manual text extraction may be required for complete analysis.]`;
                }
              }
            } catch (pdfError) {
              console.error('PDF parsing error:', pdfError);
              console.error('PDF file details:', {
                filename: file.originalname,
                size: file.buffer?.length,
                mimetype: file.mimetype
              });
              
              // Instead of throwing, continue with a fallback message
              extractedText = `[PDF processing failed for ${file.originalname}. This may be an image-based PDF requiring manual text extraction.]`;
              console.log('Continuing with fallback text for PDF processing failure');
            }
          } else if (file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            try {
              const mammoth = await import('mammoth');
              console.log('🔍 DOCX DEBUG - About to parse DOCX buffer of size:', file.buffer.length);
              const result = await mammoth.extractRawText({ buffer: file.buffer });
              console.log('🔍 DOCX DEBUG - Successfully parsed DOCX, text length:', result.value.length);
              console.log('🔍 DOCX DEBUG - First 200 chars:', result.value.substring(0, 200));
              extractedText = result.value;
              
              if (!extractedText || extractedText.trim().length < 50) {
                console.log('⚠️ DOCX DEBUG - Very little text extracted, may be formatting/table heavy');
              }
            } catch (docxError) {
              console.error('❌ DOCX DEBUG - Mammoth extraction failed:', docxError);
              extractedText = `[DOCX processing failed for ${file.originalname}. Error: ${docxError.message}]`;
            }
          } else if (file.mimetype === 'text/plain') {
            extractedText = file.buffer.toString('utf-8');
          }
          
          console.log(`Raw extracted text length: ${extractedText?.length || 0}`);
          console.log(`First 100 chars: ${extractedText?.substring(0, 100) || 'No content'}`);
          
          if (extractedText && extractedText.trim()) {
            console.log(`Successfully extracted text from ${file.originalname}, total length: ${extractedText.length}`);
            
            // Store document by type instead of combining all text
            documentsByType[docType].push(`--- ${file.originalname} ---\n${extractedText}`);
          } else {
            console.log(`No text extracted from ${file.originalname}`);
            // Still track the document even if no text was extracted
            documentsByType[docType].push(`--- ${file.originalname} ---\n[Document processed but no text extracted - may be image-based]`);
          }
        }
        // Process documents differently based on their type
        let briefText = '';
        let referenceDocuments = [];

        // Only use brief documents for field extraction
        if (documentsByType.brief.length > 0) {
          briefText = documentsByType.brief.join('\n\n');
          console.log(`Found ${documentsByType.brief.length} brief document(s) for field extraction`);
        }

        // Store other document types as reference links
        ['creative_deck', 'schedule', 'budget', 'contract', 'reference'].forEach(type => {
          if (documentsByType[type].length > 0) {
            referenceDocuments.push({
              type: type.replace('_', ' '),
              count: documentsByType[type].length,
              documents: documentsByType[type]
            });
            console.log(`Found ${documentsByType[type].length} ${type} document(s) - storing as reference`);
          }
        });

        // Use brief text for AI extraction, or fallback to creative deck if no brief found
        contentToProcess = briefText || documentsByType.creative_deck.join('\n\n') || documentsByType.reference.join('\n\n');

      } catch (fileError) {
        console.error('Error processing uploaded files:', fileError);
        return sendError(res, 400, "Failed to process uploaded files");
      }
    }
    
    // Handle Google Slides URLs
    if (url && uploadMethod === 'url') {
      if (url.includes('docs.google.com/presentation')) {
        // For Google Slides, we'll process it as a presentation link
        contentToProcess = `Google Slides Presentation URL: ${url}
        
This is a visual presentation that may contain slides with text, images, and design elements. 
The content should be analyzed for any visible text, project information, and structural elements that can be extracted from a presentation format.

Note: This is a visual presentation document. Extract any project details that would typically be found in presentation slides, including:
- Project titles from slide headers
- Objectives and goals from bullet points
- Budget information if mentioned
- Timeline details from project schedules
- Target audience descriptions
- Campaign objectives and deliverables

Provide confidence scores based on the limited text available from a presentation URL.`;
        console.log('Processing Google Slides URL, content length:', contentToProcess.length);
      } else {
        contentToProcess = `Document URL: ${url}`;
      }
    }
    
    if (!contentToProcess || !contentToProcess.trim()) {
      console.log('No content to process:', { contentToProcess });
      return sendError(res, 400, "Text content or URL is required");
    }

    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // === CHATGPT'S STRICTER SYSTEM PROMPT ===
    const systemPrompt = `You are an information extractor for Distinkt brief intake. 
TASK: Read the provided brief text and return ONLY a single JSON object that conforms EXACTLY to the schema below. 
- Do not add fields. Do not omit required keys. Use null for unknown scalars, [] for unknown arrays.
- If a field is not explicitly present, set it null/[] and set the matching no_data_flags.* to true.
- Extract short evidence quotes (1–20 words) that justify each non-null section (budget, timeline, audience). 
- Do NOT infer or hallucinate numbers, dates, or counts.

CRITICAL: DISTINGUISH BETWEEN AGENCY/CLIENT OBJECTIVES VS CAMPAIGN OBJECTIVES
- project.objectives should contain THE CAMPAIGN/BRAND MARKETING OBJECTIVES for the actual commercial/content (e.g., "increase brand awareness", "drive sales", "launch new product")
- DO NOT include agency logistics or internal objectives like "pull together director list", "award before fiscal year", "find talent", "shortlist directors" - these are NOT campaign objectives
- Focus on what the brand/campaign is trying to achieve with consumers, not what the agency needs to do internally

DOCUMENT TYPES: You may receive multiple document types:
- BRIEF DOCUMENTS: Primary source for campaign objectives, budget, timeline, deliverables
- CREATIVE REFERENCE DOCUMENTS: Mood boards, visual references, creative decks - extract insights for creative_direction.creative_references
- PRODUCTION REQUIREMENTS: Schedules, budgets, technical specs - extract details for timeline.production_requirements  
- ADDITIONAL MATERIALS: Supporting documents - extract relevant info for additional_insights
When extracting data, prioritize brief documents but enhance with information from other document types. Fill the nested objects with insights from respective document types.

OUTPUT RULES
- Return strict JSON, no prose. 
- Numbers must be numbers. Dates must be ISO 8601 (YYYY-MM-DD) when explicit; otherwise null.
- Budget: parse ranges from text ("$250k–$400k", "under 50k"). Normalize currency (USD/EUR/GBP) if stated; else leave USD if ambiguous.
- Timeline: prefer explicit dates; if only months/quarters are given, leave dates null and include those words in evidence.
- Deliverables: normalize types (video, still, cutdown, story, reel), count if stated, parse durations (e.g., ":30" → 30).
- Tags: return both raw extracted tags and canonical tags (you will map obvious synonyms to canonical sets like {automotive, beauty, cpg, fintech, tech, fashion, sports, travel, food_bev, gaming, health, luxury, entertainment} and {ugc, docu, cinematic, product, lifestyle, comedy, tutorial, live_action, mixed_media, animation}).

SCHEMA (copy exactly):
{
  "project": {
    "title": "",
    "summary": "",
    "business_challenge": "",
    "objectives": ["..."],
    "kpis": ["..."]
  },
  "budget": {
    "currency": "USD",
    "min": null,
    "max": null,
    "confidence": 0.0,
    "evidence": "..."
  },
  "timeline": {
    "start_date": null,
    "end_date": null,
    "milestones": [{"name": "", "date": null}],
    "confidence": 0.0,
    "evidence": "...",
    "production_requirements": {
      "schedule_notes": "...",
      "technical_specs": ["..."],
      "resource_requirements": ["..."]
    }
  },
  "deliverables": [
    {"type": "video", "count": 0, "duration_sec": null, "aspect_ratio": null, "notes": ""}
  ],
  "locations": ["..."],
  "target_audience": {
    "demographics": ["..."],
    "psychographics": ["..."],
    "markets": ["..."],
    "evidence": "..."
  },
  "creative_direction": {
    "tone": ["..."],
    "style_refs": ["..."],
    "notes": "...",
    "creative_references": {
      "mood_board_insights": ["..."],
      "visual_style": ["..."],
      "reference_notes": "..."
    }
  },
  "tags": {
    "raw": ["..."],
    "canonical": ["..."]
  },
  "additional_insights": {
    "supporting_materials": ["..."],
    "context_notes": "...",
    "special_requirements": ["..."]
  },
  "meta": {
    "source_type": "email|pdf|doc",
    "extraction_version": "2025-08-21",
    "document_types_processed": ["brief", "creative_reference", "production_requirements", "additional_materials"],
    "no_data_flags": {
      "budget": false,
      "timeline": false,
      "deliverables": false,
      "audience": false,
      "objectives": false,
      "creative_references": false,
      "production_requirements": false,
      "additional_materials": false
    }
  }
}

Return only JSON.`;

    // === PRE-PROCESS ALL CONTENT ===
    let allContent = '';
    if (emailContext && emailContext !== contentToProcess) {
      allContent += `=== EMAIL/TEXT INPUT ===\n${emailContext}\n\n`;
    }
    if (contentToProcess && contentToProcess !== emailContext) {
      allContent += `=== DOCUMENT CONTENT ===\n${contentToProcess}\n\n`;
    } else if (!emailContext) {
      allContent += `=== CONTENT ===\n${contentToProcess}\n\n`;
    }
    
    // Add reference documents for additional context
    if (documentsByType.creative_deck.length > 0) {
      allContent += `=== CREATIVE REFERENCE DOCUMENTS ===\n${documentsByType.creative_deck.join('\n\n')}\n\n`;
    }
    if (documentsByType.schedule.length > 0) {
      allContent += `=== PRODUCTION REQUIREMENTS ===\n${documentsByType.schedule.join('\n\n')}\n\n`;
    }
    if (documentsByType.reference.length > 0) {
      allContent += `=== ADDITIONAL MATERIALS ===\n${documentsByType.reference.join('\n\n')}\n\n`;
    }
    
    // Apply ChatGPT's pre-processing
    const { normalized, hints } = normalizeTextForExtraction(allContent);
    
    console.log("🔧 PRE-PROCESSING RESULTS:", {
      originalLength: allContent.length,
      normalizedLength: normalized.length,
      hintsDetected: hints.length,
      hints: hints
    });
    
    // Create user prompt with hints
    let userPrompt = normalized;
    if (hints.length > 0) {
      userPrompt = `DETECTED HINTS:\n${hints.join('\n')}\n\n===CONTENT===\n${normalized}`;
    }
    
    console.log("🎯 USER PROMPT LENGTH:", userPrompt.length);

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userPrompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 1, // GPT-5 only supports default temperature
      max_completion_tokens: 8000 // Increased from 5000 for more comprehensive extraction
    });

    // === USE CHATGPT'S SAFE PARSING ===
    const rawResponse = response.choices[0].message.content || '{}';
    const parseResult = safeParseExtraction(rawResponse);
    
    if (!parseResult.ok) {
      console.error("🚨 EXTRACTION PARSING FAILED:", parseResult.error);
      return sendError(res, 500, "AI extraction failed validation", parseResult.error);
    }
    
    const extractedData = parseResult.data;
    console.log("✅ EXTRACTION SUCCESSFUL - No data flags:", extractedData.meta.no_data_flags);

    // === TRANSFORM CHATGPT SCHEMA TO LEGACY FORMAT ===
    // The existing codebase expects the old schema structure, so we need to transform
    // ChatGPT's new schema to be compatible with the existing logic
    
    console.log("🔄 TRANSFORMING CHATGPT SCHEMA TO LEGACY FORMAT");
    
    // Create the legacy extractedData structure
    const legacyExtractedData: any = {
      documentMode: "text-heavy", // Default since ChatGPT schema doesn't have this
      fields: {},
      metadata: {
        extractionQuality: 80, // Default value
        ambiguities: [],
        suggestions: [],
        missingFields: []
      },
      mapped_tags: extractedData.tags?.canonical || [],
      canonicalTags: extractedData.tags?.canonical || [],
      rawTagInsights: extractedData.tags?.raw || [],
      raw_tag_insights: extractedData.tags?.raw || []
    };
    
    // Transform ChatGPT fields to legacy format
    if (extractedData.project?.title) {
      legacyExtractedData.fields.title = { value: extractedData.project.title, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.project?.summary) {
      legacyExtractedData.fields.briefSummary = { value: extractedData.project.summary, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.project?.business_challenge) {
      legacyExtractedData.fields.businessChallenge = { value: extractedData.project.business_challenge, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.project?.objectives?.length) {
      legacyExtractedData.fields.campaignObjectives = { value: extractedData.project.objectives, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.deliverables?.length) {
      const deliverableStrings = extractedData.deliverables.map(d => 
        `${d.count || 1} x ${d.type}${d.duration_sec ? ` (${d.duration_sec}s)` : ''}${d.notes ? ` - ${d.notes}` : ''}`
      );
      legacyExtractedData.fields.deliverables = { value: deliverableStrings, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.budget && (extractedData.budget.min || extractedData.budget.max)) {
      legacyExtractedData.fields.budget = {
        value: {
          min: extractedData.budget.min,
          max: extractedData.budget.max
        },
        confidence: extractedData.budget.confidence > 0.7 ? "high" : extractedData.budget.confidence > 0.4 ? "medium" : "low",
        confidenceScore: extractedData.budget.confidence
      };
    }
    
    if (extractedData.timeline && extractedData.timeline.evidence) {
      // Convert timeline milestones to readable format
      const milestonesText = extractedData.timeline.milestones?.length 
        ? extractedData.timeline.milestones.map(m => `${m.name}${m.date ? ` (${m.date})` : ''}`).join('; ')
        : '';
      
      const timelineText = [
        extractedData.timeline.evidence,
        milestonesText ? `Milestones: ${milestonesText}` : ''
      ].filter(Boolean).join(' | ');
      
      legacyExtractedData.fields.timeline = { 
        value: timelineText, 
        confidence: "medium", 
        confidenceScore: extractedData.timeline.confidence,
        milestones: extractedData.timeline.milestones || [],
        start_date: extractedData.timeline.start_date,
        end_date: extractedData.timeline.end_date
      };
    }
    
    if (extractedData.locations?.length) {
      legacyExtractedData.fields.location = { value: extractedData.locations.join(', '), confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.target_audience && extractedData.target_audience.evidence) {
      const audienceDescription = [
        ...extractedData.target_audience.demographics,
        ...extractedData.target_audience.psychographics,
        ...extractedData.target_audience.markets
      ].join(', ');
      legacyExtractedData.fields.targetAudience = { value: audienceDescription, confidence: "high", confidenceScore: 0.9 };
    }
    
    if (extractedData.creative_direction) {
      const creativeDesc = [
        ...extractedData.creative_direction.tone,
        ...extractedData.creative_direction.style_refs
      ].join(', ');
      if (creativeDesc) {
        legacyExtractedData.fields.creativeDirection = { value: creativeDesc, confidence: "medium", confidenceScore: 0.7 };
      }
    }
    
    // Update missing fields based on ChatGPT's no_data_flags
    if (extractedData.meta?.no_data_flags) {
      const flags = extractedData.meta.no_data_flags;
      if (flags.budget) legacyExtractedData.metadata.missingFields.push('budget');
      if (flags.timeline) legacyExtractedData.metadata.missingFields.push('timeline');
      if (flags.deliverables) legacyExtractedData.metadata.missingFields.push('deliverables');
      if (flags.audience) legacyExtractedData.metadata.missingFields.push('targetAudience');
      if (flags.objectives) legacyExtractedData.metadata.missingFields.push('campaignObjectives');
    }
    
    console.log("✅ LEGACY TRANSFORMATION COMPLETE:", {
      fieldsCount: Object.keys(legacyExtractedData.fields).length,
      tagsCount: legacyExtractedData.mapped_tags.length,
      missingFields: legacyExtractedData.metadata.missingFields
    });
    
    // === ENHANCED LOGGING (PER COMPATIBILITY PLAN) ===
    console.log("[EXTRACT] no_data_flags:", extractedData.meta?.no_data_flags);
    console.log("[EXTRACT] budget:", legacyExtractedData.fields?.budget);
    console.log("[EXTRACT] timeline_text:", legacyExtractedData.fields?.timeline?.value);
    console.log("[EXTRACT] timeline_milestones:", legacyExtractedData.fields?.timelineMilestones?.value?.length || 0);
    console.log("[EXTRACT] deliverables_str:", legacyExtractedData.fields?.deliverables?.value);
    console.log("[EXTRACT] deliverables_struct:", legacyExtractedData.fields?.deliverablesStructured?.value?.length || 0);
    
    // === APPLY COMPATIBILITY MAPPER ===
    // Transform structured fields to legacy format for backward compatibility
    console.log("[EXTRACT] Applying compatibility mapper to fields...");
    const compatibleFields = foldStructuredIntoLegacy(legacyExtractedData.fields);
    legacyExtractedData.fields = compatibleFields;
    
    // Use the transformed data for the rest of the function
    // Replace ChatGPT extractedData with legacy-compatible structure
    // Note: From this point forward, we use legacyExtractedData which has the expected schema
    const transformedData = legacyExtractedData;

    // Document mode validation and fallback logic
    const validModes = ["text-heavy", "image-heavy", "mixed"];
    if (!transformedData.documentMode || !validModes.includes(transformedData.documentMode)) {
      const docContent = contentToProcess.toLowerCase();
      transformedData.documentMode =
        docContent.includes("deck") || docContent.includes("slide") || docContent.includes("visual") || docContent.includes("presentation")
          ? "image-heavy"
          : docContent.includes("pdf") && docContent.includes("text")
          ? "mixed"
          : "text-heavy";
      console.log("📄 DOCUMENT MODE VALIDATION/FALLBACK APPLIED:", transformedData.documentMode);
    } else {
      console.log("📄 DOCUMENT MODE FROM AI:", transformedData.documentMode);
    }

    // Generate Brief Summary if missing from AI response
    if (transformedData.fields && !transformedData.fields.briefSummary) {
      try {
        const { title, background, businessChallenge } = transformedData.fields;
        let briefSummaryText = '';
        
        if (title?.value && background?.value) {
          // Create a polished 2-3 sentence summary
          const concept = title.value;
          const context = background.value;
          const challenge = businessChallenge?.value || '';
          
          briefSummaryText = `${concept} aims to ${context.toLowerCase()}`;
          if (challenge) {
            briefSummaryText += ` by addressing ${challenge.toLowerCase()}`;
          }
          briefSummaryText += '. This campaign combines strategic storytelling with authentic creative execution to deliver impactful brand messaging.';
        }
        
        if (briefSummaryText) {
          transformedData.fields.briefSummary = {
            value: briefSummaryText,
            confidence: "medium",
            confidenceScore: 0.7
          };
          console.log("Generated Brief Summary:", briefSummaryText);
        }
      } catch (error) {
        console.error("Failed to generate Brief Summary:", error);
      }
    }

    // Generate strategic fields if missing from AI response
    if (transformedData.fields) {
      const content = contentToProcess.toLowerCase();
      
      // Generate keyInsights if missing
      if (!transformedData.fields.keyInsights) {
        const insightKeywords = ['insight', 'truth', 'behavior', 'cultural', 'audience'];
        for (const keyword of insightKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            transformedData.fields.keyInsights = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }

      // Generate creativeDirection if missing
      if (!transformedData.fields.creativeDirection) {
        const directionKeywords = ['creative direction', 'visual', 'cinematic', 'styling', 'production'];
        for (const keyword of directionKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            transformedData.fields.creativeDirection = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }

      // Generate campaignProposition if missing
      if (!transformedData.fields.campaignProposition && transformedData.fields.title?.value) {
        const proposition = `${transformedData.fields.title.value} delivers a compelling message that resonates with the target audience through strategic creative execution.`;
        transformedData.fields.campaignProposition = {
          value: proposition,
          confidence: "medium",
          confidenceScore: 0.6
        };
      }

      // Generate toneAndManner if missing
      if (!transformedData.fields.toneAndManner) {
        const toneKeywords = ['tone', 'manner', 'voice', 'emotional', 'personality'];
        for (const keyword of toneKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            transformedData.fields.toneAndManner = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }
    }

    // === USE TRANSFORMED DATA FOR ALL REMAINING OPERATIONS ===
    // Note: All extractedData references below should use transformedData
    
    // Add tag analysis directly here - analyze BOTH email text AND extracted text
    const combinedContentForTags = [emailContext, ...Object.values(documentsByType).flat()].filter(Boolean).join('\n\n');
    console.log("Starting direct tag analysis for content:", combinedContentForTags.substring(0, 200));
    
    // Enhanced tag analysis - use combined content, not just contentToProcess
    const content = combinedContentForTags.toLowerCase();
    const canonicalPatterns = {
      'cinematic': ['cinematic', 'cinema', 'filmic', 'movie', 'film'],
      'dramatic': ['dramatic', 'drama', 'intense', 'powerful', 'fibes'],
      'minimalist': ['minimalist', 'minimal', 'clean', 'simple'],
      'modern': ['modern', 'contemporary', 'current', 'today'],
      'luxury': ['luxury', 'premium', 'high-end', 'upscale'],
      'automotive': ['automotive', 'car', 'vehicle', 'auto'],
      'commercial': ['commercial', 'advertisement', 'ad', 'marketing', 'spot', 'spots', 'campaigns'],
      'handheld': ['handheld', 'hand-held', 'shaky', 'mobile'],
      'natural styling': ['natural styling', 'natural', 'organic', 'authentic', 'feel-good'],
      'urban': ['urban', 'city', 'metropolitan', 'street'],
      'emotional': ['emotional', 'emotion', 'feeling', 'heartfelt', 'feel the'],
      'storytelling': ['storytelling', 'narrative', 'story', 'tale'],
      'comedy': ['comedy', 'comedic', 'humor', 'humorous', 'playful', 'fun'],
      'action': ['action', 'athletic', 'moves', 'practical effects', 'feats'],
      'slow-motion': ['slow-motion', 'slow motion', 'slo-mo'],
      'family': ['family', 'parents', 'grandma', 'household'],
      'food': ['food', 'cereal', 'fiber', 'kellogg', 'nutrition'],
      'dialogue-heavy': ['dialogue', 'conversation', 'talking'],
      'visual': ['visual', 'spectacle', 'effects', 'gif', 'shareable']
    };
    
    const mappedTags: any[] = [];
    const rawTagInsights: any[] = [];
    
    // Find canonical tags
    console.log(`🔍 TAG SEARCH - Content preview: "${content.substring(0, 500)}..."`);
    console.log(`🔍 TAG SEARCH - Checking patterns:`, Object.keys(canonicalPatterns));
    
    Object.entries(canonicalPatterns).forEach(([tag, patterns]) => {
      const foundPattern = patterns.find(pattern => {
        const match = content.includes(pattern.toLowerCase());
        if (match) {
          console.log(`✅ MATCH FOUND: "${pattern}" in content for tag: ${tag}`);
        }
        return match;
      });
      if (foundPattern) {
        mappedTags.push(tag);
        console.log(`Found tag: ${tag} via pattern: ${foundPattern}`);
      }
    });
    
    // Extract raw insights
    const insightPatterns = [
      /(\w+\s+styling)/g,
      /(\w+\s+camera\s+work)/g,
      /(\w+\s+lighting)/g,
      /(\w+\s+approach)/g,
      /(\w+\s+commercial)/g,
      /(\w+\s+showcase)/g,
      /(\w+\s+brand)/g
    ];
    
    insightPatterns.forEach(pattern => {
      const matches = combinedContentForTags.match(pattern);
      if (matches) {
        matches.forEach((match: string) => {
          const insight = match.trim();
          if (insight.length > 3 && !rawTagInsights.includes(insight)) {
            rawTagInsights.push(insight);
          }
        });
      }
    });
    
    // Add tags to extracted data
    transformedData.mapped_tags = mappedTags;
    transformedData.raw_tag_insights = rawTagInsights;
    
    console.log("Direct tag analysis results:", { mappedTags, rawTagInsights });

    // Add benchmarking data based on historical projects
    const benchmarkData = await generateBenchmarkData(extractedData);
    
    const scopeAnalysis = performBudgetScopeAnalysis(extractedData);
    
    // Phase 4: Performance tracking and analytics  
    const endTime = Date.now();
    const processingTimeMs = endTime - requestStartTime;
    
    // Count extracted fields for analytics
    const fieldsExtracted = Object.keys(extractedData.fields || {}).filter(
      key => extractedData.fields[key]?.value && extractedData.fields[key].value !== ""
    ).length;
    
    // Log performance metrics for Phase 4 analytics
    console.log('AI Extraction Performance:', {
      processingTimeMs,
      fieldsExtracted,
      documentType: uploadMethod === 'url' ? 'slides_url' : 'text_paste',
      benchmarkGenerated: !!benchmarkData,
      scopeWarnings: scopeAnalysis.suggestions.length,
      extractionQuality: extractedData.metadata?.extractionQuality || 0
    });

    // Enhanced Tag Processing (PRD v2.3)
    const processTagStrategy = async (extractedData: any) => {
      const mappedTags = extractedData.mapped_tags || [];
      const rawTagInsights = extractedData.raw_tag_insights || [];
      
      console.log('Processing enhanced tag strategy:', { mappedTags, rawTagInsights });
      
      // Store the raw insights for future analysis and director matching refinement
      if (rawTagInsights.length > 0) {
        extractedData.rawTagInsights = rawTagInsights;
      }
      
      // Auto-assign canonical tags to projects (when project is created)
      // This will be handled in the project creation flow
      extractedData.canonicalTags = mappedTags;
      
      return { mappedTags, rawTagInsights };
    };
    
    // Process tag strategy
    await processTagStrategy(extractedData);

    // Combine results with enhanced intelligence
    extractedData.benchmarkData = benchmarkData;
    
    // Add scope analysis suggestions to the metadata or suggestions array
    if (scopeAnalysis.suggestions.length > 0) {
      // Check if suggestions are in metadata or top level
      if (extractedData.metadata?.suggestions) {
        extractedData.metadata.suggestions = [...extractedData.metadata.suggestions, ...scopeAnalysis.suggestions];
      } else if (extractedData.suggestions) {
        extractedData.suggestions = [...extractedData.suggestions, ...scopeAnalysis.suggestions];
      } else {
        // Create suggestions array if it doesn't exist
        extractedData.suggestions = scopeAnalysis.suggestions;
      }
    }

    // Debug: Log what we're sending to frontend
    console.log("🔍 SENDING TO FRONTEND:", {
      mapped_tags: extractedData.mapped_tags,
      canonicalTags: extractedData.canonicalTags,
      rawTagInsights: extractedData.rawTagInsights,
      raw_tag_insights: extractedData.raw_tag_insights,
      allKeys: Object.keys(extractedData)
    });

    // --- BEGIN ENHANCED INFERENCE LOGIC ---

    // 1. Infer date ranges from phrases like "last two weeks of August"
    try {
      const shootDateMatch = contentToProcess.match(/last\s+two\s+weeks\s+of\s+(\w+)/i);
      if (shootDateMatch) {
        const month = shootDateMatch[1];
        const parsedDate = new Date(`${month} 1, ${new Date().getFullYear()}`);
        if (!isNaN(parsedDate.getTime())) {
          const monthIndex = parsedDate.getMonth();
          const year = parsedDate.getFullYear();
          const startDate = new Date(year, monthIndex, 15);
          const endDate = new Date(year, monthIndex + 1, 0); // end of month

          extractedData.fields.timeline = {
            value: {
              shootWindow: `${startDate.toDateString()} – ${endDate.toDateString()}`
            },
            confidence: "medium",
            confidenceScore: 0.6
          };
        }
      }
    } catch (err) {
      console.warn("Failed to infer shoot dates:", err);
    }

    // 2. Infer budget from descriptive terms
    try {
      const budgetText = contentToProcess.toLowerCase();
      if (budgetText.includes("healthy budget")) {
        extractedData.fields.budget = {
          min: 100000,
          max: 250000,
          confirmed: false,
          confidence: "medium",
          confidenceScore: 0.6,
          notes: "'Healthy budget' implies mid-6 figure range. Estimated range: $100K–$250K"
        };
      }
    } catch (err) {
      console.warn("Budget inference error:", err);
    }

    // 3. Append to notes field for important but non-schema content
    try {
      const twoDirectorMatch = contentToProcess.match(/two directors[^\\.\\n]+/i);
      if (twoDirectorMatch) {
        if (!extractedData.fields.notes) {
          extractedData.fields.notes = {
            value: "",
            confidence: "low",
            confidenceScore: 0.4
          };
        }
        extractedData.fields.notes.value += `\nLogistical Requirement: ${twoDirectorMatch[0]}`;
      }
    } catch (err) {
      console.warn("Notes field patching error:", err);
    }

    // 4. Attempt basic tone inference
    try {
      const toneHints = ["stylish", "elegant", "moody", "playful", "dramatic", "cinematic"];
      const foundTone = toneHints.find(tone => contentToProcess.toLowerCase().includes(tone));
      if (foundTone && !extractedData.fields.toneAndManner) {
        extractedData.fields.toneAndManner = {
          value: foundTone,
          confidence: "medium",
          confidenceScore: 0.6
        };
      }
    } catch (err) {
      console.warn("Tone inference error:", err);
    }

    // 5. Add fallback project type if visually-driven
    try {
      if (!extractedData.fields.projectType && /visual|design|storytelling/.test(contentToProcess.toLowerCase())) {
        extractedData.fields.projectType = {
          value: "Branded visual content",
          confidence: "medium",
          confidenceScore: 0.6
        };
      }
    } catch (err) {
      console.warn("Project type fallback error:", err);
    }

    // --- END ENHANCED INFERENCE LOGIC ---

    // Extract text components for intel processing
    const emailText = emailContext || ''; // Email/text content from request body
    const deckText = documentsByType.creative_deck.join('\n\n') || ''; // PDF/deck content
    
    // Combine email context and document text for comprehensive AI analysis
    const combinedContent = [emailText, deckText].filter(Boolean).join('\n\n--- DOCUMENT CONTENT ---\n\n');
    const pdfPath = req.files && req.files[0] ? req.files[0].path : '';
    
    // Get all tags for mapping
    const allTags = await storage.getAllTags();
    
    // Build intel and tag suggestions using combined content
    const intel = buildBriefIntel(emailText, deckText);
    
    // TEMPORARILY DISABLED: Don't overwrite existing tags with placeholder data
    // const { mapped_tags, canonicalTags, rawTagInsights: intelRawTagInsights } = buildTagMapping(
    //   combinedContent,
    //   allTags
    // );
    
    // Keep the existing tags that were correctly extracted above
    console.log("🔍 PRESERVING EXTRACTED TAGS:", {
      existing_mapped_tags: extractedData.mapped_tags,
      existing_canonicalTags: extractedData.canonicalTags
    });

    // Store intel in project if projectId provided
    if (projectIdNum && projectIdNum > 0) {
      // Prepare project field updates from extracted data
      const projectUpdates: any = {
        intel: {
          extracted: intel.extracted || {},
          inferred: intel.inferred || {},
          signals: intel.signals || {},
          confidence: intel.confidence || {},
          evidence: intel.evidence || [],
          assets: {
            posterPage: undefined,
            thumbnails: [],
            palette: []
          }
        }
      };

      // Update project fields from AI extraction
      const fields = transformedData.fields || {};
      
      if (fields.title?.value) {
        projectUpdates.title = fields.title.value;
      }
      
      if (fields.briefSummary?.value) {
        projectUpdates.description = fields.briefSummary.value;
      }
      
      if (fields.location?.value) {
        projectUpdates.location = fields.location.value;
      }
      
      if (fields.budget?.value) {
        // Handle both object and number formats
        if (typeof fields.budget.value === 'object' && fields.budget.value.min) {
          projectUpdates.budget_min = fields.budget.value.min;
          projectUpdates.budget_max = fields.budget.value.max || fields.budget.value.min;
        } else if (typeof fields.budget.value === 'number') {
          projectUpdates.budget_min = projectUpdates.budget_max = fields.budget.value;
        }
      }
      
      if (fields.timeline?.value && typeof fields.timeline.value === 'object') {
        if (fields.timeline.value.start_date) {
          projectUpdates.start_date = fields.timeline.value.start_date;
        }
        if (fields.timeline.value.end_date) {
          projectUpdates.end_date = fields.timeline.value.end_date;
        }
      }

      try {
        await storage.updateProject(projectIdNum, projectUpdates);
        console.log(`✅ Project ${projectIdNum} updated with extracted data:`, {
          title: projectUpdates.title ? 'updated' : 'not changed',
          description: projectUpdates.description ? 'updated' : 'not changed',
          location: projectUpdates.location ? 'updated' : 'not changed',
          budget: projectUpdates.budget_min ? `${projectUpdates.budget_min}-${projectUpdates.budget_max}` : 'not changed',
          timeline: projectUpdates.start_date ? `${projectUpdates.start_date} to ${projectUpdates.end_date}` : 'not changed'
        });
      } catch (projectUpdateError) {
        console.error(`❌ Failed to update project ${projectIdNum} with extracted data:`, projectUpdateError);
        console.log(`⚠️ Continuing with file processing despite project update error...`);
      }
    }

    // CRITICAL DEBUGGING: Check if we reach this point
    console.log(`🚨 [CRITICAL DEBUG] Reached file processing section - this should appear in logs!`);
    console.log(`🚨 [CRITICAL DEBUG] Current execution context:`, {
      projectIdNum,
      hasFiles: !!files,
      filesLength: files?.length || 0,
      hasReqFiles: !!req.files
    });

    // Save uploaded documents to database and disk for thumbnail generation
    // CRITICAL FIX: Process files even without projectId for new projects
    console.log(`🔍 DEBUG - Files to process: ${files?.length || 0}, ProjectId: ${projectIdNum || 'none (new project)'}`);
    console.log(`🔍 DEBUG - Files variable state:`, files ? `Array with ${files.length} items` : 'undefined/null');
    console.log(`🔍 DEBUG - req.files state:`, req.files ? 'present' : 'missing');
    
    // Ensure files is properly populated - check req.files again in case of scoping issues
    if (!files || files.length === 0) {
      if (req.files) {
        console.log(`🔧 FIXING - Repopulating files array from req.files`);
        if (Array.isArray(req.files)) {
          files = req.files;
        } else {
          const fileFields = req.files as { [fieldname: string]: Express.Multer.File[] };
          files = [
            ...(fileFields.file || []),
            ...(fileFields.files || [])
          ];
        }
        console.log(`🔧 FIXED - Files array now has ${files.length} items`);
      }
    }
    
    // Array to store uploaded file info for response
    const uploadedFilesInfo: any[] = [];
    
    if (files && files.length > 0) {
      const fs = await import('fs');
      const path = await import('path');
      
      for (const file of files) {
        try {
          console.log(`🔍 DEBUG - Processing file: ${file.originalname}, size: ${file.size}, type: ${file.mimetype}`);
          console.log(`🔍 DEBUG - File buffer length: ${file.buffer?.length || 'undefined'} bytes`);
            
            // Block zero-byte or tiny uploads
            if (!file.size || file.size < 100) {
              console.error(`❌ Upload rejected: ${file.originalname} is too small (${file.size} bytes)`);
              continue; // Skip this file but don't fail the whole request
            }
            
            // Enhanced MIME type detection - fix for wrong MIME types
            let detectedMimeType = file.mimetype;
            const fileExt = file.originalname.toLowerCase().split('.').pop();
            
            console.log(`🔍 MIME Detection - Original: ${file.mimetype}, Extension: ${fileExt}`);
            
            // Fix common MIME type issues using file extension as backup
            if (fileExt === 'pdf' && file.mimetype !== 'application/pdf') {
              console.log(`🔧 MIME Fix - Correcting ${file.mimetype} to application/pdf based on .pdf extension`);
              detectedMimeType = 'application/pdf';
            }
            
            console.log(`🔍 MIME Detection Result - Final: ${detectedMimeType}`);
            
            // Validate PDF mimetype
            if (detectedMimeType !== 'application/pdf') {
              console.warn('[upload] unexpected mimetype', detectedMimeType);
            }
            
            // Create a unique filename with timestamp
            const timestamp = Date.now();
            const randomSuffix = Math.floor(Math.random() * 1000000);
            const fileExtension = path.extname(file.originalname);
            const sanitizedBaseName = file.originalname.replace(fileExtension, '').replace(/[^a-zA-Z0-9\-_\s]/g, '');
            const uniqueFileName = `documents-${projectIdNum || 'temp'}-${timestamp}-${randomSuffix}${fileExtension}`;
            
            let documentUrl: string;
            let filePath: string;
            
            // Import Object Storage utilities
            const { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } = await import('../services/object-storage');
            
            // Use Object Storage in production for persistent storage
            if (isObjectStorageConfigured() && isProductionEnvironment()) {
              console.log(`☁️ [DOCUMENTS] Using Object Storage for persistent document storage`);
              
              try {
                // Convert PDF buffer to base64 for Object Storage (same fix as images)
                const base64Content = file.buffer.toString('base64');
                console.log(`🔍 PDF DEBUG - Converting buffer (${file.buffer.length} bytes) to base64 (${base64Content.length} chars)`);
                
                // Upload document to Object Storage with base64 encoding using uploadFromText method for base64
                documentUrl = await uploadFileToStorage(uniqueFileName, file.buffer, detectedMimeType);
                console.log(`✅ [OBJECT STORAGE] Document uploaded with base64 encoding: ${documentUrl}`);
                
                // For thumbnail generation, we still need a local file temporarily
                filePath = path.join(process.cwd(), 'uploads', uniqueFileName);
                
                // Ensure uploads directory exists
                const uploadsDir = path.join(process.cwd(), 'uploads');
                if (!fs.existsSync(uploadsDir)) {
                  await fs.promises.mkdir(uploadsDir, { recursive: true });
                }
                
                await fs.promises.writeFile(filePath, file.buffer);
                console.log(`📁 Temporary file created for thumbnails: ${filePath}`);
              } catch (storageError) {
                console.error(`❌ [OBJECT STORAGE] Failed to upload document, falling back to filesystem:`, storageError);
                // Fallback to filesystem
                filePath = path.join(process.cwd(), 'uploads', uniqueFileName);
                
                // Ensure uploads directory exists
                const uploadsDir = path.join(process.cwd(), 'uploads');
                if (!fs.existsSync(uploadsDir)) {
                  await fs.promises.mkdir(uploadsDir, { recursive: true });
                }
                
                await fs.promises.writeFile(filePath, file.buffer);
                documentUrl = `/${filePath}`;
              }
            } else {
              // Development mode - use filesystem
              console.log(`📁 [DOCUMENTS] Using filesystem storage (development mode)`);
              filePath = path.join(process.cwd(), 'uploads', uniqueFileName);
              
              // Ensure uploads directory exists
              const uploadsDir = path.join(process.cwd(), 'uploads');
              if (!fs.existsSync(uploadsDir)) {
                await fs.promises.mkdir(uploadsDir, { recursive: true });
              }
              
              await fs.promises.writeFile(filePath, file.buffer);
              documentUrl = `/${filePath}`;
            }
            
            console.log(`💾 Document stored:`, { 
              url: documentUrl,
              size: file.size,
              bufferSize: file.buffer.length 
            });
            
            // Classify document type
            const classifyDocument = (filename: string) => {
              const lower = filename.toLowerCase();
              if (lower.includes('brief') || lower.includes('briefing')) return 'brief';
              if (lower.includes('creative') || lower.includes('deck') || lower.includes('presentation')) return 'creative_deck';
              if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('timeline')) return 'schedule';
              if (lower.includes('budget') || lower.includes('cost')) return 'budget';
              if (lower.includes('contract') || lower.includes('agreement')) return 'contract';
              return 'reference';
            };
            
            // Save document to database - projectId should now always be available from frontend
            await storage.createProjectDocument({
              projectId: projectIdNum,
              fileName: file.originalname,
              filePath: documentUrl,
              fileSize: file.size,
              fileType: detectedMimeType, // Use corrected MIME type
              documentType: classifyDocument(file.originalname),
              description: `Uploaded via AI Brief Analysis - ${classifyDocument(file.originalname)}`,
              uploadedBy: req.user?.id || 160,
              textContent: null,
            });
            console.log(`💾 Saved document to database: ${file.originalname} -> ${documentUrl}`);
            
            // Generate thumbnails for PDF files - use enhanced detection
            const isPDF = detectedMimeType === 'application/pdf' || 
                         file.originalname.toLowerCase().endsWith('.pdf');
            
            console.log(`🔍 PDF Detection Debug:`, {
              fileName: file.originalname,
              detectedMimeType,
              originalMimeType: file.mimetype,
              isPDF,
              filePath
            });
            
            if (isPDF) {
              console.log(`🎨 Starting thumbnail generation for PDF: ${filePath} (projectId: ${projectIdNum})`);
              
              try {
                const result = await generateThumbnails({ filePath, fileName: uniqueFileName, outputDir: 'public/uploads' });
                console.log(`🎨 Thumbnail generation completed:`, result);
                
                if (result.thumbnailImageUrl && result.posterImageUrl) {
                  console.log(`🔍 [DATABASE UPDATE] Attempting to update project ${projectIdNum} with thumbnail URLs:`);
                  console.log(`🔍 [DATABASE UPDATE] thumbnailImageUrl: ${result.thumbnailImageUrl}`);
                  console.log(`🔍 [DATABASE UPDATE] posterImageUrl: ${result.posterImageUrl}`);
                  
                  // Update project with ONLY the thumbnail URLs to avoid any schema conflicts
                  const updateResult = await storage.updateProject(projectIdNum, {
                    thumbnailImageUrl: result.thumbnailImageUrl,
                    posterImageUrl: result.posterImageUrl,
                  });
                  
                  // Update intel separately if needed
                  // Note: intel field update removed temporarily to isolate thumbnail issue
                  
                  console.log(`✅ [DATABASE UPDATE] Project ${projectIdNum} update completed:`, updateResult ? {
                    id: updateResult.id,
                    thumbnailImageUrl: updateResult.thumbnailImageUrl,
                    posterImageUrl: updateResult.posterImageUrl,
                  } : 'UPDATE FAILED - No result returned');
                  
                  if (!updateResult) {
                    console.error(`❌ [DATABASE UPDATE] Project update returned null - database update may have failed`);
                  } else if (!updateResult.thumbnailImageUrl || !updateResult.posterImageUrl) {
                    console.error(`❌ [DATABASE UPDATE] Thumbnail URLs missing from updated project:`, {
                      thumbnailImageUrl: updateResult.thumbnailImageUrl,
                      posterImageUrl: updateResult.posterImageUrl,
                    });
                  } else {
                    console.log(`✅ [DATABASE UPDATE] Thumbnail URLs successfully saved to database`);
                  }
                } else {
                  console.error(`❌ Thumbnail generation returned null URLs for project ${projectIdNum}`);
                }
              } catch (err) {
                console.error(`❌ [THUMBNAIL ERROR] Failed to generate thumbnails for project ${projectIdNum}:`, err);
              }
            }
            
          } catch (fileError) {
            console.error(`Error saving file ${file.originalname}:`, fileError);
          }
        }
    }

    // Send to client (keeps current API contract + our extras)
    res.json({
      ...transformedData,
      // Add intel fields
      extracted: intel.extracted,
      inferred: intel.inferred,
      signals: intel.signals,
      confidence: intel.confidence,
      assets: intel.assets,
      // Add uploaded files info for client to process later
      uploadedFiles: uploadedFilesInfo,
      // Tag results are already in transformedData.mapped_tags and transformedData.canonicalTags
      // No need to override them since we preserved the correctly extracted values
    });

  } catch (error) {
    console.error('AI extraction error:', error);
    sendError(res, 500, "Failed to process brief with AI");
  }
}