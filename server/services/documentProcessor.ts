import { promises as fs } from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import { openai } from '../utils/openaiClient';
import type { ExtractedBrief, ExtractedField, ProcessingStatus } from '@shared/schema';
import { z } from 'zod';

// Test hook for mocking AI responses
export type JSONCompleter = (args: { prompt: string }) => Promise<string>;
export let __completeJSON__: JSONCompleter | null = null;

// Enhanced validation schema for OpenAI v5 structured responses
const extractionFieldSchema = z.object({
  value: z.any(),
  confidence: z.enum(['high', 'medium', 'low']),
  confidenceScore: z.number().min(0).max(1)
});

const budgetValueSchema = z.object({
  min: z.number(),
  max: z.number(),
  notes: z.string(),
  confirmed: z.boolean()
});

const extractedBriefSchema = z.object({
  documentMode: z.enum(['text-heavy', 'image-heavy', 'mixed']),
  fields: z.object({
    title: extractionFieldSchema.optional(),
    briefSummary: extractionFieldSchema.optional(),
    background: extractionFieldSchema.optional(),
    budget: extractionFieldSchema.extend({
      value: budgetValueSchema
    }).optional(),
    deliverables: extractionFieldSchema.extend({
      value: z.array(z.string())
    }).optional(),
    timeline: extractionFieldSchema.optional()
  }),
  metadata: z.object({
    extractionQuality: z.number().min(0).max(100),
    ambiguities: z.array(z.string()),
    suggestions: z.array(z.string()),
    missingFields: z.array(z.string())
  })
});

export interface DocumentProcessingResult {
  textContent: string;
  extractedData: ExtractedBrief;
  processingTimeMs: number;
  extractedImages?: string[];
}

export class DocumentProcessor {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly SUPPORTED_TYPES = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain'
  ];

  static async processDocument(filePath: string, fileType: string): Promise<DocumentProcessingResult> {
    const startTime = Date.now();

    // Validate file type
    if (!this.SUPPORTED_TYPES.includes(fileType)) {
      throw new Error(`Unsupported file type: ${fileType}`);
    }

    // Extract text based on file type
    let textContent: string;
    let extractedImages: string[] = [];

    try {
      switch (fileType) {
        case 'application/pdf':
          const pdfResult = await this.extractFromPDF(filePath);
          textContent = pdfResult.text;
          extractedImages = pdfResult.images;
          break;
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        case 'application/msword':
          textContent = await this.extractFromWord(filePath);
          break;
        case 'text/plain':
          textContent = await this.extractFromText(filePath);
          break;
        default:
          throw new Error(`Unsupported file type: ${fileType}`);
      }

      // Process with AI
      const extractedData = await this.extractStructuredData(textContent);

      const processingTimeMs = Date.now() - startTime;

      return {
        textContent,
        extractedData,
        processingTimeMs,
        extractedImages
      };
    } catch (error) {
      console.error('Document processing error:', error);
      throw new Error(`Failed to process document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private static async extractFromPDF(filePath: string): Promise<{ text: string; images: string[] }> {
    const buffer = await fs.readFile(filePath);
    // Import pdf-parse using dynamic import
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    
    return {
      text: data.text,
      images: [] // PDF image extraction would go here
    };
  }

  private static async extractFromWord(filePath: string): Promise<string> {
    const buffer = await fs.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  private static async extractFromText(filePath: string): Promise<string> {
    return await fs.readFile(filePath, 'utf-8');
  }

  private static async extractStructuredData(textContent: string): Promise<ExtractedBrief> {
    try {
      // First attempt: OpenAI structured extraction
      const extractedData = await this.performOpenAIExtraction(textContent);
      
      // Apply fallback strategies for missing fields
      const enhancedData = await this.applyFallbackStrategies(textContent, extractedData);
      
      return enhancedData;
    } catch (error) {
      console.error('OpenAI extraction failed, applying full fallback:', error);
      return this.createFallbackExtraction(textContent);
    }
  }

  private static async performOpenAIExtraction(textContent: string): Promise<ExtractedBrief> {
    // Use test hook if available for testing
    const raw = __completeJSON__
      ? await __completeJSON__({ prompt: textContent })
      : null;

    if (raw) {
      // Parse test response and convert to expected format
      const testData = JSON.parse(raw);
      return {
        documentMode: 'text-heavy' as const,
        fields: {},
        metadata: {
          extractionQuality: 80,
          ambiguities: [],
          suggestions: [],
          missingFields: []
        }
      };
    }

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are an AI brief intelligence assistant for Distinkt.co.

Your goal is to parse creative project briefs — which may be a mix of:
- Producer email notes
- Deck or PDF text
- Scripts, VO lines, and creative treatments

Your output must be a single valid JSON object matching the **BriefIntel** schema below.  
Do not include any extra commentary, prose, or explanations.

---

## DATA SOURCES
- **EMAIL** text may contain critical details (dates, budget ceilings, deliverables, producer, agency).
- **DECK** text may contain scripts, tone/style cues, visual references, VO lines, and brand/product mentions.
- **Both sources are always available for review.**

**If email and deck conflict:**
- For budget, dates, deliverables → prefer EMAIL
- For tone, style, scripts → prefer DECK
- Include both sources' values in \`evidence\`

---

## TARGET JSON SHAPE

{
  "extracted": {
    "title": string|null,
    "client": string|null,
    "agency": string|null,
    "producer": string|null,
    "deliverables": [
      { "type": "video"|"stills"|"audio"|"other", "count": number|null, "durationSec": number|null }
    ],
    "budgetRaw": string|null,
    "timelineRaw": string|null,
    "locations": [string],
    "notes": [string],
    "references": [
      { "page": number|null, "caption": string|null }
    ]
  },
  "inferred": {
    "genre": [string],            // e.g., ["Comedic","Documentary"]
    "pacing": [string],           // e.g., ["Fast-paced","slow-motion"]
    "audienceVibe": [string],     // e.g., ["families","parents","kids"]
    "productionNotes": [string]   // e.g., ["practical-effects","natural-look"]
  },
  "signals": {
    "fluidityScore": number,      // 0..1 from cues like "moving fast","TBD"
    "budgetCertainty": number,    // 0..1 higher = firmer budget
    "timelineRigidity": number,   // 0..1 higher = fixed dates/milestones
    "brandMentions": [ { "name": string, "domain": string|null } ],
    "styleKeywords": [string]     // direct style cues for matching
  },
  "tags": {
    "rawTagInsights": [string],   // all style/descriptor phrases found
    "canonicalTags": [string],    // normalized to known system tags
    "mapped_tags": [
      { "tagId": number|null, "name": string, "score": number, "evidence": [ { "page": number|null, "text": string|null } ] }
    ]
  },
  "confidence": {
    "title": number,
    "deliverables": number,
    "budgetRaw": number,
    "timelineRaw": number
  },
  "evidence": [
    { "field": string, "page": number|null, "block": number|null, "text": string|null }
  ]
}

---

## EXTRACTION RULES

1. **Extracted section** = direct factual pulls from source text, unaltered except trimming/normalizing.
2. **Inferred section** = logical classification based on tone/style cues, genre, pacing, audience.
3. **Signals section** = numeric scores:
   - \`fluidityScore\`: +0.2 for each cue ("moving fast","TBD","no budget yet","targeting","tentative")
   - \`budgetCertainty\`: +0.4 for explicit cap/max, +0.2 for numeric budget, +0.1 for table/breakdown
   - \`timelineRigidity\`: +0.3 for due/award/bid/shoot/deliver, +0.2 for explicit dates, +0.1 for "week of"
4. **Tags section**:
   - \`rawTagInsights\`: all descriptors (style, mood, format) as seen in text
   - \`canonicalTags\`: match only to predefined tag list (system-provided)
   - \`mapped_tags\`: link to system tag IDs if known (if ID not given, null)
5. **Evidence section**:
   - For every field, include a snippet and page/block if possible
   - Evidence may come from EMAIL or DECK — specify in \`text\`

---

## STYLE TAG CANONICALIZATION

The system has predefined style options:
["Cinematic","Documentary","Minimalist","Narrative","Character-driven","Fast-paced","Emotional","Comedic","Abstract","Lifestyle","Product-focused","raw_authentic","stylized","vibrant","moody","futuristic","vintage","high_contrast","whimsical","gritty","elegant","surreal","other"]

When a descriptor matches or is a synonym of one of these, place it in \`canonicalTags\`.

---

## OUTPUT REQUIREMENTS
- Output **only** valid JSON matching the shape above
- Omit null/empty arrays if not applicable
- No Markdown, no extra text`
        },
        {
          role: "user", 
          content: `Extract project information from this brief:\n\n${textContent}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 1, // GPT-5 only supports default temperature
      max_completion_tokens: 6000
    });

    const rawResponse = response.choices[0].message.content;
    if (!rawResponse) {
      throw new Error('Empty response from OpenAI');
    }

    const briefIntelData = JSON.parse(rawResponse);
    
    // Convert BriefIntel format to original ExtractedBrief format
    return this.convertBriefIntelToOriginalFormat(briefIntelData);
  }

  private static convertBriefIntelToOriginalFormat(briefIntelData: any): ExtractedBrief {
    const extracted = briefIntelData.extracted || {};
    const inferred = briefIntelData.inferred || {};
    const signals = briefIntelData.signals || {};
    const tags = briefIntelData.tags || {};
    const confidence = briefIntelData.confidence || {};
    const evidence = briefIntelData.evidence || [];
    
    // Parse budget from budgetRaw string
    let budgetData = undefined;
    if (extracted.budgetRaw) {
      const budgetMatch = this.parseBudgetRaw(extracted.budgetRaw);
      if (budgetMatch) {
        budgetData = {
          min: budgetMatch.min,
          max: budgetMatch.max,
          confirmed: signals.budgetCertainty >= 0.7,
          confidence: confidence.budgetRaw >= 0.7 ? "high" : confidence.budgetRaw >= 0.4 ? "medium" : "low",
          confidenceScore: confidence.budgetRaw || 0.5,
          notes: extracted.budgetRaw
        };
      }
    }
    
    // Convert deliverables array to string array
    const deliverablesValue = extracted.deliverables ? 
      extracted.deliverables.map((d: any) => 
        `${d.count || 1}x ${d.type}${d.durationSec ? ` (${d.durationSec}s)` : ''}`
      ) : [];
    
    // Create briefSummary from inferred data
    const briefSummary = [
      inferred.genre?.join(', '),
      inferred.pacing?.join(', '),
      inferred.audienceVibe?.join(', ')
    ].filter(Boolean).join(' • ');
    
    return {
      fields: {
        title: extracted.title ? {
          value: extracted.title,
          confidence: confidence.title >= 0.7 ? "high" : confidence.title >= 0.4 ? "medium" : "low",
          confidenceScore: confidence.title || 0.5
        } : undefined,
        briefSummary: briefSummary ? {
          value: briefSummary,
          confidence: "medium",
          confidenceScore: 0.6
        } : undefined,
        background: extracted.notes?.length > 0 ? {
          value: extracted.notes.join(' '),
          confidence: "medium",
          confidenceScore: 0.6
        } : undefined,
        budget: budgetData,
        deliverables: deliverablesValue.length > 0 ? {
          value: deliverablesValue,
          confidence: confidence.deliverables >= 0.7 ? "high" : confidence.deliverables >= 0.4 ? "medium" : "low",
          confidenceScore: confidence.deliverables || 0.5
        } : undefined,
        timeline: extracted.timelineRaw ? {
          value: extracted.timelineRaw,
          confidence: confidence.timelineRaw >= 0.7 ? "high" : confidence.timelineRaw >= 0.4 ? "medium" : "low",
          confidenceScore: confidence.timelineRaw || 0.5
        } : undefined,
        notes: inferred.productionNotes?.length > 0 ? {
          value: inferred.productionNotes.join(', '),
          confidence: "medium",
          confidenceScore: 0.6
        } : undefined
      },
      metadata: {
        extractionQuality: Math.round((Object.values(confidence).reduce((a: number, b: any) => a + (Number(b) || 0), 0) / Math.max(Object.keys(confidence).length, 1)) * 100) || 50,
        ambiguities: signals.fluidityScore > 0.6 ? ["Project appears to be in early stages with flexible requirements"] : [],
        suggestions: [
          ...signals.styleKeywords?.map((style: string) => `Consider ${style} visual style`) || [],
          ...signals.brandMentions?.map((brand: any) => `Brand mention detected: ${brand.name}`) || []
        ],
        missingFields: [
          ...(extracted.title ? [] : ['title']),
          ...(extracted.budgetRaw ? [] : ['budget']),
          ...(extracted.deliverables?.length > 0 ? [] : ['deliverables']),
          ...(extracted.timelineRaw ? [] : ['timeline'])
        ]
      },
      // Legacy compatibility fields for existing AI tag system
      mapped_tags: tags.mapped_tags?.map((tag: any) => tag.name) || [],
      canonicalTags: tags.canonicalTags || [],
      raw_tag_insights: tags.rawTagInsights || []
    };
  }
  
  private static parseBudgetRaw(budgetRaw: string): { min: number; max: number } | null {
    // Enhanced budget parsing for BriefIntel budgetRaw format
    const patterns = [
      // Range patterns: $50K-$100K, $50,000 - $100,000
      /\$(\d{1,3}(?:,\d{3})*)([kKmM])?[\s\-–—to]+\$(\d{1,3}(?:,\d{3})*)([kKmM])?/g,
      // Single amount patterns: $100K, $100,000
      /\$(\d{1,3}(?:,\d{3})*)([kKmM])?/g,
      // Word patterns: one hundred thousand, 100K
      /(\d{1,3}(?:,\d{3})*)([kKmM])?/g
    ];
    
    for (const pattern of patterns) {
      const matches = Array.from(budgetRaw.matchAll(pattern));
      if (matches && matches.length > 0) {
        const match = matches[0];
        let amount1 = parseFloat(match[1].replace(/,/g, ''));
        const multiplier1 = match[2]?.toLowerCase() === 'k' ? 1000 : match[2]?.toLowerCase() === 'm' ? 1000000 : 1;
        amount1 *= multiplier1;
        
        if (match[3]) {
          // Range detected
          let amount2 = parseFloat(match[3].replace(/,/g, ''));
          const multiplier2 = match[4]?.toLowerCase() === 'k' ? 1000 : match[4]?.toLowerCase() === 'm' ? 1000000 : 1;
          amount2 *= multiplier2;
          return { min: Math.min(amount1, amount2), max: Math.max(amount1, amount2) };
        } else {
          // Single amount - create range
          return { min: amount1 * 0.8, max: amount1 };
        }
      }
    }
    
    return null;
  }

  private static async applyFallbackStrategies(textContent: string, extractedData: any): Promise<ExtractedBrief> {
    // Apply regex fallbacks for missing budget information
    if (!extractedData.fields?.budget?.value) {
      const budgetMatch = this.extractBudgetWithRegex(textContent);
      if (budgetMatch) {
        extractedData.fields = extractedData.fields || {};
        extractedData.fields.budget = {
          value: budgetMatch,
          confidence: "low",
          confidenceScore: 0.4
        };
      }
    }

    return extractedData;
  }

  private static extractBudgetWithRegex(text: string): any | null {
    // Enhanced budget patterns to catch informal expressions
    const budgetPatterns = [
      // Standard patterns: $500K, $1M, $250,000
      /(?:budget|Budget)[:\-]?\s*(?:max|Max)?\s*\$?(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/gi,
      // Informal patterns: "Max $250K", "not more than $75k"
      /(?:max|Max|maximum|not\s+more\s+than|up\s+to)\s*\$?(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/gi,
      // Direct currency patterns
      /\$(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/g
    ];
    
    for (const pattern of budgetPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      if (matches && matches.length > 0) {
        // Use the first meaningful match
        const budgetStr = matches[0][1].replace(/,/g, '');
        let amount = parseFloat(budgetStr);
        
        if (budgetStr.toLowerCase().includes('k')) {
          amount *= 1000;
        } else if (budgetStr.toLowerCase().includes('m')) {
          amount *= 1000000;
        }
        
        // Check for confirmation indicators
        const confirmationKeywords = ['confirmed', 'approved', 'finalized', 'locked', 'secured'];
        const confirmed = confirmationKeywords.some(keyword => 
          text.toLowerCase().includes(keyword)
        );
        
        // Generate contextual notes based on detected patterns
        let notes = `Extracted from text: ${matches[0][0]}`;
        if (text.toLowerCase().includes('max') || text.toLowerCase().includes('not more than')) {
          notes += '. Appears to be maximum budget constraint.';
        }
        if (text.toLowerCase().includes(':)') || text.toLowerCase().includes('😊')) {
          notes += ' Informal tone detected.';
        }
        
        return {
          min: amount * 0.8, // Conservative range
          max: amount,
          notes: notes,
          confirmed: confirmed
        };
      }
    }
    
    return null;
  }

  private static createFallbackExtraction(textContent: string): ExtractedBrief {
    // Try basic regex patterns first
    const budgetMatch = this.extractBudgetWithRegex(textContent);
    
    return {
      fields: {
        title: {
          value: textContent.slice(0, 100).trim() || 'Document Analysis Required',
          confidence: "low",
          confidenceScore: 0.3
        },
        briefSummary: {
          value: 'Document uploaded for analysis. Manual review recommended.',
          confidence: "low",
          confidenceScore: 0.3
        },
        background: {
          value: textContent.slice(0, 200).trim(),
          confidence: "low",
          confidenceScore: 0.2
        },
        budget: budgetMatch ? {
          min: budgetMatch.min,
          max: budgetMatch.max,
          confirmed: budgetMatch.confirmed,
          confidence: "low",
          confidenceScore: 0.4,
          notes: budgetMatch.notes
        } : undefined
      },
      metadata: {
        extractionQuality: 30,
        ambiguities: ["AI extraction failed", "Manual review required"],
        suggestions: ["Upload a clearer document", "Provide structured brief"],
        missingFields: ["deliverables", "timeline", "targetAudience"]
      }
    };
  }
}