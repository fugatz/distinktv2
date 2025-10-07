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

// Enhanced multi-pass validation for high-value briefs
function shouldUseMultiPassValidation(extractedData: any): boolean {
  const fields = extractedData.fields || {};
  const budget = fields.budget?.value || fields.budget;
  
  // Determine budget value
  let budgetValue = 0;
  if (budget && typeof budget === 'object') {
    budgetValue = budget.max || budget.min || 0;
  } else if (budget && typeof budget === 'number') {
    budgetValue = budget;
  }
  
  // High-value criteria
  const highBudget = budgetValue >= 50000; // $50K+ budgets
  const complexDeliverables = Array.isArray(fields.deliverables?.value) && fields.deliverables.value.length >= 4;
  const lowConfidence = extractedData.metadata?.extractionQuality < 70;
  
  return highBudget || complexDeliverables || lowConfidence;
}

// Portfolio-aware analysis for enhanced director matching
async function enhanceWithPortfolioAnalysis(extractedData: any): Promise<any> {
  console.log('🎯 Starting portfolio-aware analysis...');
  
  try {
    // Extract key project requirements for portfolio analysis
    const fields = extractedData.fields || {};
    const briefStyle = extractedData.mapped_tags || [];
    const deliverables = fields.deliverables?.value || [];
    const budget = fields.budget?.value || fields.budget;
    
    // Create a focused brief summary for portfolio analysis
    const briefSummary = {
      style: briefStyle,
      deliverables: deliverables,
      budget: budget,
      title: fields.title?.value || 'Untitled Project',
      summary: fields.briefSummary?.value || 'No summary available'
    };
    
    // Generate portfolio analysis recommendations
    const portfolioAnalysisPrompt = `
You are a creative director recruitment specialist. Analyze this project brief and provide specific portfolio analysis criteria for director selection.

PROJECT BRIEF:
${JSON.stringify(briefSummary, null, 2)}

Generate specific portfolio analysis criteria that would help identify the best directors for this project. Focus on:

1. VISUAL STYLE CRITERIA: What specific visual elements should we look for in director portfolios?
2. EXPERIENCE MARKERS: What types of projects in their portfolio would indicate relevant experience?
3. TECHNICAL INDICATORS: What technical capabilities should their work demonstrate?
4. PORTFOLIO RED FLAGS: What elements would indicate a poor fit?
5. IDEAL PORTFOLIO EXAMPLES: Describe 2-3 specific types of work that would be perfect matches

Respond only with JSON:
{
  "portfolioAnalysis": {
    "visualStyleCriteria": ["criterion1", "criterion2"],
    "experienceMarkers": ["marker1", "marker2"],
    "technicalIndicators": ["indicator1", "indicator2"],
    "redFlags": ["flag1", "flag2"],
    "idealExamples": ["example1", "example2", "example3"]
  },
  "matchingKeywords": ["keyword1", "keyword2"],
  "priorityFactors": ["factor1", "factor2"],
  "recommendedDirectorTypes": ["type1", "type2"]
}`;

    const portfolioResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: portfolioAnalysisPrompt }],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_completion_tokens: 5000
    });

    const portfolioAnalysis = JSON.parse(portfolioResponse.choices[0].message.content || '{}');
    
    // Add portfolio analysis to extracted data
    extractedData.metadata.portfolioAnalysis = portfolioAnalysis.portfolioAnalysis;
    extractedData.metadata.matchingKeywords = portfolioAnalysis.matchingKeywords;
    extractedData.metadata.priorityFactors = portfolioAnalysis.priorityFactors;
    extractedData.metadata.recommendedDirectorTypes = portfolioAnalysis.recommendedDirectorTypes;
    
    console.log('✅ Portfolio-aware analysis completed successfully');
    return extractedData;
    
  } catch (error) {
    console.error('❌ Portfolio analysis failed:', error);
    // Return original data if analysis fails
    extractedData.metadata.portfolioAnalysis = {
      error: error instanceof Error ? error.message : 'Unknown error',
      status: 'failed'
    };
    return extractedData;
  }
}

// Multi-pass validation function for high-quality extraction
async function performMultiPassValidation(extractedData: any, originalContent: string): Promise<any> {
  console.log('🔍 Starting multi-pass validation for high-value brief...');
  
  try {
    // Pass 1: Budget validation with focused analysis
    const budgetValidationPrompt = `
You are a budget validation specialist. Your task is to analyze the following extracted budget data and original content to ensure maximum accuracy.

EXTRACTED BUDGET: ${JSON.stringify(extractedData.fields?.budget)}

ORIGINAL CONTENT:
${originalContent.slice(0, 8000)}

Validate and improve the budget extraction. Look for:
1. Multiple budget mentions to cross-reference
2. Context clues (confirmed, approved, maximum, etc.)
3. Currency formatting consistency
4. Range vs single amount indicators

Respond only with improved budget data in JSON format:
{
  "budget": {
    "min": number,
    "max": number,
    "confirmed": boolean,
    "confidence": "high|medium|low",
    "confidenceScore": number,
    "notes": "validation notes"
  },
  "validationNotes": ["note1", "note2"]
}`;

    const budgetResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: budgetValidationPrompt }],
      response_format: { type: "json_object" },
      temperature: 0.1, // Very low temperature for consistency
      max_completion_tokens: 3000
    });

    const budgetValidation = JSON.parse(budgetResponse.choices[0].message.content || '{}');
    
    // Pass 2: Deliverables cross-validation
    const deliverablesValidationPrompt = `
You are a deliverables validation specialist. Analyze the extracted deliverables against the original brief for accuracy and completeness.

EXTRACTED DELIVERABLES: ${JSON.stringify(extractedData.fields?.deliverables)}

ORIGINAL CONTENT:
${originalContent.slice(0, 8000)}

Validate and enhance the deliverables list. Focus on:
1. Technical specifications (resolution, duration, format)
2. Quantity and count accuracy  
3. Missing deliverable types
4. Context-specific requirements

Respond only with improved deliverables in JSON format:
{
  "deliverables": {
    "value": [detailed deliverable objects],
    "confidence": "high|medium|low",
    "confidenceScore": number
  },
  "validationNotes": ["improvement1", "improvement2"]
}`;

    const deliverablesResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: deliverablesValidationPrompt }],
      response_format: { type: "json_object" },
      temperature: 0.1,
      max_completion_tokens: 4000
    });

    const deliverablesValidation = JSON.parse(deliverablesResponse.choices[0].message.content || '{}');
    
    // Merge validated data back into extracted data
    if (budgetValidation.budget) {
      extractedData.fields.budget = budgetValidation.budget;
    }
    
    if (deliverablesValidation.deliverables) {
      extractedData.fields.deliverables = deliverablesValidation.deliverables;
    }
    
    // Add validation metadata
    extractedData.metadata.multiPassValidation = {
      performed: true,
      budgetValidationNotes: budgetValidation.validationNotes || [],
      deliverablesValidationNotes: deliverablesValidation.validationNotes || [],
      qualityImprovement: "Multi-pass validation completed for high-value brief"
    };
    
    console.log('✅ Multi-pass validation completed successfully');
    return extractedData;
    
  } catch (error) {
    console.error('❌ Multi-pass validation failed:', error);
    // Return original data if validation fails
    extractedData.metadata.multiPassValidation = {
      performed: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
    return extractedData;
  }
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
  
  // High-value project scope analysis (optimized for $20K+ budgets)
  // Only provide suggestions for truly exceptional scope scenarios
  if (deliverableCount >= 10 && budgetMax > 0 && budgetMax < 100000) {
    suggestions.push(`Exceptional scope with ${deliverableCount} deliverables may benefit from additional budget allocation to ensure premium production quality across all outputs.`);
  }
  
  if (isMultiLocation && locationCount >= 5 && budgetMax > 0 && budgetMax < 75000) {
    suggestions.push(`Multi-location production across ${locationCount} locations may require additional budget consideration for travel, logistics, and location-specific requirements.`);
  }
  
  return { suggestions };
}

export async function extractBrief(req: Request, res: Response) {
  const requestStartTime = Date.now();
  try {
    console.log('🔍 EXTRACT BRIEF CONTROLLER HIT - New File Search implementation active!');
    console.log('🔍 Request files:', req.files ? Object.keys(req.files) : 'none');
    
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
          
          console.log('🔍 PROCESSING FILE:', file.originalname, 'Type:', file.mimetype, 'Size:', file.buffer.length);
          
          if (file.mimetype === 'application/pdf') {
            try {
              console.log('🖼️ PDF PROCESSING - Using image-based extraction for creative deck:', file.originalname);
              console.log('🔍 PDF buffer size:', file.buffer.length);
              
              // Import required modules
              const OpenAI = (await import('openai')).default;
              const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
              const fs = await import('fs');
              const path = await import('path');
              const { execFile } = await import('child_process');
              const { promisify } = await import('util');
              const pexec = promisify(execFile);
              
              if (!process.env.OPENAI_API_KEY) {
                throw new Error("Missing OPENAI_API_KEY");
              }
              
              // Create temporary directory for PDF and PNG files
              const tempDir = path.join('/tmp', `pdf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
              fs.mkdirSync(tempDir, { recursive: true });
              
              // Save PDF to temp file
              const tempPdfPath = path.join(tempDir, 'input.pdf');
              fs.writeFileSync(tempPdfPath, file.buffer);
              
              console.log('🔄 Converting PDF pages to PNG images...');
              
              // Convert PDF to PNG images using pdftoppm
              const maxPages = 12; // Limit to first 12 pages for performance
              try {
                await pexec('pdftoppm', [
                  '-png',           // Output PNG format
                  '-rx', '200',     // X resolution 200 DPI
                  '-ry', '200',     // Y resolution 200 DPI  
                  '-f', '1',        // First page
                  '-l', maxPages.toString(), // Last page
                  tempPdfPath,      // Input PDF
                  path.join(tempDir, 'page') // Output prefix
                ]);
              } catch (popplerError) {
                console.error('❌ PDF to PNG conversion failed:', popplerError.message);
                throw new Error(`PDF conversion failed: ${popplerError.message}`);
              }
              
              // Find generated PNG files
              const pngFiles = fs.readdirSync(tempDir)
                .filter(f => f.startsWith('page-') && f.endsWith('.png'))
                .sort((a, b) => {
                  const na = Number(a.match(/page-(\d+)\.png$/)?.[1] || 0);
                  const nb = Number(b.match(/page-(\d+)\.png$/)?.[1] || 0);
                  return na - nb;
                })
                .map(f => path.join(tempDir, f));
                
              console.log(`✅ Converted PDF to ${pngFiles.length} PNG pages`);
              console.log('🚨 ENTERING NEW BATCHING CODE PATH!');
              
              if (pngFiles.length === 0) {
                throw new Error('No pages could be converted from PDF');
              }
              
              // Convert PNG files to base64 data URLs
              const pngToDataUrl = (pngPath: string) => {
                const buf = fs.readFileSync(pngPath);
                const b64 = buf.toString('base64');
                return `data:image/png;base64,${b64}`;
              };

              // Determine strategy based on deck length
              const isLongDeck = pngFiles.length > 12;
              console.log(`🔥 BATCHING STRATEGY ACTIVE! Deck analysis: ${pngFiles.length} pages, using ${isLongDeck ? 'TWO-PASS' : 'SINGLE-PASS'} strategy`);

              let extractedText = `[DEBUG: New batching strategy reached! ${pngFiles.length} pages, ${isLongDeck ? 'TWO-PASS' : 'SINGLE-PASS'} mode]`;

              if (isLongDeck) {
                // TWO-PASS STRATEGY FOR LONG DECKS (20+ pages)
                console.log('🔍 PASS 1 (LOCATOR): Finding key pages...');
                
                // Pass 1: Send overview pages to locate key content
                const overviewPages = [
                  pngFiles[0], // First page
                  pngFiles[Math.floor(pngFiles.length * 0.25)], // Quarter point
                  pngFiles[Math.floor(pngFiles.length * 0.5)], // Middle
                  pngFiles[Math.floor(pngFiles.length * 0.75)], // Three-quarter point
                  pngFiles[pngFiles.length - 1], // Last page
                  ...(pngFiles.length > 20 ? [pngFiles[Math.floor(pngFiles.length * 0.1)]] : []) // Extra sample for very long decks
                ];

                const locatorContent: any[] = [
                  {
                    type: "input_text", 
                    text: `You are analyzing a ${pngFiles.length}-page creative deck to locate key information pages.

TASK: Identify which page numbers likely contain:
- Budget information (costs, rates, estimates)
- Deliverables lists (video specs, formats, quantities)
- Timeline/schedule (dates, milestones, deadlines)
- Usage rights and licensing terms
- Contact information and next steps

Review these overview pages and return ONLY a JSON array of page numbers to examine in detail:
Format: {"key_pages": [1, 5, 12, 18]}

Focus on pages that show structured information, tables, bullet points, or formal layouts rather than purely creative visuals.`
                  },
                  ...overviewPages.map(pngPath => ({
                    type: "input_image",
                    image_url: pngToDataUrl(pngPath),
                    detail: "low" // Low detail for overview scanning
                  }))
                ];

                const locatorPayload = {
                  model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
                  input: [{ role: "user", content: locatorContent }],
                  max_output_tokens: 500
                };

                console.log(`📤 PASS 1: Sending ${overviewPages.length} overview pages to locate key content...`);

                const locatorResponse = await fetch('https://api.openai.com/v1/responses', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(locatorPayload)
                });

                if (!locatorResponse.ok) {
                  throw new Error(`Pass 1 locator failed: ${locatorResponse.status}`);
                }

                const locatorData = await locatorResponse.json();
                const locatorText = locatorData.output_text || locatorData.output?.[0]?.content || locatorData.output || '';
                
                // Parse key page numbers from locator response
                let keyPageNumbers: number[] = [];
                try {
                  const jsonMatch = locatorText.match(/\{[\s\S]*\}/);
                  if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);
                    keyPageNumbers = parsed.key_pages || [];
                  }
                } catch {
                  // Fallback: extract numbers from text
                  const numbers = locatorText.match(/\d+/g);
                  keyPageNumbers = numbers ? numbers.map(n => parseInt(n)).filter(n => n >= 1 && n <= pngFiles.length) : [];
                }

                // Ensure we have valid pages and add fallbacks
                if (keyPageNumbers.length === 0) {
                  keyPageNumbers = [1, Math.floor(pngFiles.length * 0.3), Math.floor(pngFiles.length * 0.7), pngFiles.length];
                }

                console.log(`🎯 PASS 1 RESULT: Located key pages [${keyPageNumbers.join(', ')}]`);

                // Pass 2: Focused extraction from key pages
                console.log('🔍 PASS 2 (FOCUSED): Extracting detailed information...');
                
                const keyPages = keyPageNumbers.slice(0, 20).map(pageNum => pngFiles[pageNum - 1]).filter(Boolean);
                
                const focusedContent: any[] = [
                  {
                    type: "input_text",
                    text: `You are Distinkt's Brief Extractor analyzing key pages from a ${pngFiles.length}-page creative deck.

EXTRACT DETAILED INFORMATION from these selected pages:

REQUIRED FIELDS:
- Project title, brand, product, campaign name
- Budget amounts and currency (exact figures)
- Timeline dates (bid due, shoot dates, delivery dates)
- Deliverables (video duration, aspect ratios, platform, count)
- Creative direction, tone, style keywords
- Target audience and objectives
- Contact information (agency, name, email)
- Usage rights and exclusivity terms

Return extracted content in clear, structured format. Be precise with numbers, dates, and technical specifications.`
                  },
                  ...keyPages.map(pngPath => ({
                    type: "input_image",
                    image_url: pngToDataUrl(pngPath),
                    detail: "high" // High detail for final extraction
                  }))
                ];

                const focusedPayload = {
                  model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
                  input: [{ role: "user", content: focusedContent }],
                  max_output_tokens: 12000
                };

                console.log(`📤 PASS 2: Processing ${keyPages.length} key pages for detailed extraction...`);

                const focusedResponse = await fetch('https://api.openai.com/v1/responses', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(focusedPayload)
                });

                if (!focusedResponse.ok) {
                  throw new Error(`Pass 2 focused extraction failed: ${focusedResponse.status}`);
                }

                const focusedData = await focusedResponse.json();
                extractedText = focusedData.output_text || focusedData.output?.[0]?.content || focusedData.output || '';

                extractedText += `\n[DEBUG: Two-pass extraction completed from ${keyPageNumbers.length} key pages]`;
                console.log(`✅ TWO-PASS EXTRACTION COMPLETED: ${extractedText.length} chars from ${keyPageNumbers.length} key pages`);

              } else {
                // SINGLE-PASS STRATEGY FOR SHORT DECKS (≤12 pages)
                console.log('🤖 SINGLE-PASS: Processing all pages...');
                
                const content: any[] = [
                  {
                    type: "input_text",
                    text: `You are Distinkt's Brief Extractor for creative agency decks.
                    
Extract structured project information from these PDF pages. Focus on:
- Project title, brand, product, campaign name
- Budget amounts and currency
- Timeline dates (bid due, shoot dates, delivery)
- Deliverables (video duration, aspect ratios, platform, count)
- Creative direction, tone, style keywords
- Target audience and objectives
- Contact information (agency, name, email)
- Usage rights and exclusivity terms

Return extracted text content in a clear, structured format. If pages contain mostly images/visuals with minimal text, extract any visible text elements and note the visual nature of the content.`
                  },
                  // Process all pages for short decks
                  ...pngFiles.map(pngPath => ({
                    type: "input_image",
                    image_url: pngToDataUrl(pngPath),
                    detail: "high" // High detail for better OCR on creative decks
                  }))
                ];

                const responsesPayload = {
                  model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
                  input: [{ role: "user", content }],
                  max_output_tokens: 12000
                };

                console.log(`📤 SINGLE-PASS: Sending ${pngFiles.length} pages to GPT-5...`);

                const responsesResponse = await fetch('https://api.openai.com/v1/responses', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(responsesPayload)
                });

                if (!responsesResponse.ok) {
                  const errorText = await responsesResponse.text();
                  throw new Error(`Responses API failed: ${responsesResponse.status} ${responsesResponse.statusText} - ${errorText}`);
                }

                const responsesData = await responsesResponse.json();
                console.log('🔍 Responses API structure:', Object.keys(responsesData));

                // Extract content from response
                extractedText = responsesData.output_text || responsesData.output?.[0]?.content || responsesData.output || '';

                extractedText += `\n[DEBUG: Single-pass extraction completed from ${pngFiles.length} pages]`;
                console.log(`✅ SINGLE-PASS EXTRACTION COMPLETED: ${extractedText.length} chars from ${pngFiles.length} pages`);
              }
              
              console.log('✅ GPT-5 image-based extraction completed:', {
                textLength: extractedText.length,
                pagesProcessed: pngFiles.length,
                filename: file.originalname
              });
              
              // Safely log extracted content with proper serialization
              const contentPreview = typeof extractedText === 'string' 
                ? extractedText.substring(0, 500)
                : typeof extractedText === 'object' 
                  ? JSON.stringify(extractedText).substring(0, 500)
                  : String(extractedText).substring(0, 500);
              console.log('🔍 Extracted content preview:', contentPreview);
              
              // Clean up temp directory
              try {
                fs.rmSync(tempDir, { recursive: true, force: true });
              } catch (cleanupError) {
                console.warn('⚠️ Temp cleanup failed:', cleanupError.message);
              }
              
              if (!extractedText || extractedText.length < 50) {
                console.log('⚠️ Minimal content extracted from PDF images');
                throw new Error(`Image-based extraction returned minimal content for: ${file.originalname}`);
              }
              
            } catch (pdfError) {
              console.error('❌ Image-based PDF processing error:', pdfError.message);
              console.error('Error details:', {
                name: pdfError.name,
                status: pdfError.status || 'no status',
                message: pdfError.message
              });
              
              // Fallback message
              extractedText = `[Image-based PDF processing failed for ${file.originalname}. Error: ${pdfError.message}]`;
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
            console.log(`🔍 EXTRACTED TEXT PREVIEW:`, extractedText.substring(0, 300));
            
            // Store document by type instead of combining all text
            documentsByType[docType].push(`--- ${file.originalname} ---\n${extractedText}`);
            console.log(`🔍 STORED in documentsByType.${docType}, total docs now:`, documentsByType[docType].length);
          } else {
            console.log(`No text extracted from ${file.originalname}`);
            // Still track the document even if no text was extracted
            documentsByType[docType].push(`--- ${file.originalname} ---\n[Document processed but no text extracted - may be image-based]`);
          }
        }
        
        // Document processing summary
        console.log('📄 Documents processed:', {
          briefCount: documentsByType.brief.length,
          creativeDecksCount: documentsByType.creative_deck.length,
          referenceCount: documentsByType.reference.length
        });
        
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

        // Combine document content with email text intelligently
        let documentContent = briefText || documentsByType.creative_deck.join('\n\n') || documentsByType.reference.join('\n\n');
        
        console.log('🔍 CONTENT COMBINATION DEBUG:', {
          briefTextLength: briefText.length,
          creativeDecksCount: documentsByType.creative_deck.length,
          referenceCount: documentsByType.reference.length,
          finalDocumentContentLength: documentContent.length,
          emailContextLength: emailContext?.length || 0
        });
        
        // If we have both email text and document content, combine them with budget-first ordering
        if (emailContext && emailContext.trim() && documentContent && documentContent.trim()) {
          // Put email context FIRST to prioritize structured data like budget, timeline, deliverables
          contentToProcess = `EMAIL BRIEF DETAILS (PRIORITY):\n${emailContext}\n\n--- VISUAL DOCUMENT CONTENT ---\n${documentContent}`;
          console.log('✅ COMBINED both email text and document content, total length:', contentToProcess.length);
          console.log('🔍 EMAIL CONTENT (first 300 chars):', emailContext.substring(0, 300));
          console.log('🔍 COMBINED CONTENT STRUCTURE:', {
            emailLength: emailContext.length,
            documentLength: documentContent.length,
            totalLength: contentToProcess.length,
            emailFirst: contentToProcess.substring(0, 200)
          });
        } 
        // If only email text exists, use it
        else if (emailContext && emailContext.trim()) {
          contentToProcess = emailContext;
          console.log('✅ USING email text only (no extractable document content)');
        }
        // If only document content exists, use it
        else if (documentContent && documentContent.trim()) {
          contentToProcess = documentContent;
          console.log('✅ USING document content only (no email text), length:', contentToProcess.length);
          console.log('🔍 DOCUMENT CONTENT PREVIEW:', contentToProcess.substring(0, 500));
        }
        // If neither has content, this will be handled by the validation below
        else {
          contentToProcess = '';
          console.log('⚠️ NO CONTENT found in either email text or documents');
        }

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
    
    // Enhanced validation - check for meaningful content
    if (!contentToProcess || !contentToProcess.trim()) {
      console.log('❌ NO CONTENT TO PROCESS');
      console.log('Debug info:', { 
        hasEmailText: Boolean(emailContext && emailContext.trim()), 
        emailTextLength: emailContext?.trim().length || 0,
        hasFiles: files.length > 0,
        filesProcessed: Object.keys(documentsByType).map(type => ({ type, count: documentsByType[type].length }))
      });
      return sendError(res, 400, "Please provide either text content in the brief details field or upload documents containing project information");
    }
    
    console.log('✅ CONTENT READY FOR AI PROCESSING:', {
      totalLength: contentToProcess.length,
      hasEmailContent: Boolean(emailContext && emailContext.trim()),
      hasDocumentContent: contentToProcess.includes('--- DOCUMENT CONTENT ---'),
      preview: contentToProcess.substring(0, 200) + (contentToProcess.length > 200 ? '...' : '')
    });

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
    "budget": { "value": number|{ "min": number|null, "max": number|null }|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "timeline": { "value": object|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "location": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "targetAudience": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "projectType": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "keyInsights": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "creativeDirection": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "campaignProposition": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "toneAndManner": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "notes": { "value": string|null, "confidence": "high"|"medium"|"low", "confidenceScore": number },
    "creativeLinks": { "value": string[]|null, "confidence": "high"|"medium"|"low", "confidenceScore": number }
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
- budget: Single number for fixed budgets OR object with min/max for budget ranges
- timeline: Shoot date(s), bid due date, award date, etc.
- location: Where the shoot is expected or ideal to happen
- targetAudience: Who the campaign is meant to reach
- projectType: Type of work (e.g., "TV commercial", "digital campaign")
- keyInsights: Cultural/market truths that justify the creative
- creativeDirection: Visual style, comedic or emotional tone, camera notes
- campaignProposition: 1–2 sentence summary of the campaign's core brand message
- toneAndManner: Specific tone and emotional personality the work should express
- notes: Catch-all for any additional creative content that doesn't fit other fields, including script examples, spot concepts, creative executions, or unique creative elements
- creativeLinks: Array of reference URLs/links found in the brief (e.g., MediaSilo links, Vimeo links, f.io short URLs, or any HTTP/HTTPS URLs that point to creative references, previous work, inspiration, or project assets). Extract ALL URLs found in the content.

Be alert for creative specifics such as: tone (e.g., comedic, naturalistic), cinematic techniques (e.g., slow-motion, practical effects, VFX), unique hooks, script examples, and spot concepts. Extract any script examples or creative executions into the notes field. Also extract ALL reference URLs into creativeLinks.`;

    // Create intelligent user prompt that handles combined content sources
    let userPrompt = `Analyze the following creative brief content and extract project information:\n\n`;
    
    // Add the content with proper context
    userPrompt += `${contentToProcess}\n\n`;
    
    // Provide instructions based content structure with explicit budget guidance
    if (contentToProcess.includes('--- VISUAL DOCUMENT CONTENT ---')) {
      userPrompt += `\nINSTRUCTIONS: This content contains EMAIL BRIEF DETAILS (priority data) AND visual document content. 
      
      CRITICAL: Pay special attention to BUDGET information in the EMAIL BRIEF DETAILS section - this contains confirmed project budgets that must be extracted.
      
      Examples of budget extraction:
      - "Budget: $400K" = 400000 (single number for fixed budget)
      - "Budget: $400K for live action" = 400000 (single number)
      - "$200K-$300K budget" = {"min": 200000, "max": 300000} (range object only for ranges)
      
      Extract ALL project details from both sections, but prioritize structured data (budget, timeline, deliverables) from the EMAIL section over visual content.`;
    } else {
      userPrompt += `\nINSTRUCTIONS: Analyze the creative brief content above and extract all available project details. 
      
      BUDGET EXTRACTION CRITICAL: Extract budget as single number or range object. Examples:
      - "Budget: $400K" = 400000 (single number for fixed budget)
      - "Budget: $150k" = 150000 (single number)
      - "$200-300K range" = {"min": 200000, "max": 300000} (range object for ranges)`;
    }

    // Increase token budget for complex combined content
    const tokenBudget = contentToProcess.length > 5000 ? 25000 : 15000;
    console.log(`🔧 Setting token budget to ${tokenBudget} for content length: ${contentToProcess.length}`);
    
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
      max_completion_tokens: tokenBudget
    });

    const extractedData = JSON.parse(response.choices[0].message.content || '{}');

    // Log what the AI returns for document mode debugging
    console.log("📄 AI RAW RESPONSE documentMode:", extractedData.documentMode);
    console.log("🔍 AI RAW BUDGET RESPONSE:", extractedData.fields?.budget);
    console.log("🔗 AI RAW CREATIVE LINKS RESPONSE:", extractedData.fields?.creativeLinks);

    // === SECOND AI PASS: INTELLIGENT FIELD EXPANSION ===
    // Use extracted text to make educated guesses for missing or empty fields
    console.log("🔄 STARTING SECOND AI PASS for intelligent field expansion...");
    
    const enhanceWithIntelligentGuesses = async (extractedData: any, contentToProcess: string) => {
      const fields = extractedData.fields || {};
      
      // Count missing or low-confidence fields - be more aggressive about expansion
      const missingFields = Object.entries(fields).filter(([key, field]: [string, any]) => {
        return !field?.value || field.value === null || field.value === '' || 
               field?.confidence === 'low' || field?.confidenceScore < 0.5;
      });
      
      // Always try expansion if we have sparse content (to create "aha moments")
      const contentLength = contentToProcess.length;
      const shouldExpand = missingFields.length > 3 || contentLength < 200;
      
      console.log(`🎯 Field expansion analysis:`, {
        missingFieldsCount: missingFields.length,
        contentLength,
        shouldExpand,
        missingFieldNames: missingFields.map(([key]) => key)
      });
      
      if (shouldExpand) {
        // Get the specific missing fields to target the AI expansion
        const missingFieldNames = missingFields.map(([key]) => key);
        
        const expansionPrompt = `You are helping expand a sparse creative brief. Based on the content, make educated guesses for missing fields.

BRIEF CONTENT:
${contentToProcess}

Make intelligent guesses for these missing fields and return ONLY this JSON format:
{
  "enhancedFields": {
    "deliverables": { 
      "value": ["specific deliverable based on content"], 
      "confidence": "inferred", 
      "confidenceScore": 0.6,
      "reasoning": "why this deliverable makes sense"
    },
    "targetAudience": { 
      "value": "specific audience based on content", 
      "confidence": "inferred", 
      "confidenceScore": 0.5,
      "reasoning": "why this audience makes sense"
    },
    "campaignObjectives": { 
      "value": ["specific objective based on content"], 
      "confidence": "inferred", 
      "confidenceScore": 0.5,
      "reasoning": "why this objective makes sense"
    }
  }
}

Rules:
1. Only include fields you can reasonably guess from the content
2. Be specific and actionable (not generic)
3. Confidence scores 0.4-0.7 for guesses
4. Always include reasoning for each guess`;

        // Helper function to describe what each field should contain
        function getFieldDescription(fieldName: string): string {
          const descriptions = {
            title: "Project title or campaign name",
            description: "Short description of what this project is",
            briefSummary: "2-3 sentence summary of the creative idea and key insight",
            background: "Context, history, or client information",
            businessChallenge: "The commercial problem this work is trying to solve",
            campaignObjectives: "Array of 1-3 campaign objectives",
            deliverables: "Array of content outputs (e.g., ['2 x :30 TVCs', 'Social content'])",
            budget: "Budget range with min/max numbers",
            timeline: "Shoot dates, deadlines, or project timeline",
            location: "Where the shoot should happen",
            targetAudience: "Who the campaign is meant to reach",
            projectType: "Type of work (e.g., 'TV commercial', 'digital campaign')",
            keyInsights: "Cultural/market truths that justify the creative",
            creativeDirection: "Visual style, emotional tone, camera notes",
            campaignProposition: "1-2 sentence summary of the campaign's core message",
            toneAndManner: "Specific tone and emotional personality",
            notes: "Additional creative content, script examples, or unique elements"
          };
          return descriptions[fieldName] || "Relevant project information";
        }

        try {
          // Increase expansion token budget for complex content
          const expansionTokens = contentLength > 5000 ? 15000 : 10000;
          console.log(`🔧 Setting expansion token budget to ${expansionTokens} for content length: ${contentLength}`);
          
          // Check if this is a high-value brief that deserves multi-pass validation
          const isHighValueBrief = shouldUseMultiPassValidation(extractedData);
          if (isHighValueBrief) {
            console.log('💎 High-value brief detected - enabling multi-pass validation');
            extractedData = await performMultiPassValidation(extractedData, contentToProcess);
            
            // For high-value briefs, also generate enhanced portfolio analysis
            console.log('🎯 Generating portfolio-aware analysis for high-value brief...');
            extractedData = await enhanceWithPortfolioAnalysis(extractedData);
          }
          
          const expansionResponse = await openai.chat.completions.create({
            model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
            messages: [{ role: "user", content: expansionPrompt }],
            response_format: { type: "json_object" },
            temperature: 1,
            max_completion_tokens: expansionTokens
          });

          const expansionData = JSON.parse(expansionResponse.choices[0].message.content || '{}');
          console.log("🎯 AI EXPANSION completed, enhanced fields:", Object.keys(expansionData.enhancedFields || {}));

          // Merge enhanced fields back into extracted data
          const enhancedFields = expansionData.enhancedFields || {};
          Object.entries(enhancedFields).forEach(([fieldName, enhancedField]: [string, any]) => {
            if (extractedData.fields[fieldName]) {
              // Only replace if current field is actually missing or low confidence
              const currentField = extractedData.fields[fieldName];
              if (!currentField?.value || currentField.value === null || 
                  currentField?.confidence === 'low' || currentField?.confidenceScore < 0.3) {
                console.log(`✨ ENHANCING ${fieldName}: "${enhancedField?.value}" (${enhancedField?.confidence})`);
                extractedData.fields[fieldName] = enhancedField;
              }
            }
          });
          
          console.log("✅ INTELLIGENT FIELD EXPANSION completed");
          
        } catch (expansionError) {
          console.error("⚠️ Field expansion failed, continuing with original extraction:", expansionError.message);
        }
      } else {
        console.log("🎯 All fields have good confidence scores, skipping expansion");
      }
      
      return extractedData;
    };

    // Apply intelligent enhancement
    await enhanceWithIntelligentGuesses(extractedData, contentToProcess);

    // Transform budget to enhanced PRD v2.3 format if needed
    if (extractedData.fields?.budget?.value) {
      console.log("🔄 TRANSFORMING BUDGET TO ENHANCED PRD v2.3 FORMAT");
      const oldBudget = extractedData.fields.budget;
      
      let min, max;
      if (typeof oldBudget.value === 'number') {
        // Single budget value - use for both min and max
        min = max = oldBudget.value;
        console.log("📍 Single budget value detected:", oldBudget.value);
      } else if (oldBudget.value && typeof oldBudget.value === 'object') {
        // Budget range object
        min = oldBudget.value.min || 0;
        max = oldBudget.value.max || min;
        console.log("📍 Budget range detected:", { min, max });
      } else {
        min = max = 0;
        console.log("⚠️ Unexpected budget format:", oldBudget.value);
      }
      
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

    // 0. Apply intelligent timeline interpretation
    try {
      console.log("🔍 [TIMELINE-INTERPRETER] Starting intelligent date interpretation...");
      
      // Import and use the DateInterpreter
      const { DateInterpreter } = await import('../services/brief/dateInterpreter');
      const dateInterpreter = new DateInterpreter();
      
      // Extract reference date from email content if available
      let referenceDate;
      const emailContent = emailContext || '';
      if (emailContent) {
        const emailDateMatch = emailContent.match(/(?:on|date:)\s*([a-z]{3}\s+\d{1,2},?\s+\d{4})/i);
        if (emailDateMatch) {
          referenceDate = emailDateMatch[1];
          console.log(`🔍 [TIMELINE-INTERPRETER] Found email reference date: ${referenceDate}`);
        }
      }
      
      // Run timeline interpretation on combined content
      const timelineResult = await dateInterpreter.interpretTimeline(
        contentToProcess, 
        referenceDate
      );
      
      if (timelineResult.suggestions.length > 0) {
        console.log(`🔍 [TIMELINE-INTERPRETER] Generated ${timelineResult.suggestions.length} timeline suggestions`);
        
        // Enhance the timeline field with intelligent suggestions
        extractedData.fields.timeline = {
          value: {
            // Include original timeline data if exists
            ...((extractedData.fields.timeline as any)?.value || {}),
            
            // Add AI-interpreted suggestions
            suggestions: timelineResult.suggestions,
            
            // Add top-level start/end dates
            overallStart: timelineResult.top.start,
            overallEnd: timelineResult.top.end,
            
            // Keep raw mentions for reference
            rawMentions: timelineResult.rawMentions
          },
          confidence: "high",
          confidenceScore: 0.85,
          reasoning: `AI interpreted ${timelineResult.suggestions.length} timeline elements from natural language expressions`
        };
        
        console.log("🔍 [TIMELINE-INTERPRETER] Timeline field enhanced with intelligent date interpretation");
      } else {
        console.log("🔍 [TIMELINE-INTERPRETER] No timeline suggestions generated");
      }
      
    } catch (error) {
      console.error("🔍 [TIMELINE-INTERPRETER] Timeline interpretation failed:", error);
    }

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
    
    // CRITICAL: Fetch all needed data FIRST, then release DB connections before AI processing
    let allTags: any[] = [];
    let existingProjectData = null;
    
    try {
      console.log("🔍 [DB-PHASE-1] Fetching all required data before AI processing...");
      
      // Fetch tags - don't hold DB connection during AI processing
      allTags = await storage.dbWrapper.dbGuard(async () => {
        return await storage.getAllTags();
      });
      console.log(`🔍 [DB-PHASE-1] Successfully fetched ${allTags.length} tags`);
      
      // If updating existing project, fetch current data
      if (projectIdNum) {
        existingProjectData = await storage.dbWrapper.dbGuard(async () => {
          return await storage.getProject(projectIdNum);
        });
        console.log(`🔍 [DB-PHASE-1] Fetched existing project data for project ${projectIdNum}`);
      }
      
      console.log("✅ [DB-PHASE-1] All DB reads completed - DB connections released before AI processing");
      
    } catch (error) {
      console.error("❌ [DB-PHASE-1] Failed to fetch required data:", error);
      // Continue with fallback data rather than failing the entire extraction
      allTags = [];
      existingProjectData = null;
    }
    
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

    // CRITICAL: Store intel in project using separate DB connection (don't hold during AI processing)
    if (projectIdNum && projectIdNum > 0) {
      console.log("🔍 [DB-PHASE-2] Storing intel results in database...");
      
      await storage.dbWrapper.dbGuard(async () => {
        return await storage.updateProject(projectIdNum, {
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
      });
      
      console.log("✅ [DB-PHASE-2] Intel data stored successfully");
    }

    // Save uploaded documents to database and disk for thumbnail generation
    // CRITICAL FIX: Process files even without projectId for new projects
    console.log(`🔍 DEBUG - Files to process: ${files?.length || 0}, ProjectId: ${projectIdNum || 'none (new project)'}`);
    
    // Array to store uploaded file info for response
    const uploadedFilesInfo: any[] = [];

    if (files && files.length > 0) {
      const fs = await import('fs');
      const path = await import('path');
      
      for (const file of files) {
        try {
          console.log(`🔍 DEBUG - Processing file: ${file.originalname}, size: ${file.size}, type: ${file.mimetype}`);
          
          // Enhanced MIME type detection
          let detectedMimeType = file.mimetype;
          const fileExt = file.originalname.toLowerCase().split('.').pop();
          
          if (fileExt === 'pdf' && file.mimetype !== 'application/pdf') {
            console.log(`🔧 MIME Fix - Correcting ${file.mimetype} to application/pdf`);
            detectedMimeType = 'application/pdf';
          }
          
          // Create unique filename
          const timestamp = Date.now();
          const randomSuffix = Math.floor(Math.random() * 1000000);
          const fileExtension = path.extname(file.originalname);
          const uniqueFileName = `documents-${projectIdNum || 'temp'}-${timestamp}-${randomSuffix}${fileExtension}`;
          
          let documentUrl: string;
          let filePath: string;
          
          // Import Object Storage utilities
          const { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } = await import('../services/object-storage');
          
          // Use Object Storage in production
          if (isObjectStorageConfigured() && isProductionEnvironment()) {
            console.log(`☁️ [DOCUMENTS] Using Object Storage for document storage`);
            
            try {
              documentUrl = await uploadFileToStorage(uniqueFileName, file.buffer, detectedMimeType);
              filePath = documentUrl; // For thumbnail generation, use the cloud URL
              
              console.log(`✅ [OBJECT STORAGE] Document uploaded: ${documentUrl}`);
            } catch (storageError) {
              console.error(`❌ [OBJECT STORAGE] Upload failed:`, storageError);
              throw storageError;
            }
          } else {
            // Fallback to local storage
            filePath = path.join(process.cwd(), 'public/uploads', uniqueFileName);
            await fs.promises.writeFile(filePath, file.buffer);
            documentUrl = `/uploads/${uniqueFileName}`;
          }
          
          console.log(`💾 Document stored:`, { 
            url: documentUrl,
            size: file.size,
            bufferSize: file.buffer.length 
          });
          
          // Classify document type
          const classifyDocument = (filename: string) => {
            const lower = filename.toLowerCase();
            if (lower.includes('brief')) return 'brief';
            if (lower.includes('creative') || lower.includes('deck')) return 'creative_deck';
            if (lower.includes('calendar') || lower.includes('schedule')) return 'schedule';
            if (lower.includes('budget') || lower.includes('cost')) return 'budget';
            if (lower.includes('contract') || lower.includes('agreement')) return 'contract';
            return 'reference';
          };
          
          // Save document to database only if we have a valid projectId (edit mode)
          if (projectIdNum && projectIdNum > 0) {
            // Require authentication for document uploads
            if (!req.user?.id) {
              throw new Error('Authentication required for document upload');
            }
            
            await storage.createProjectDocument({
              projectId: projectIdNum,
              fileName: file.originalname,
              filePath: documentUrl,
              fileSize: file.size,
              fileType: detectedMimeType,
              documentType: classifyDocument(file.originalname),
              description: `Uploaded via AI Brief Analysis - ${classifyDocument(file.originalname)}`,
              uploadedBy: req.user.id,
              textContent: null,
            });
            console.log(`💾 Saved document to database: ${file.originalname} -> ${documentUrl}`);
          } else {
            console.log(`📋 Skipping database save - no valid projectId (create mode): ${file.originalname}`);
          }
          
          // Generate thumbnails for PDF files
          const isPDF = detectedMimeType === 'application/pdf' || 
                       file.originalname.toLowerCase().endsWith('.pdf');
          
          console.log(`🔍 PDF Detection Debug:`, {
            fileName: file.originalname,
            detectedMimeType,
            isPDF,
            filePath
          });
          
          if (isPDF && projectIdNum) {
            console.log(`🎨 Starting thumbnail generation for PDF: ${filePath} (projectId: ${projectIdNum})`);
            
            try {
              const assetWorker = await import('../services/brief/assetWorker');
              const result = await assetWorker.generateThumbnails({ 
                filePath, 
                fileName: uniqueFileName, 
                outputDir: 'public/uploads' 
              });
              console.log(`🎨 Thumbnail generation completed:`, result);
              
              if (result.thumbnailImageUrl && result.posterImageUrl) {
                console.log(`🔍 [DB-PHASE-3] Updating project ${projectIdNum} with thumbnails`);
                
                const updateResult = await storage.dbWrapper.dbGuard(async () => {
                  return await storage.updateProject(projectIdNum, {
                    thumbnailImageUrl: result.thumbnailImageUrl,
                    posterImageUrl: result.posterImageUrl,
                  });
                });
                
                if (updateResult) {
                  console.log(`✅ [DB-PHASE-3] Thumbnails saved successfully`);
                } else {
                  console.error(`❌ [DB-PHASE-3] Failed to save thumbnails`);
                }
              }
            } catch (thumbnailError) {
              console.error(`❌ Thumbnail generation failed:`, thumbnailError);
            }
          }
          
          // Store file info for response
          uploadedFilesInfo.push({
            originalName: file.originalname,
            tempUrl: documentUrl,
            size: file.size,
            type: detectedMimeType
          });
          
        } catch (fileError) {
          console.error(`❌ Error processing file ${file.originalname}:`, fileError);
        }
      }
    }

    // FINAL DEBUG - Check if we reach the response section
    console.log('🎯 REACHED FINAL RESPONSE SECTION - About to send response');
    console.log('🎯 Final extractedData keys:', Object.keys(extractedData));
    console.log('🎯 Final uploadedFilesInfo length:', uploadedFilesInfo.length);
    console.log('🎯 Final projectIdNum:', projectIdNum);

    // Return the extraction results
    console.log('🚀 SENDING RESPONSE TO FRONTEND:', {
      success: true,
      extractedDataKeys: Object.keys(extractedData),
      uploadedFilesCount: uploadedFilesInfo.length,
      projectId: projectIdNum
    });
    
    const responsePayload = {
      success: true,
      extractedData,
      intel,
      uploadedFiles: uploadedFilesInfo,
      projectId: projectIdNum
    };
    
    console.log('🎯 About to call res.status(200).json() with payload size:', JSON.stringify(responsePayload).length);
    
    return res.status(200).json(responsePayload);
  } catch (error) {
    console.error('❌ [BRIEF-EXTRACTION] Error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process brief extraction'
    });
  }
}
