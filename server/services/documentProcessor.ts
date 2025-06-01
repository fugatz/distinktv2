import { promises as fs } from 'fs';
import path from 'path';
import mammoth from 'mammoth';
const pdfParse = require('pdf-parse');
import OpenAI from 'openai';
import type { ExtractedBrief, ProcessingStatus } from '@shared/schema';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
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
      throw new Error(`Failed to process document: ${error.message}`);
    }
  }

  private static async extractFromPDF(filePath: string): Promise<{ text: string; images: string[] }> {
    try {
      console.log('Extracting PDF text from:', filePath);
      const dataBuffer = await fs.readFile(filePath);
      console.log(`PDF file size: ${Math.round(dataBuffer.length / 1024)} KB`);
      
      const data = await pdfParse(dataBuffer);
      console.log(`Extracted ${data.text.length} characters from PDF`);
      
      if (data.text.length === 0) {
        console.warn('No text extracted - PDF may be image-based');
        return { 
          text: `[Image-based PDF document. File: ${path.basename(filePath)}. Manual text extraction may be required for complete analysis.]`, 
          images: [] 
        };
      }
      
      return { text: data.text.trim(), images: [] };
    } catch (error) {
      console.error('PDF extraction error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to extract text from PDF: ${errorMessage}`);
    }
  }

  private static async extractFromWord(filePath: string): Promise<string> {
    const dataBuffer = await fs.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    return result.value;
  }

  private static async extractFromText(filePath: string): Promise<string> {
    return await fs.readFile(filePath, 'utf-8');
  }

  private static async extractStructuredData(textContent: string): Promise<ExtractedBrief> {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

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
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `You are a creative strategist and project analyst.

Extract structured project data from creative briefs with confidence scoring per field.

Return valid JSON with this exact structure:
{
  "documentMode": "text-heavy" | "image-heavy" | "mixed",
  "fields": {
    "title": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
    "briefSummary": { "value": "2-3 sentence summary", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
    "background": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
    "budget": { 
      "value": { "min": number, "max": number, "notes": "string", "confirmed": boolean }, 
      "confidence": "high|medium|low", 
      "confidenceScore": 0.0-1.0 
    },
    "deliverables": { "value": ["string"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
    "timeline": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 }
  },
  "metadata": {
    "extractionQuality": 0-100,
    "ambiguities": ["string"],
    "suggestions": ["string"],
    "missingFields": ["string"]
  }
}

Focus on accuracy and provide confidence scores based on text clarity.`
        },
        {
          role: "user", 
          content: `Extract project information from this brief:\n\n${textContent}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 4000
    });

    const rawResponse = response.choices[0].message.content;
    if (!rawResponse) {
      throw new Error('Empty response from OpenAI');
    }

    return JSON.parse(rawResponse);

## 🔧 Instructions for Each Section

### 📝 briefSummary
Generate a polished, natural 2–3 sentence summary including:
- The main creative idea
- Tone and stylistic guidance
- Any product or brand hook

### 💸 Budget Extraction - CRITICAL FORMAT
NEVER use nested "value" structure. Use this EXACT flat structure:
{
  "budget": {
    "min": 500000,
    "max": 800000,
    "confirmed": false,
    "confidence": "high",
    "confidenceScore": 0.9,
    "notes": "Base budget of $500K confirmed, but team is pursuing additional $300K for premium talent and international locations. Final budget pending internal approval."
  }
}

IMPORTANT: The budget object must contain these exact keys at the root level:
- min (number)
- max (number) 
- confirmed (boolean)
- confidence (string)
- confidenceScore (number)
- notes (string)

Do NOT use { "value": { "min": ..., "max": ... } } format.

### 🏷️ Tag Analysis (Enhanced Tag Strategy)
- Match creative language to known tags: ["cinematic", "natural styling", "parody", "beauty", "food styling", "fashion", "product", "social media", "viral", "emotional", "humorous", "dramatic", "minimalist", "bold", "elegant", "retro", "modern", "vintage", "urban", "outdoor", "studio", "handheld", "steadicam", "drone", "macro", "time-lapse", "slow motion", "commercial", "lifestyle", "automotive", "documentary", "narrative", "animation", "motion graphics", "sports", "music video", "corporate", "testimonial"]
- Map exact matches to mapped_tags[]
- Capture interesting but unmatched phrases in raw_tag_insights[]

### 📂 Document Mode Classification
Set documentMode to one of:
- "text-heavy"
- "image-heavy" 
- "mixed"

### 🧠 Strategic Fields
Extract and populate:
- keyInsights
- creativeDirection
- campaignProposition
- toneAndManner

Each should be 1–3 sentences and include a confidence level.

## 📦 JSON Output Format (must be valid)
{
  "documentMode": "text-heavy",
  "fields": {
    "title": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "description": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "briefSummary": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "background": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "businessChallenge": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "campaignObjectives": { "value": [], "confidence": "", "confidenceScore": 0.0 },
    "targetAudience": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "deliverables": { "value": [], "confidence": "", "confidenceScore": 0.0 },
    "budget": {
      "min": 500000,
      "max": 800000,
      "confirmed": false,
      "confidence": "high",
      "confidenceScore": 0.9,
      "notes": "Base budget of $500K confirmed, pursuing additional $300K for premium talent"
    },
    "timeline": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "location": { "value": "", "confidence": "", "confidenceScore": 0.0 },
    "projectType": { "value": "", "confidence": "", "confidenceScore": 0.0 }
  },
  "mapped_tags": [],
  "raw_tag_insights": [],
  "metadata": {
    "extractionQuality": 0.0,
    "ambiguities": [],
    "suggestions": [],
    "missingFields": [],
    "valueOptimizations": []
  },
  "benchmarking": {
    "similarProjectsCount": 0,
    "averageBudget": { "min": 0, "max": 0 },
    "averageTimeline": "",
    "industryStandards": "",
    "recommendedAdjustments": []
  },
  "strategy": {
    "keyInsights": { "value": "", "confidence": "" },
    "creativeDirection": { "value": "", "confidence": "" },
    "campaignProposition": { "value": "", "confidence": "" },
    "toneAndManner": { "value": "", "confidence": "" }
  }
}

Your response must be valid JSON only. Do not include explanations, markdown, or chat messages. Respond only with the final structured object.`
          },
          {
            role: "user",
            content: `Extract structured project data from this creative brief. Follow the exact JSON format specified in the system prompt.

CRITICAL REQUIREMENTS:
1. Include "documentMode" as a top-level field
2. Use the enhanced budget structure with min, max, confirmed, confidence, confidenceScore, and notes
3. Include strategic fields in the "strategy" section
4. Generate a polished briefSummary in the fields section

${textContent}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1
      });

      const extractedData = JSON.parse(response.choices[0].message.content || '{}');

      // Transform budget to enhanced format if OpenAI returned old format
      console.log("🔍 CHECKING BUDGET FORMAT - Raw budget:", JSON.stringify(extractedData.fields?.budget, null, 2));

      if (extractedData.fields?.budget) {
        const budget = extractedData.fields.budget;

        // Check if it's the old nested format
        if (budget.value && typeof budget.value === 'object' && 
            (budget.value.min !== undefined || budget.value.max !== undefined)) {

          console.log("🔄 TRANSFORMING BUDGET - Old format detected");
          const min = budget.value.min || 0;
          const max = budget.value.max || min;

          extractedData.fields.budget = {
            min: min,
            max: max,
            confirmed: this.determineBudgetConfirmation(textContent),
            confidence: budget.confidence || "medium",
            confidenceScore: budget.confidenceScore || 0.5,
            notes: this.generateBudgetNotes(textContent, min, max)
          };
          console.log("✅ BUDGET TRANSFORMED - New format:", JSON.stringify(extractedData.fields.budget, null, 2));

        } else if (budget.min !== undefined && budget.confirmed !== undefined) {
          console.log("ℹ️ BUDGET ALREADY IN ENHANCED FORMAT");
        } else {
          console.log("⚠️ BUDGET FORMAT UNKNOWN - applying fallback transformation");
          // Fallback for other unexpected formats
          extractedData.fields.budget = {
            min: 0,
            max: 0,
            confirmed: false,
            confidence: "low",
            confidenceScore: 0.3,
            notes: "Budget information not clearly specified in the brief"
          };
        }
      } else {
        console.log("⚠️ NO BUDGET FIELD FOUND");
      }

      // Ensure document mode is set
      if (!extractedData.documentMode) {
        extractedData.documentMode = this.classifyDocumentMode(textContent);
      }

      // Add debug logging for raw response
      console.log("RAW GPT RESPONSE:", JSON.stringify(extractedData, null, 2));

      // Enhanced tag analysis - always apply since OpenAI isn't consistently returning tags
      console.log("STARTING TAG ANALYSIS - Text length:", textContent.length);
      try {
        console.log("Text content for tag analysis (first 500 chars):", textContent.substring(0, 500));
        const fallbackTags = this.generateFallbackTags(textContent);
        extractedData.mapped_tags = fallbackTags.mapped_tags;
        extractedData.raw_tag_insights = fallbackTags.raw_tag_insights;
        console.log("Applied tag analysis:", fallbackTags);
        console.log("COMPLETED TAG ANALYSIS");
      } catch (error) {
        console.error("Tag analysis error:", error);
        extractedData.mapped_tags = [];
        extractedData.raw_tag_insights = [];
      }

      // Read documentMode from root level (new format) or fallback to metadata
      let documentMode = extractedData.documentMode || extractedData.metadata?.documentMode;

      // Enhanced fallback document mode detection if AI doesn't provide it
      if (!documentMode) {
        const visualIndicators = [
          'google slides', 'presentation', 'slide ', '[', ']', 'chart', 'infographic', 
          'mood board', 'brand board', 'pie chart', 'visual', 'image', 'graphic',
          'deck', 'slides:', 'screenshot', 'wireframe', 'mockup'
        ];
        const visualCount = visualIndicators.reduce((count, indicator) => 
          count + (textContent.toLowerCase().split(indicator).length - 1), 0);

        documentMode = visualCount > 5 ? 'image-heavy' : 
                     visualCount > 2 ? 'mixed' : 'text-heavy';

        console.log(`Fallback document mode detection: ${visualCount} visual indicators -> ${documentMode}`);
      }

      // Validate and set defaults if needed
      return {
        fields: extractedData.fields || {},
        metadata: {
          extractionQuality: extractedData.metadata?.extractionQuality || 0.5,
          documentMode: documentMode,
          ambiguities: extractedData.metadata?.ambiguities || [],
          suggestions: extractedData.metadata?.suggestions || [],
          missingFields: extractedData.metadata?.missingFields || [],
          valueOptimizations: extractedData.metadata?.valueOptimizations || []
        },
        mapped_tags: extractedData.mapped_tags || [],
        raw_tag_insights: extractedData.raw_tag_insights || [],
        benchmarking: extractedData.benchmarking || {
          similarProjectsCount: 0,
          averageBudget: { min: 0, max: 0 },
          averageTimeline: "No data available",
          industryStandards: "No benchmarking data available",
          recommendedAdjustments: []
        }
      };
    } catch (error) {
      console.error('AI extraction error:', error);
      throw new Error(`Failed to extract structured data: ${(error as Error).message}`);
    }
  }

  // Process text-only content (for direct text input or URLs)
  static async processTextContent(textContent: string): Promise<ExtractedBrief> {
    const startTime = Date.now();

    try {
      const extractedData = await this.extractStructuredData(textContent);
      const processingTimeMs = Date.now() - startTime;

      // Debug budget structure before transformation
      console.log("🔍 BUDGET BEFORE TRANSFORMATION:", JSON.stringify(extractedData.fields?.budget, null, 2));

      // Final transformation to ensure enhanced budget format
      if (extractedData.fields?.budget?.value) {
        console.log("🔄 TRANSFORMING BUDGET TO ENHANCED FORMAT");
        const oldBudget = extractedData.fields.budget;
        const min = oldBudget.value.min || 0;
        const max = oldBudget.value.max || min;

        extractedData.fields.budget = {
          min: min,
          max: max,
          confirmed: this.determineBudgetConfirmation(textContent),
          confidence: oldBudget.confidence || "medium",
          confidenceScore: oldBudget.confidenceScore || 0.5,
          notes: this.generateBudgetNotes(textContent, min, max)
        };
        console.log("✅ BUDGET TRANSFORMED:", extractedData.fields.budget);
      } else {
        console.log("⚠️ BUDGET TRANSFORMATION SKIPPED - No budget.value found");
      }

      // Ensure document mode is properly set
      if (!extractedData.documentMode) {
        extractedData.documentMode = this.classifyDocumentMode(textContent);
      }

      return extractedData;
    } catch (error) {
      console.error('Text processing error:', error);
      throw new Error(`Failed to process text content: ${(error as Error).message}`);
    }
  }

  private static determineBudgetConfirmation(textContent: string): boolean {
    const text = textContent.toLowerCase();
    const confirmedKeywords = ['confirmed', 'approved', 'finalized', 'locked in', 'secured', 'guaranteed'];
    const unconfirmedKeywords = ['pushing for', 'trying to get', 'hoping for', 'aspirational', 'not finalized', 'pending approval', 'still negotiating', 'under discussion'];

    const hasUnconfirmed = unconfirmedKeywords.some(keyword => text.includes(keyword));
    if (hasUnconfirmed) return false;

    const hasConfirmed = confirmedKeywords.some(keyword => text.includes(keyword));
    return hasConfirmed;
  }

  private static generateBudgetNotes(textContent: string, min: number, max: number): string {
    const text = textContent.toLowerCase();

    // Extract key budget-related phrases
    if (text.includes('pushing for') || text.includes('trying to get')) {
      return `Base budget of $${min?.toLocaleString()} confirmed, but team is pursuing additional funding to reach $${max?.toLocaleString()}. Final budget pending approval.`;
    }

    if (text.includes('confirmed') && text.includes('additional')) {
      return `$${min?.toLocaleString()} confirmed for production, with additional $${(max - min)?.toLocaleString()} being pursued for enhanced scope.`;
    }

    if (min === max) {
      return `Fixed budget of $${min?.toLocaleString()} confirmed for production.`;
    }

    return `Budget range from $${min?.toLocaleString()} to $${max?.toLocaleString()}. Scope and final allocation subject to client approval.`;
  }

  private static classifyDocumentMode(textContent: string): string {
    const length = textContent.length;
    const hasStructuredFields = textContent.toLowerCase().includes('brief') || textContent.toLowerCase().includes('background');

    if (length > 2000 && hasStructuredFields) return 'comprehensive_brief';
    if (length > 500 && hasStructuredFields) return 'minimal_brief';
    if (textContent.toLowerCase().includes('budget')) return 'budget_only';
    return 'text_paste';
  }

  static generateFallbackTags(textContent: string): { mapped_tags: string[], raw_tag_insights: string[] } {
    const content = textContent.toLowerCase();
    console.log("Tag analysis - processing content:", content.substring(0, 200));

    // Canonical tag patterns based on PRD v2.3
    const canonicalPatterns = {
      'cinematic': ['cinematic', 'cinema', 'filmic', 'movie'],
      'dramatic': ['dramatic', 'drama', 'intense', 'powerful'],
      'minimalist': ['minimalist', 'minimal', 'clean', 'simple'],
      'modern': ['modern', 'contemporary', 'current', 'today'],
      'luxury': ['luxury', 'premium', 'high-end', 'upscale'],
      'automotive': ['automotive', 'car', 'vehicle', 'auto'],
      'commercial': ['commercial', 'advertisement', 'ad', 'marketing'],
      'handheld': ['handheld', 'hand-held', 'shaky', 'mobile'],
      'natural styling': ['natural styling', 'natural', 'organic', 'authentic'],
      'urban': ['urban', 'city', 'metropolitan', 'street'],
      'emotional': ['emotional', 'emotion', 'feeling', 'heartfelt'],
      'storytelling': ['storytelling', 'narrative', 'story', 'tale']
    };

    const mappedTags: string[] = [];
    const rawTagInsights: string[] = [];

    // Find canonical tags
    Object.entries(canonicalPatterns).forEach(([tag, patterns]) => {
      const foundPattern = patterns.find(pattern => content.includes(pattern));
      if (foundPattern) {
        mappedTags.push(tag);
        console.log(`Found tag: ${tag} via pattern: ${foundPattern}`);
      }
    });

    // Extract raw insights - unique phrases that provide context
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
      const matches = textContent.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const insight = match.trim();
          if (insight.length > 3 && !rawTagInsights.includes(insight)) {
            rawTagInsights.push(insight);
          }
        });
      }
    });

    // Ensure we have at least some tags for content analysis
    if (mappedTags.length === 0 && content.length > 10) {
      if (content.includes('commercial') || content.includes('advertisement')) mappedTags.push('commercial');
      if (content.includes('video') || content.includes('film')) mappedTags.push('video production');
      if (content.includes('brand') || content.includes('company')) mappedTags.push('branding');
    }

    return {
      mapped_tags: mappedTags.slice(0, 10), // Limit to 10 as per PRD
      raw_tag_insights: rawTagInsights.slice(0, 10)
    };
  }
}