import { Request, Response } from "express";
import { storage } from "../storage";
import { openai } from "../utils/openaiClient";
import { buildBriefIntel, buildTagMapping } from '../services/brief/extraction';
import { generateThumbnails } from '../services/brief/assetWorker';
import type { Tag } from '../services/brief/types';

// Extract the utility function from routes
const sendError = (res: any, statusCode: number, message: string, details?: any) => {
  const errorResponse: any = { error: message };
  if (details) errorResponse.details = details;
  return res.status(statusCode).json(errorResponse);
};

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
    const { text, url, uploadMethod, projectId } = req.body;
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
    
    console.log('Request body:', { text: text ? 'provided' : 'missing', url, uploadMethod, filesCount: files.length });
    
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
        // Classify document types based on filename patterns
        const classifyDocument = (filename: string) => {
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
          
          const docType = classifyDocument(file.originalname);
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
            const mammoth = await import('mammoth');
            console.log('🔍 DOCX DEBUG - About to parse DOCX buffer of size:', file.buffer.length);
            const result = await mammoth.extractRawText({ buffer: file.buffer });
            console.log('🔍 DOCX DEBUG - Successfully parsed DOCX, text length:', result.value.length);
            extractedText = result.value;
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

    // Enhanced system prompt with improved structure and step-by-step reasoning
    const systemPrompt = `You are an expert AI assistant that extracts structured data from creative briefs—regardless of format or completeness. Use careful reasoning ("think step by step") and provide confidence signals for each field. If uncertain, signal it and return null.

### Task:
Extract the following fields and output valid JSON matching this schema (only these keys in this order). Follow the example exactly.

Schema:
{
  "documentMode": "text-heavy" | "image-heavy" | "mixed",
  "fields": {
    "title": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "description": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "briefSummary": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "background": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "businessChallenge": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "campaignObjectives": { "value": string[]|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "deliverables": { "value": string[]|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "budget": { "value": { "min": number|null, "max": number|null }|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "timeline": { "value": object|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "location": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "targetAudience": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "projectType": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "keyInsights": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "creativeDirection": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "campaignProposition": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "toneAndManner": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "notes": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number }
  },
  "metadata": {
    "extractionQuality": number,            // 0–100
    "ambiguities": string[],
    "suggestions": string[],
    "missingFields": string[]
  }
}

### Process:
1. Think step by step about each field.
2. If info is clear, fill with value + "high" confidence (~0.9–1.0).
3. If inferred but plausible, "medium" (~0.6–0.8).
4. If missing or unclear, set value to null and confidence "low" (~0.0–0.4); list it in metadata.missingFields.
5. After populating, compute extractionQuality (0–100) based on completeness.
6. List any ambiguities or suggestions.

### Field Definitions:
- title: Project title or campaign name
- description: Short description of what this project is
- briefSummary: Polished 2–3 sentence summary of the creative idea, tone, and key product/brand insight
- background: Any context, history, or client information
- businessChallenge: The commercial problem this work is trying to solve
- campaignObjectives: Array of 1–3 objectives
- deliverables: Array of content outputs (e.g., ["2 x :15s TVCs"])
- budget: Object with min/max numbers
- timeline: Shoot date(s), bid due date, award date, etc.
- location: Where the shoot is expected or ideal to happen
- targetAudience: Who the campaign is meant to reach
- projectType: Type of work (e.g., "TV commercial", "digital campaign")
- keyInsights: Cultural/market truths that justify the creative
- creativeDirection: Visual style, comedic or emotional tone, camera notes
- campaignProposition: 1–2 sentence summary of the campaign's core brand message
- toneAndManner: Specific tone and emotional personality the work should express
- notes: Catch-all for any additional creative content that doesn't fit other fields, including script examples, spot concepts, creative executions, or unique creative elements

Be alert for creative specifics such as: tone (e.g., comedic, naturalistic), cinematic techniques (e.g., slow-motion, practical effects, VFX), unique hooks, script examples, and spot concepts. Extract any script examples or creative executions into the notes field.`;

    // Create comprehensive user prompt that explains the content sources
    let userPrompt = `TASK: Thoroughly analyze ALL the provided content below to extract complete project information. Read through EVERYTHING carefully before extracting data.\n\n`;
    
    // Add context about what content we're analyzing
    if (emailContext && emailContext !== contentToProcess) {
      userPrompt += `=== EMAIL/TEXT INPUT ===\n${emailContext}\n\n`;
    }
    
    if (contentToProcess && contentToProcess !== emailContext) {
      userPrompt += `=== DOCUMENT CONTENT ===\n${contentToProcess}\n\n`;
    } else if (!emailContext) {
      userPrompt += `=== CONTENT ===\n${contentToProcess}\n\n`;
    }
    
    userPrompt += `\n=== CRITICAL INSTRUCTIONS ===
STEP 1: Read through ALL content above completely before starting extraction
STEP 2: Look for information in BOTH sections (email/text AND document content) 
STEP 3: Extract ALL available details - do not skip partial or implicit information
STEP 4: For each field, search the entire content thoroughly
STEP 5: Combine and validate details from all sources
STEP 6: Be comprehensive - extract everything available on first pass

EXTRACTION FOCUS:
- Project titles, names, or campaign names anywhere in the content
- Budget ranges, costs, or financial information (even if mentioned casually)
- Dates, timelines, deadlines, award dates, shoot dates
- Deliverables like "2x :15s", "TV commercial", "digital assets"
- Target audiences, demographics, or customer descriptions  
- Creative directions, styles, tones (comedic, dramatic, natural, etc.)
- Locations, shooting locations, or geographic preferences
- Business challenges, objectives, or campaign goals
- Brand propositions, key messages, or insights
- Technical requirements, specifications, or creative notes

Do not leave fields null if ANY relevant information exists in the content. Extract even partial or inferred information with appropriate confidence levels.`;

    console.log("🎯 COMPREHENSIVE USER PROMPT LENGTH:", userPrompt.length);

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

    const extractedData = JSON.parse(response.choices[0].message.content || '{}');

    // Log what the AI returns for document mode debugging
    console.log("📄 AI RAW RESPONSE documentMode:", extractedData.documentMode);

    // Transform budget to enhanced PRD v2.3 format if needed
    if (extractedData.fields?.budget?.value) {
      console.log("🔄 TRANSFORMING BUDGET TO ENHANCED PRD v2.3 FORMAT");
      const oldBudget = extractedData.fields.budget;
      const min = oldBudget.value.min || 0;
      const max = oldBudget.value.max || min;
      
      // Determine confirmation status from content
      const confirmationKeywords = ['confirmed', 'approved', 'finalized', 'locked', 'secured'];
      const confirmed = confirmationKeywords.some(keyword => 
        contentToProcess.toLowerCase().includes(keyword)
      );
      
      // Generate contextual notes
      let notes = '';
      if (contentToProcess.toLowerCase().includes('pushing for') || contentToProcess.toLowerCase().includes('additional')) {
        notes = `Base budget confirmed at $${min.toLocaleString()}. Team exploring additional funding up to $${max.toLocaleString()} for enhanced production scope.`;
      } else if (contentToProcess.toLowerCase().includes('pending') || contentToProcess.toLowerCase().includes('not finalized')) {
        notes = `Budget range $${min.toLocaleString()} - $${max.toLocaleString()} under review. Final approval pending.`;
      } else {
        notes = `Project budget range: $${min.toLocaleString()} - $${max.toLocaleString()}.`;
      }
      
      extractedData.fields.budget = {
        min: min,
        max: max,
        confirmed: confirmed,
        confidence: oldBudget.confidence || "medium",
        confidenceScore: oldBudget.confidenceScore || 0.5,
        notes: notes
      };
      console.log("✅ BUDGET TRANSFORMED TO ENHANCED FORMAT:", extractedData.fields.budget);
    }

    // Document mode validation and fallback logic
    const validModes = ["text-heavy", "image-heavy", "mixed"];
    if (!extractedData.documentMode || !validModes.includes(extractedData.documentMode)) {
      const docContent = contentToProcess.toLowerCase();
      extractedData.documentMode =
        docContent.includes("deck") || docContent.includes("slide") || docContent.includes("visual") || docContent.includes("presentation")
          ? "image-heavy"
          : docContent.includes("pdf") && docContent.includes("text")
          ? "mixed"
          : "text-heavy";
      console.log("📄 DOCUMENT MODE VALIDATION/FALLBACK APPLIED:", extractedData.documentMode);
    } else {
      console.log("📄 DOCUMENT MODE FROM AI:", extractedData.documentMode);
    }

    // Generate Brief Summary if missing from AI response
    if (extractedData.fields && !extractedData.fields.briefSummary) {
      try {
        const { title, background, businessChallenge } = extractedData.fields;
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
          extractedData.fields.briefSummary = {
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
    if (extractedData.fields) {
      const content = contentToProcess.toLowerCase();
      
      // Generate keyInsights if missing
      if (!extractedData.fields.keyInsights) {
        const insightKeywords = ['insight', 'truth', 'behavior', 'cultural', 'audience'];
        for (const keyword of insightKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            extractedData.fields.keyInsights = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }

      // Generate creativeDirection if missing
      if (!extractedData.fields.creativeDirection) {
        const directionKeywords = ['creative direction', 'visual', 'cinematic', 'styling', 'production'];
        for (const keyword of directionKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            extractedData.fields.creativeDirection = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }

      // Generate campaignProposition if missing
      if (!extractedData.fields.campaignProposition && extractedData.fields.title?.value) {
        const proposition = `${extractedData.fields.title.value} delivers a compelling message that resonates with the target audience through strategic creative execution.`;
        extractedData.fields.campaignProposition = {
          value: proposition,
          confidence: "medium",
          confidenceScore: 0.6
        };
      }

      // Generate toneAndManner if missing
      if (!extractedData.fields.toneAndManner) {
        const toneKeywords = ['tone', 'manner', 'voice', 'emotional', 'personality'];
        for (const keyword of toneKeywords) {
          const match = contentToProcess.match(new RegExp(`${keyword}[^\\n.]*[.\\n]`, 'i'));
          if (match) {
            extractedData.fields.toneAndManner = {
              value: match[0].trim(),
              confidence: "medium",
              confidenceScore: 0.6
            };
            break;
          }
        }
      }
    }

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
    extractedData.mapped_tags = mappedTags;
    extractedData.raw_tag_insights = rawTagInsights;
    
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
      await storage.updateProject(projectIdNum, {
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
      });
    }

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
                filePath = path.join('uploads', uniqueFileName);
                await fs.promises.writeFile(filePath, file.buffer);
              } catch (storageError) {
                console.error(`❌ [OBJECT STORAGE] Failed to upload document, falling back to filesystem:`, storageError);
                // Fallback to filesystem
                filePath = path.join('uploads', uniqueFileName);
                await fs.promises.writeFile(filePath, file.buffer);
                documentUrl = `/${filePath}`;
              }
            } else {
              // Development mode - use filesystem
              console.log(`📁 [DOCUMENTS] Using filesystem storage (development mode)`);
              filePath = path.join('uploads', uniqueFileName);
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
            
            if (isPDF) {
              console.log(`🎨 Starting thumbnail generation for PDF: ${filePath} (projectId: ${projectIdNum})`);
              
              try {
                const result = await generateThumbnails({ filePath, fileName: uniqueFileName, outputDir: 'public/uploads' });
                console.log(`🎨 Thumbnail generation completed:`, result);
                
                if (result.thumbnailImageUrl && result.posterImageUrl) {
                  // Update project with the thumbnail URLs - use snake_case field names to match database schema
                  await storage.updateProject(projectIdNum, {
                    thumbnail_image_url: result.thumbnailImageUrl,
                    poster_image_url: result.posterImageUrl,
                    intel: {
                      ...intel,
                      assets: {
                        posterPage: 1,
                        thumbnails: [{ page: 1, url: result.thumbnailImageUrl }],
                        palette: []
                      }
                    }
                  });
                  console.log(`✅ Project ${projectIdNum} updated with thumbnails:`, { 
                    thumbnailImageUrl: result.thumbnailImageUrl, 
                    posterImageUrl: result.posterImageUrl
                  });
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
      ...extractedData,
      // Add intel fields
      extracted: intel.extracted,
      inferred: intel.inferred,
      signals: intel.signals,
      confidence: intel.confidence,
      assets: intel.assets,
      // Add uploaded files info for client to process later
      uploadedFiles: uploadedFilesInfo,
      // Tag results are already in extractedData.mapped_tags and extractedData.canonicalTags
      // No need to override them since we preserved the correctly extracted values
    });

  } catch (error) {
    console.error('AI extraction error:', error);
    sendError(res, 500, "Failed to process brief with AI");
  }
}