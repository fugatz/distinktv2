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
            content: `You are an expert at extracting structured data from various types of creative documents including:
            - Creative briefs and project specifications
            - Director portfolios and showreels
            - Presentation decks and pitch materials
            - Marketing materials and campaign documents
            - Any document containing project or creative information
            
            Analyze the provided text and extract all relevant project information with confidence scores. 
            
            For director portfolios or presentation materials, look for:
            - Project examples and case studies
            - Creative styles and approaches
            - Past work and experience
            - Services offered or capabilities
            - Any project-related information that could inform a brief
            
            Document mode classification:
            - "image-heavy": Contains many visual references, slides, charts, images, or presentation content
            - "text-heavy": Primarily text-based content with minimal visual elements  
            - "mixed": Combination of text and visual elements
            
            Even if the document is not a traditional brief, extract any relevant project information available.
            
            Return a JSON response with this exact structure:
            {
              "documentMode": "text-heavy|image-heavy|mixed",
              "fields": {
                "title": {"value": "extracted title", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "description": {"value": "extracted description", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "briefSummary": {"value": "polished 2-3 sentence creative summary", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "background": {"value": "extracted background", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "businessChallenge": {"value": "extracted challenge", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "campaignObjectives": {"value": ["objective1", "objective2"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "targetAudience": {"value": "extracted audience", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "deliverables": {"value": ["deliverable1", "deliverable2"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "budget": {"min": 0, "max": 0, "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "timeline": {"value": "extracted timeline", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "location": {"value": "extracted location", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0},
                "projectType": {"value": "extracted type", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0}
              },
              "mapped_tags": ["tag1", "tag2", "tag3"],
              "raw_tag_insights": ["phrase1", "phrase2", "phrase3"],
              "metadata": {
                "extractionQuality": 0.0-1.0,
                "ambiguities": ["unclear item 1", "unclear item 2"],
                "suggestions": ["suggestion 1", "suggestion 2"],
                "missingFields": ["field1", "field2"],
                "valueOptimizations": ["optimization 1", "optimization 2"]
              },
              "benchmarking": {
                "similarProjectsCount": 0,
                "averageBudget": {"min": 0, "max": 0},
                "averageTimeline": "timeline",
                "industryStandards": "comparison text",
                "recommendedAdjustments": ["adjustment 1", "adjustment 2"]
              }
            }
            
            Provide realistic confidence scores based on text clarity and specificity.
            Include value optimization suggestions for budget, timeline, and scope improvements.
            Compare against typical industry standards for benchmarking.
            
            ENHANCED TAG ANALYSIS (PRD v2.3):
            Analyze the creative brief and propose 5-10 creative or production tags that reflect tone, subject, style, or theme. 
            First, attempt to match to these known canonical tags: ["cinematic", "natural styling", "parody", "food styling", "commercial", "lifestyle", "automotive", "beauty", "fashion", "documentary", "narrative", "animation", "motion graphics", "sports", "music video", "corporate", "product", "testimonial", "social media", "viral", "emotional", "humorous", "dramatic", "minimalist", "bold", "elegant", "retro", "modern", "vintage", "urban", "outdoor", "studio", "handheld", "steadicam", "drone", "macro", "time-lapse", "slow motion"].
            Then, return additional semantic insights that don't map exactly but are relevant for matching directors to creative styles.
            
            Expected Tag Structure:
            "tags": {
              "mapped_tags": ["tag1", "tag2"], // Only tags that match the canonical list
              "raw_tag_insights": ["unique phrase 1", "specific style note 2"] // Creative insights for internal use
            }
            
            BRIEF SUMMARY GENERATION:
            Generate a polished "briefSummary" field that contains a 2-3 sentence creative summary including:
            1. The core campaign concept or creative idea
            2. Tone and stylistic guidance (e.g., "cinematic," "satirical," "minimalist")
            3. Product or branding hook worth highlighting
            
            This summary should be natural, polished, and suitable for a creative project overview—not copied directly from the text.
            It should function as an "elevator pitch" for the project that creative professionals can understand at a glance.
            
            Example: "A social-first, cinematic campaign for Pup-Peroni that satirizes influencer culture through the lens of stylish dogs dining in a trendy restaurant. 'Treat the Best to the Best' highlights the product's 2.5-hour slow-cooked quality while leaning into irony, humor, and elevated production."
            
            MANDATORY: You MUST include "documentMode" as a TOP-LEVEL field (not in metadata). This field is required and must be one of: "text-heavy", "image-heavy", or "mixed". Analyze for visual indicators like [brackets], slides, presentations, charts, infographics to determine the mode.`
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