import { promises as fs } from 'fs';
import path from 'path';
import mammoth from 'mammoth';
const pdfParse = require('pdf-parse');
import { openai } from '../utils/openaiClient';
import type { ExtractedBrief, ProcessingStatus } from '@shared/schema';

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

    return JSON.parse(rawResponse);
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
    return {
      documentMode: "text-heavy",
      fields: {
        title: { 
          value: "Document Analysis Required", 
          confidence: "low", 
          confidenceScore: 0.3 
        },
        briefSummary: { 
          value: "Document uploaded for analysis. Manual review recommended.", 
          confidence: "low", 
          confidenceScore: 0.3 
        }
      },
      metadata: {
        extractionQuality: 30,
        ambiguities: ["AI extraction failed"],
        suggestions: ["Manual review recommended"],
        missingFields: ["title", "budget", "deliverables", "timeline"]
      }
    };
  }
}