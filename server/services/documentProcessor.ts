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

    const systemPrompt = `You are an expert at extracting project brief information from documents. 
    Extract key project details and provide confidence scores for each field.
    
    Return a JSON object with this exact structure:
    {
      "fields": {
        "background": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "businessChallenge": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "campaignObjectives": { "value": ["string"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "deliverables": { "value": ["string"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "budget": { "value": {"min": number, "max": number}, "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "timeline": { "value": {"start": "YYYY-MM-DD", "end": "YYYY-MM-DD"}, "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "location": { "value": ["string"], "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "targetAudience": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "projectType": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "toneAndManner": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "keyInsights": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 },
        "campaignProposition": { "value": "string", "confidence": "high|medium|low", "confidenceScore": 0.0-1.0 }
      },
      "metadata": {
        "extractionQuality": 0.0-1.0,
        "ambiguities": ["string"],
        "suggestions": ["string"],
        "missingFields": ["string"],
        "documentMode": "text-heavy|image-heavy|mixed"
      }
    }
    
    Only include fields where you find relevant information. Use high confidence (0.8-1.0) only when information is explicitly stated.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Extract project brief information from this document:\n\n${textContent}` }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
        max_tokens: 4000
      });

      const extractedData = JSON.parse(response.choices[0].message.content);
      return extractedData as ExtractedBrief;
    } catch (error) {
      console.error('AI extraction error:', error);
      throw new Error(`Failed to extract structured data: ${error.message}`);
    }
  }

  static validateFile(filePath: string, fileSize: number, fileType: string): { valid: boolean; error?: string } {
    // Check file size
    if (fileSize > this.MAX_FILE_SIZE) {
      return { valid: false, error: `File size exceeds ${this.MAX_FILE_SIZE / (1024 * 1024)}MB limit` };
    }

    // Check file type
    if (!this.SUPPORTED_TYPES.includes(fileType)) {
      return { valid: false, error: `Unsupported file type: ${fileType}` };
    }

    return { valid: true };
  }
}