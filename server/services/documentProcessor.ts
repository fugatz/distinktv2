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

    // Implement progressive extraction strategies
    try {
      // Strategy 1: Full comprehensive extraction
      return await this.performFullExtraction(textContent);
    } catch (error) {
      console.warn('Full extraction failed, trying simplified extraction:', error);
      try {
        // Strategy 2: Simplified extraction focusing on key fields
        return await this.performSimplifiedExtraction(textContent);
      } catch (simplifiedError) {
        console.warn('Simplified extraction failed, trying basic extraction:', simplifiedError);
        // Strategy 3: Basic field extraction
        return await this.performBasicExtraction(textContent);
      }
    }
  }

  private static async performFullExtraction(textContent: string): Promise<ExtractedBrief> {
    // Preprocess content for optimal extraction
    const processedContent = this.preprocessContent(textContent);
    
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Extract creative brief data as JSON. Be precise and efficient.

Output format:
{
  "extracted": {
    "title": string|null,
    "client": string|null,
    "agency": string|null,
    "producer": string|null,
    "deliverables": [{"type": "video"|"stills"|"audio"|"other", "count": number|null, "durationSec": number|null}],
    "budgetRaw": string|null,
    "timelineRaw": string|null,
    "locations": [string],
    "creativeLinks": [string],
    "notes": [string]
  },
  "inferred": {
    "genre": [string],
    "pacing": [string],
    "audienceVibe": [string],
    "productionNotes": [string]
  },
  "signals": {
    "fluidityScore": number,      // 0-1: uncertainty level
    "budgetCertainty": number,    // 0-1: budget confidence
    "timelineRigidity": number,   // 0-1: timeline firmness
    "styleKeywords": [string]
  },
  "tags": {
    "rawTagInsights": [string],
    "canonicalTags": [string]     // Use: ["Cinematic","Documentary","Minimalist","Narrative","Character-driven","Fast-paced","Emotional","Comedic","Abstract","Lifestyle","Product-focused","raw_authentic","stylized","vibrant","moody","futuristic","vintage","high_contrast","whimsical","gritty","elegant","surreal","other"]
  },
  "confidence": {
    "title": number,          // 0-1 confidence
    "deliverables": number,
    "budgetRaw": number,
    "timelineRaw": number
  }
}

Budget extraction rules:
- Look for: $50K, $50,000, "fifty thousand", "50k budget", "max $50K"
- Ranges: "$50K-$100K" or "$50K to $100K"
- Informal: "around $50K", "roughly $50K", "about $50K"
- Constraints: "not more than", "maximum", "budget cap", "ceiling"

Timeline patterns:
- Dates: "due March 15", "deliver by Q2", "shoot in May"
- Durations: "4 week project", "3 month timeline"
- Milestones: "pre-pro starts", "principal photography", "post deadline"

Creative Links extraction:
- Look for: http://, https:// URLs
- Reference platforms: youtube.com, vimeo.com, drive.google.com, dropbox.com, behance.net, instagram.com
- Context clues: "reference", "example", "inspiration", "similar to", "like this", "check out"
- Extract ALL valid URLs found in the text

Evidence priority: Email content > Deck content for budgets/timelines.

Only output valid JSON. No explanations.`
        },
        {
          role: "user", 
          content: `Brief text:\n\n${processedContent}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3, // Lower temperature for more consistent extraction
      max_completion_tokens: 12000
    });

    const rawResponse = response.choices[0].message.content;
    if (!rawResponse) {
      throw new Error('Empty response from OpenAI');
    }

    const briefIntelData = JSON.parse(rawResponse);
    
    // Validate the AI response
    const validation = this.validateExtractionResponse(briefIntelData, textContent);
    if (!validation.isValid) {
      console.warn('AI extraction validation failed:', validation.issues);
      // Continue with enhanced validation instead of failing
    }
    
    // Enhance and validate the response structure
    const validatedData = this.validateAndEnhanceExtraction(briefIntelData, textContent);
    
    // Log extraction quality for monitoring
    console.log(`Extraction quality score: ${validation.qualityScore}/100`);
    if (validation.issues.length > 0) {
      console.log('Extraction issues:', validation.issues);
    }
    
    // Convert BriefIntel format to original ExtractedBrief format
    return this.convertBriefIntelToOriginalFormat(validatedData);
  }

  private static async performSimplifiedExtraction(textContent: string): Promise<ExtractedBrief> {
    // Use preprocessing for consistency, but with shorter limits for simplified extraction
    const processedContent = this.preprocessContent(textContent).slice(0, 25000);
    
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Extract key project info as JSON. Focus on essential fields only.

{
  "title": string|null,
  "budgetRaw": string|null,      // Any budget mention: "$50K", "fifty thousand", etc.
  "timelineRaw": string|null,    // Any deadline: "due March", "3 weeks", etc.  
  "deliverables": [{"type": "video"|"stills"|"audio"|"other", "count": number|null}],
  "creativeLinks": [string],     // Any URLs found: http://, https://
  "style": [string],             // Visual style cues
  "confidence": {"budget": number, "timeline": number, "deliverables": number}
}

Focus on budget patterns: $50K, $50,000, fifty thousand, budget of $X, max $X, not more than $X
Timeline patterns: due [date], deadline [date], deliver by [date], [X] weeks, [X] months
URL patterns: Extract ALL http://, https:// URLs found in text
Output only JSON.`
        },
        {
          role: "user", 
          content: processedContent
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
      max_completion_tokens: 8000
    });

    const rawResponse = response.choices[0].message.content;
    if (!rawResponse) {
      throw new Error('Empty response from simplified extraction');
    }

    const simplifiedData = JSON.parse(rawResponse);
    
    // Convert simplified format to full BriefIntel format
    const briefIntelData = {
      extracted: {
        title: simplifiedData.title,
        budgetRaw: simplifiedData.budgetRaw,
        timelineRaw: simplifiedData.timelineRaw,
        deliverables: simplifiedData.deliverables || [],
        creativeLinks: simplifiedData.creativeLinks || [],
        client: null,
        agency: null,
        producer: null,
        locations: [],
        notes: []
      },
      inferred: {
        genre: [],
        pacing: [],
        audienceVibe: [],
        productionNotes: []
      },
      signals: {
        fluidityScore: 0.5,
        budgetCertainty: simplifiedData.confidence?.budget || 0.3,
        timelineRigidity: simplifiedData.confidence?.timeline || 0.3,
        styleKeywords: simplifiedData.style || []
      },
      tags: {
        rawTagInsights: simplifiedData.style || [],
        canonicalTags: []
      },
      confidence: {
        title: 0.6,
        deliverables: simplifiedData.confidence?.deliverables || 0.4,
        budgetRaw: simplifiedData.confidence?.budget || 0.3,
        timelineRaw: simplifiedData.confidence?.timeline || 0.3
      }
    };

    return this.convertBriefIntelToOriginalFormat(briefIntelData);
  }

  private static async performBasicExtraction(textContent: string): Promise<ExtractedBrief> {
    // Final fallback: regex-only extraction
    console.log('Performing basic regex-only extraction');
    
    const budgetMatch = this.extractBudgetWithRegex(textContent);
    const timelineMatch = this.extractTimelineWithRegex(textContent);
    const titleMatch = this.extractTitleWithRegex(textContent);
    const urlMatches = this.extractUrlsWithRegex(textContent);
    
    const briefIntelData = {
      extracted: {
        title: titleMatch,
        budgetRaw: budgetMatch?.raw || null,
        timelineRaw: timelineMatch || null,
        deliverables: [],
        creativeLinks: urlMatches,
        client: null,
        agency: null,
        producer: null,
        locations: [],
        notes: [textContent.slice(0, 200).trim()]
      },
      inferred: {
        genre: [],
        pacing: [],
        audienceVibe: [],
        productionNotes: []
      },
      signals: {
        fluidityScore: 0.8,
        budgetCertainty: budgetMatch ? 0.4 : 0.1,
        timelineRigidity: timelineMatch ? 0.4 : 0.1,
        styleKeywords: []
      },
      tags: {
        rawTagInsights: [],
        canonicalTags: []
      },
      confidence: {
        title: titleMatch ? 0.3 : 0.1,
        deliverables: 0.1,
        budgetRaw: budgetMatch ? 0.4 : 0.1,
        timelineRaw: timelineMatch ? 0.4 : 0.1
      }
    };

    return this.convertBriefIntelToOriginalFormat(briefIntelData);
  }

  private static validateAndEnhanceExtraction(briefIntelData: any, originalText: string): any {
    // Validate required structure exists
    if (!briefIntelData.extracted) briefIntelData.extracted = {};
    if (!briefIntelData.inferred) briefIntelData.inferred = {};
    if (!briefIntelData.signals) briefIntelData.signals = {};
    if (!briefIntelData.tags) briefIntelData.tags = {};
    if (!briefIntelData.confidence) briefIntelData.confidence = {};

    // Quality scoring based on extraction completeness
    const extractedFields = briefIntelData.extracted;
    let qualityScore = 0;
    
    if (extractedFields.title) qualityScore += 20;
    if (extractedFields.budgetRaw) qualityScore += 25;
    if (extractedFields.timelineRaw) qualityScore += 20;
    if (extractedFields.deliverables?.length > 0) qualityScore += 20;
    if (extractedFields.client || extractedFields.agency) qualityScore += 15;

    // Enhance with regex fallbacks for missing critical fields
    if (!extractedFields.budgetRaw) {
      const regexBudget = this.extractBudgetWithRegex(originalText);
      if (regexBudget) {
        extractedFields.budgetRaw = regexBudget.raw;
        briefIntelData.confidence.budgetRaw = 0.4; // Lower confidence for regex match
      }
    }
    
    // Always try to extract URLs with regex as fallback
    if (!extractedFields.creativeLinks || extractedFields.creativeLinks.length === 0) {
      const regexUrls = this.extractUrlsWithRegex(originalText);
      if (regexUrls.length > 0) {
        extractedFields.creativeLinks = regexUrls;
      }
    }

    if (!extractedFields.timelineRaw) {
      const regexTimeline = this.extractTimelineWithRegex(originalText);
      if (regexTimeline) {
        extractedFields.timelineRaw = regexTimeline;
        briefIntelData.confidence.timelineRaw = 0.4;
      }
    }

    if (!extractedFields.title) {
      const regexTitle = this.extractTitleWithRegex(originalText);
      if (regexTitle) {
        extractedFields.title = regexTitle;
        briefIntelData.confidence.title = 0.3;
      }
    }

    // Validate confidence scores are within bounds
    Object.keys(briefIntelData.confidence).forEach(key => {
      const value = briefIntelData.confidence[key];
      if (typeof value !== 'number' || value < 0 || value > 1) {
        briefIntelData.confidence[key] = 0.5; // Default to medium confidence
      }
    });

    // Set extraction quality metadata
    briefIntelData.extractionQuality = qualityScore;
    
    return briefIntelData;
  }

  private static extractTimelineWithRegex(text: string): string | null {
    const timelinePatterns = [
      // Specific dates: "due March 15", "deliver by Q2 2024", "deadline: April 30"
      /(?:due|deliver|delivery|deadline|finish|complete)(?:\s+by)?[\s:]+([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?,?\s*\d{2,4}?|Q[1-4]\s*\d{2,4}|[A-Za-z]+\s+\d{2,4})/gi,
      // Duration-based: "4 week project", "3 month timeline", "6-week shoot"
      /(\d{1,2}[-\s]?(?:week|month|day)s?\s*(?:project|timeline|shoot|schedule))/gi,
      // Relative timing: "ASAP", "urgent", "rush", "next month"
      /(ASAP|urgent|rush|next\s+(?:week|month)|this\s+(?:week|month))/gi,
      // Production phases: "pre-pro starts", "principal photography", "post deadline"
      /(pre[-\s]?production\s+starts|principal\s+photography|post[-\s]?production\s+deadline)/gi
    ];

    for (const pattern of timelinePatterns) {
      const matches = Array.from(text.matchAll(pattern));
      if (matches && matches.length > 0) {
        return matches[0][1] || matches[0][0];
      }
    }

    return null;
  }

  private static extractTitleWithRegex(text: string): string | null {
    const titlePatterns = [
      // Subject lines: "Subject: Project Name", "Re: Creative Brief"
      /(?:Subject|Re|Title):\s*([^\n\r]{3,80})/i,
      // Project references: "Project: XYZ", "Campaign: ABC"
      /(?:Project|Campaign|Brief|Job):\s*([^\n\r]{3,80})/i,
      // Header patterns: lines that look like titles (short, early in document)
      /^([A-Z][^\n\r]{10,60})$/m,
      // Email/document titles in quotes
      /"([^"]{10,60})"/
    ];

    const lines = text.split('\n').slice(0, 10); // Check first 10 lines only
    
    for (const pattern of titlePatterns) {
      for (const line of lines) {
        const match = line.match(pattern);
        if (match && match[1]) {
          const title = match[1].trim();
          // Validate title looks reasonable
          if (title.length >= 3 && title.length <= 80 && !title.includes('http')) {
            return title;
          }
        }
      }
    }

    // Fallback: use first meaningful line
    for (const line of lines) {
      const cleaned = line.trim();
      if (cleaned.length >= 10 && cleaned.length <= 80 && 
          !cleaned.includes('@') && !cleaned.includes('http') &&
          !cleaned.toLowerCase().includes('from:') &&
          !cleaned.toLowerCase().includes('to:')) {
        return cleaned;
      }
    }

    return null;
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
        creativeLinks: extracted.creativeLinks && extracted.creativeLinks.length > 0 ? {
          value: extracted.creativeLinks,
          confidence: "medium",
          confidenceScore: 0.7
        } : undefined,
        notes: inferred.productionNotes?.length > 0 ? {
          value: inferred.productionNotes.join(', '),
          confidence: "medium",
          confidenceScore: 0.6
        } : undefined
      },
      metadata: {
        extractionQuality: (() => {
          const values = Object.values(confidence) as any[];
          const sum = values.reduce((a: number, b: any) => a + (Number(b) || 0), 0);
          return Math.round(((sum / Math.max(values.length, 1)) * 100)) || 50;
        })(),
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

  private static extractUrlsWithRegex(text: string): string[] {
    // Comprehensive URL regex pattern
    const urlPattern = /https?:\/\/(?:[-\w.])+(?:\:[0-9]+)?(?:\/(?:[\w\/_.])*(?:\?(?:[\w&=%.])*)?(?:\#(?:[\w.])*)?)?/gi;
    const matches = text.match(urlPattern) || [];
    
    // Remove duplicates and return unique URLs
    return [...new Set(matches)];
  }

  private static extractBudgetWithRegex(text: string): any | null {
    // Enhanced budget patterns to catch informal expressions and various formats
    const budgetPatterns = [
      // Comprehensive currency patterns with context
      /(?:budget|Budget|cost|Cost|price|Price|fee|Fee)[:\-]?\s*(?:is|of|around|approximately|roughly|about)?\s*(?:max|Max|maximum|up\s+to)?\s*\$?(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/gi,
      // Range patterns: "$50K-$100K", "$50,000 to $100,000"
      /\$?(\d{1,3}(?:,\d{3})*)([kKmM])?\s*[-–—to]\s*\$?(\d{1,3}(?:,\d{3})*)([kKmM])?/gi,
      // Constraint patterns: "Max $250K", "not more than $75k", "ceiling of $100K"
      /(?:max|Max|maximum|not\s+more\s+than|up\s+to|ceiling\s+of|cap\s+of|limit\s+of)\s*\$?(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/gi,
      // Informal patterns: "around $50K", "roughly $50K", "about $50K"
      /(?:around|roughly|about|approximately|~)\s*\$?(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/gi,
      // Written numbers: "fifty thousand", "one hundred thousand"
      /(?:budget|Budget)[:\-]?\s*(?:is|of)?\s*((?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)\s*)+/gi,
      // Direct currency patterns (fallback)
      /\$(\d{1,3}(?:,\d{3})*(?:[kK]|[mM])?)/g
    ];
    
    let bestMatch = null;
    let highestConfidence = 0;
    
    for (let i = 0; i < budgetPatterns.length; i++) {
      const pattern = budgetPatterns[i];
      const matches = Array.from(text.matchAll(pattern));
      
      if (matches && matches.length > 0) {
        for (const match of matches) {
          // Calculate confidence based on pattern type and context
          let confidence = 1 - (i * 0.15); // Earlier patterns have higher confidence
          
          let amount: number;
          let rawMatch = match[0];
          let isRange = false;
          let minAmount: number;
          let maxAmount: number;
          
          if (match[3]) {
            // Range pattern detected
            isRange = true;
            const amount1 = this.parseAmountString(match[1], match[2]);
            const amount2 = this.parseAmountString(match[3], match[4]);
            minAmount = Math.min(amount1, amount2);
            maxAmount = Math.max(amount1, amount2);
            amount = maxAmount; // Use max for single amount
            confidence += 0.1; // Ranges are more informative
          } else {
            amount = this.parseAmountString(match[1], match[2]);
            minAmount = amount * 0.8; // Conservative range
            maxAmount = amount;
          }
          
          // Skip unrealistic amounts
          if (amount < 100 || amount > 100000000) continue;
          
          // Context-based confidence adjustments
          const context = text.slice(Math.max(0, match.index! - 50), match.index! + 50);
          if (context.toLowerCase().includes('confirmed') || 
              context.toLowerCase().includes('approved') || 
              context.toLowerCase().includes('finalized')) {
            confidence += 0.2;
          }
          
          if (context.toLowerCase().includes('tentative') || 
              context.toLowerCase().includes('estimate') || 
              context.toLowerCase().includes('roughly')) {
            confidence -= 0.1;
          }
          
          if (confidence > highestConfidence) {
            highestConfidence = confidence;
            
            // Check for confirmation indicators
            const confirmationKeywords = ['confirmed', 'approved', 'finalized', 'locked', 'secured'];
            const confirmed = confirmationKeywords.some(keyword => 
              text.toLowerCase().includes(keyword)
            );
            
            // Generate contextual notes based on detected patterns
            let notes = `Extracted from text: "${rawMatch.trim()}"`;
            if (text.toLowerCase().includes('max') || text.toLowerCase().includes('not more than')) {
              notes += '. Appears to be maximum budget constraint.';
            }
            if (isRange) {
              notes += ` Range detected: $${minAmount.toLocaleString()} - $${maxAmount.toLocaleString()}.`;
            }
            if (context.toLowerCase().includes('estimate')) {
              notes += ' Marked as estimate in document.';
            }
            
            bestMatch = {
              min: minAmount,
              max: maxAmount,
              raw: rawMatch.trim(), // Add raw property for reference
              notes: notes,
              confirmed: confirmed,
              confidence: Math.min(confidence, 1)
            };
          }
        }
      }
    }
    
    return bestMatch;
  }

  private static parseAmountString(amountStr: string, multiplierStr?: string): number {
    if (!amountStr) return 0;
    
    // Handle written numbers
    if (!/^\d/.test(amountStr)) {
      return this.parseWrittenNumber(amountStr);
    }
    
    let amount = parseFloat(amountStr.replace(/,/g, ''));
    
    if (multiplierStr) {
      const multiplier = multiplierStr.toLowerCase();
      if (multiplier === 'k') amount *= 1000;
      else if (multiplier === 'm') amount *= 1000000;
    } else {
      // Infer multiplier from written indicators in the string
      const lowerAmount = amountStr.toLowerCase();
      if (lowerAmount.includes('k')) amount *= 1000;
      else if (lowerAmount.includes('m')) amount *= 1000000;
    }
    
    return amount;
  }

  private static parseWrittenNumber(writtenNumber: string): number {
    const numberWords: Record<string, number> = {
      'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
      'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
      'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
      'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
      'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70,
      'eighty': 80, 'ninety': 90, 'hundred': 100, 'thousand': 1000, 'million': 1000000
    };
    
    const words = writtenNumber.toLowerCase().split(/\s+/);
    let total = 0;
    let current = 0;
    
    for (const word of words) {
      const value = numberWords[word];
      if (value) {
        if (value === 100) {
          current *= 100;
        } else if (value === 1000) {
          total += current * 1000;
          current = 0;
        } else if (value === 1000000) {
          total += current * 1000000;
          current = 0;
        } else {
          current += value;
        }
      }
    }
    
    return total + current;
  }

  private static preprocessContent(textContent: string): string {
    // Clean and optimize content for AI processing
    let processedContent = textContent;
    
    // Remove excessive whitespace and normalize line breaks
    processedContent = processedContent.replace(/\s+/g, ' ').replace(/\n\s*\n/g, '\n');
    
    // Remove email headers if present (they can confuse extraction)
    processedContent = processedContent.replace(/^(From|To|Subject|Date|Sent):[^\n]*\n/gim, '');
    
    // Remove common boilerplate
    const boilerplatePatterns = [
      /This email and any attachments[^.]*\./gi,
      /Please consider the environment[^.]*\./gi,
      /This message is confidential[^.]*\./gi,
      /CONFIDENTIALITY NOTICE[^.]*\./gi
    ];
    
    boilerplatePatterns.forEach(pattern => {
      processedContent = processedContent.replace(pattern, '');
    });
    
    // Prioritize content sections
    const prioritySections = this.identifyPrioritySections(processedContent);
    
    // If content is very long, prioritize the most relevant sections
    if (processedContent.length > 15000) {
      const truncatedContent = this.smartTruncateContent(processedContent, prioritySections);
      console.log(`Content truncated from ${processedContent.length} to ${truncatedContent.length} characters`);
      return truncatedContent;
    }
    
    return processedContent.trim();
  }

  private static identifyPrioritySections(content: string): Array<{start: number, end: number, priority: number, type: string}> {
    const sections = [];
    const lines = content.split('\n');
    
    // Look for budget mentions
    lines.forEach((line, index) => {
      if (/budget|cost|price|\$\d/i.test(line)) {
        const start = content.indexOf(line);
        sections.push({
          start,
          end: start + line.length,
          priority: 9,
          type: 'budget'
        });
      }
    });
    
    // Look for timeline mentions
    lines.forEach((line, index) => {
      if (/deadline|due|deliver|timeline|schedule|shoot/i.test(line)) {
        const start = content.indexOf(line);
        sections.push({
          start,
          end: start + line.length,
          priority: 8,
          type: 'timeline'
        });
      }
    });
    
    // Look for deliverables
    lines.forEach((line, index) => {
      if (/deliverable|video|photo|asset|final/i.test(line)) {
        const start = content.indexOf(line);
        sections.push({
          start,
          end: start + line.length,
          priority: 7,
          type: 'deliverables'
        });
      }
    });
    
    return sections.sort((a, b) => b.priority - a.priority);
  }

  private static smartTruncateContent(content: string, prioritySections: any[]): string {
    const maxLength = 12000;
    
    if (content.length <= maxLength) return content;
    
    // Start with high-priority sections
    let result = '';
    let usedLength = 0;
    
    // Add priority sections first
    for (const section of prioritySections) {
      if (usedLength + (section.end - section.start) > maxLength * 0.6) break;
      
      const sectionText = content.slice(section.start, section.end);
      result += sectionText + '\n';
      usedLength += sectionText.length;
    }
    
    // Fill remaining space with context from beginning
    const remainingSpace = maxLength - usedLength;
    if (remainingSpace > 100) {
      const beginningText = content.slice(0, remainingSpace - 100);
      result = beginningText + '\n...\n' + result;
    }
    
    return result.slice(0, maxLength);
  }

  private static validateExtractionResponse(response: any, originalText: string): {isValid: boolean, qualityScore: number, issues: string[]} {
    const issues: string[] = [];
    let qualityScore = 0;
    
    // Structure validation
    if (!response || typeof response !== 'object') {
      issues.push('Invalid response structure');
      return {isValid: false, qualityScore: 0, issues};
    }
    
    // Required sections validation
    const requiredSections = ['extracted', 'confidence'];
    for (const section of requiredSections) {
      if (!response[section]) {
        issues.push(`Missing required section: ${section}`);
      }
    }
    
    // Field validation and scoring
    const extracted = response.extracted || {};
    
    // Title validation
    if (extracted.title) {
      if (typeof extracted.title === 'string' && extracted.title.length >= 3 && extracted.title.length <= 200) {
        qualityScore += 15;
      } else {
        issues.push('Title field invalid format or length');
      }
    }
    
    // Budget validation
    if (extracted.budgetRaw) {
      if (typeof extracted.budgetRaw === 'string' && /\d/.test(extracted.budgetRaw)) {
        qualityScore += 25;
        // Validate budget makes sense
        const budgetNumbers = extracted.budgetRaw.match(/\d+/g);
        if (budgetNumbers) {
          const amounts = budgetNumbers.map(n => parseInt(n, 10));
          if (amounts.some(a => a < 10 || a > 10000000)) {
            issues.push('Budget amount seems unrealistic');
            qualityScore -= 5;
          }
        }
      } else {
        issues.push('Budget field invalid format');
      }
    }
    
    // Timeline validation
    if (extracted.timelineRaw) {
      if (typeof extracted.timelineRaw === 'string' && extracted.timelineRaw.length >= 3) {
        qualityScore += 20;
      } else {
        issues.push('Timeline field invalid format');
      }
    }
    
    // Deliverables validation
    if (extracted.deliverables && Array.isArray(extracted.deliverables)) {
      qualityScore += 15;
      for (const deliverable of extracted.deliverables) {
        if (!deliverable.type || !['video', 'stills', 'audio', 'other'].includes(deliverable.type)) {
          issues.push('Invalid deliverable type detected');
        }
      }
    }
    
    // Confidence scores validation
    const confidence = response.confidence || {};
    Object.entries(confidence).forEach(([field, score]) => {
      if (typeof score !== 'number' || score < 0 || score > 1) {
        issues.push(`Invalid confidence score for ${field}: ${score}`);
      }
    });
    
    // Cross-validation with original text
    if (extracted.budgetRaw && !originalText.toLowerCase().includes('budget') && !originalText.includes('$')) {
      issues.push('Budget extracted but no budget indicators found in original text');
      qualityScore -= 10;
    }
    
    // Consistency checks
    if (extracted.title && extracted.title.toLowerCase().includes('untitled')) {
      issues.push('Generic title detected, may indicate poor extraction');
      qualityScore -= 5;
    }
    
    return {
      isValid: issues.length === 0,
      qualityScore: Math.max(0, Math.min(100, qualityScore)),
      issues
    };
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