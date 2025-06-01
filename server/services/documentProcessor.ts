import { promises as fs } from 'fs';
import path from 'path';
import mammoth from 'mammoth';
const pdfParse = require('pdf-parse');
import { openai } from '../utils/openaiClient';
import type { ExtractedBrief, ExtractedField, ProcessingStatus } from '@shared/schema';
import { z } from 'zod';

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
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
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

    const enhancedData = JSON.parse(rawResponse);
    
    // Convert enhanced format to original ExtractedBrief format
    return this.convertToOriginalFormat(enhancedData);
  }

  private static convertToOriginalFormat(enhancedData: any): ExtractedBrief {
    const fields = enhancedData.fields || {};
    
    return {
      fields: {
        title: fields.title ? {
          value: fields.title.value,
          confidence: fields.title.confidence,
          confidenceScore: fields.title.confidenceScore
        } : undefined,
        briefSummary: fields.briefSummary ? {
          value: fields.briefSummary.value,
          confidence: fields.briefSummary.confidence,
          confidenceScore: fields.briefSummary.confidenceScore
        } : undefined,
        background: fields.background ? {
          value: fields.background.value,
          confidence: fields.background.confidence,
          confidenceScore: fields.background.confidenceScore
        } : undefined,
        budget: fields.budget?.value ? {
          min: fields.budget.value.min,
          max: fields.budget.value.max,
          confirmed: fields.budget.value.confirmed,
          confidence: fields.budget.confidence,
          confidenceScore: fields.budget.confidenceScore,
          notes: fields.budget.value.notes
        } : undefined,
        deliverables: fields.deliverables ? {
          value: fields.deliverables.value,
          confidence: fields.deliverables.confidence,
          confidenceScore: fields.deliverables.confidenceScore
        } : undefined,
        timeline: fields.timeline ? {
          value: fields.timeline.value,
          confidence: fields.timeline.confidence,
          confidenceScore: fields.timeline.confidenceScore
        } : undefined
      },
      metadata: {
        extractionQuality: enhancedData.metadata?.extractionQuality || 50,
        ambiguities: enhancedData.metadata?.ambiguities || [],
        suggestions: enhancedData.metadata?.suggestions || [],
        missingFields: enhancedData.metadata?.missingFields || []
      }
    };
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
    // Look for budget patterns like $500K, $1M, $250,000
    const budgetPattern = /\$?\d{1,3}(,\d{3})*(k|K|m|M)?/g;
    const matches = text.match(budgetPattern);
    
    if (matches && matches.length > 0) {
      // Convert first match to numeric value
      const budgetStr = matches[0].replace(/\$|,/g, '');
      let amount = parseFloat(budgetStr);
      
      if (budgetStr.toLowerCase().includes('k')) {
        amount *= 1000;
      } else if (budgetStr.toLowerCase().includes('m')) {
        amount *= 1000000;
      }
      
      return {
        min: amount * 0.8, // Assume 20% range
        max: amount * 1.2,
        notes: `Estimated from text: ${matches[0]}`,
        confirmed: false
      };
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