import { promises as fs } from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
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
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdf(dataBuffer);
    
    // For now, return empty images array - would need additional PDF processing for images
    return {
      text: data.text,
      images: []
    };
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
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are a creative strategist and project analyst.

Your role is to extract structured, production-ready project data from creative briefs, decks, scripts, or client communications. This data will be used to match creative teams, validate budgets and timelines, and prefill project creation forms.

## 🎯 Extraction Goals

From the input text, extract all relevant creative brief information, including:

- Core fields (title, description, background, objectives, deliverables, etc.)
- A natural-language 2–3 sentence briefSummary
- Budget details (including dynamic budget notes, ranges, and confirmed status)
- Location, audience, timeline
- Tag suggestions (canonical + raw phrase insights)
- Strategic creative fields (keyInsights, creativeDirection, campaignProposition, toneAndManner)
- Document mode classification (text-heavy, image-heavy, mixed)

## 🔧 Instructions for Each Section

### 📝 briefSummary
Generate a polished, natural 2–3 sentence summary including:
- The main creative idea
- Tone and stylistic guidance
- Any product or brand hook

### 💸 Budget Extraction
Return a full budget object:
```json
{
  "min": 0,
  "max": 0,
  "confirmed": true|false,
  "confidence": "high|medium|low",
  "confidenceScore": 0.0–1.0,
  "notes": "Dynamic summary based on the brief. If multiple budgets are mentioned, explain them clearly."
}
```

Budget Instructions:
- Set min to the lowest explicitly stated amount
- Set max to the highest possible amount mentioned
- If only one value is mentioned, use it for both
- Set confirmed to true if budget is approved, final, or confirmed
- Set confirmed to false if terms like "pushing for more", "trying to get", "aspirational", "not finalized", "still in discussion"
- Generate dynamic, natural-language explanation in notes field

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
```json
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
      "min": 0,
      "max": 0,
      "confirmed": true,
      "confidence": "medium",
      "confidenceScore": 0.8,
      "notes": ""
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
```

Your response must be valid JSON only. Do not include explanations, markdown, or chat messages. Respond only with the final structured object.`
          },
          {
            role: "user",
            content: `Analyze this document and extract structured project data. This document appears to be a creative brief or project specification.

Please extract project information AND analyze creative/production tags according to the enhanced tag strategy.

BRIEF SUMMARY REQUIREMENT: You MUST generate a "briefSummary" field within the "fields" object that contains a polished 2-3 sentence creative summary including: (1) the main creative idea, (2) tone/style cues, and (3) any product/brand hook worth highlighting. This summary should be natural, polished, and suitable for a creative project overview.

For the TAG ANALYSIS section, carefully examine the content for:
- Creative styles (cinematic, minimalist, dramatic, etc.)
- Production techniques (handheld, steadicam, drone, etc.)
- Visual approaches (natural styling, bold, elegant, etc.)
- Content types (commercial, narrative, documentary, etc.)
- Technical elements (motion graphics, animation, etc.)

CRITICAL: You MUST include "mapped_tags" and "raw_tag_insights" as TOP-LEVEL fields in your JSON response. These are mandatory fields that cannot be empty. Analyze the content for 5-10 creative elements and include them even if brief. Example for cinematic content: "mapped_tags": ["cinematic", "dramatic"], "raw_tag_insights": ["luxury showcase", "urban setting"]

Document content:
${textContent}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1
      });

      const extractedData = JSON.parse(response.choices[0].message.content || '{}');
      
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
      
      return extractedData;
    } catch (error) {
      console.error('Text processing error:', error);
      throw new Error(`Failed to process text content: ${(error as Error).message}`);
    }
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