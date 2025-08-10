import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } from '../object-storage.js';

// Import Canvas for both PDF rendering and document-style thumbnails
let createCanvas: any = null;
let NodeCanvasFactory: any = null;

try {
  const canvas = await import('canvas');
  createCanvas = canvas.createCanvas;
  
  // Node Canvas Factory for PDF.js rendering (when available)
  NodeCanvasFactory = class {
    create(width: number, height: number) {
      const canvas = createCanvas(width, height);
      const context = canvas.getContext('2d');
      return { canvas, context };
    }
    reset(canvasAndContext: any, width: number, height: number) {
      canvasAndContext.canvas.width = width;
      canvasAndContext.canvas.height = height;
    }
    destroy(canvasAndContext: any) {
      (canvasAndContext.canvas as any) = null;
      (canvasAndContext.context as any) = null;
    }
  };
  
  console.log('✅ Canvas and NodeCanvasFactory loaded successfully');
} catch (error) {
  console.error('❌ Canvas not available:', error);
}

// Asset worker implementation for real PDF page thumbnail generation
export async function generateThumbnails(options: {
  filePath: string;
  fileName: string;
  outputDir?: string;
}) {
  try {
    const { filePath, fileName, outputDir = 'public/uploads' } = options;
    
    console.log(`🎨 Generating thumbnails for: ${fileName}`);
    
    // Ensure output directory exists
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }
    
    // Generate filenames with timestamp
    const timestamp = Date.now();
    const baseFileName = fileName.replace(/\.[^/.]+$/, ''); // Remove extension
    const thumbnailFileName = `${baseFileName}_thumb_${timestamp}.jpg`;
    const posterFileName = `${baseFileName}_poster_${timestamp}.jpg`;
    
    // Detect file type and generate appropriate thumbnails
    const fileExtension = fileName.toLowerCase().split('.').pop();
    let thumbnailBuffer: Buffer;
    let posterBuffer: Buffer;
    let dominantColor = '#f0f0f5';
    
    if (fileExtension === 'pdf') {
      try {
        console.log(`🎨 Attempting real PDF page render for: ${fileName}`);
        // Try to generate real PDF page thumbnails first
        const pdfResult = await generateRealPDFThumbnails(filePath, fileName, {
          thumbnailWidth: 300,
          thumbnailHeight: 300,
          posterWidth: 800,
          posterHeight: 600
        });
        
        thumbnailBuffer = pdfResult.thumbnailBuffer;
        posterBuffer = pdfResult.posterBuffer;
        dominantColor = pdfResult.dominantColor;
        
        console.log(`✅ Real PDF page thumbnails extracted`);
      } catch (error) {
        console.error('❌ PDF render failed:', (error as Error).message);
        console.error('❌ PDF render error details:', error);
        
        // Check if PDF.js is properly loaded
        if (!pdfjsLib) {
          console.error('❌ PDF.js not loaded - check if pdfjs-dist package is installed');
        }
        if (!createCanvas) {
          console.error('❌ Canvas not available - check if canvas package is installed');
        }
        
        // Fallback to document-style thumbnails
        const pdfResult = await generateDocumentThumbnails(filePath, fileName, {
          thumbnailWidth: 300,
          thumbnailHeight: 300,
          posterWidth: 800,
          posterHeight: 600
        });
        
        thumbnailBuffer = pdfResult.thumbnailBuffer;
        posterBuffer = pdfResult.posterBuffer;
        dominantColor = pdfResult.dominantColor;
      }
    } else {
      // Create placeholder thumbnails for non-PDF files
      thumbnailBuffer = await sharp({
        create: {
          width: 300,
          height: 300,
          channels: 3,
          background: { r: 240, g: 240, b: 245 }
        }
      })
      .jpeg({ quality: 85 })
      .toBuffer();
      
      posterBuffer = await sharp({
        create: {
          width: 800,
          height: 600,
          channels: 3,
          background: { r: 245, g: 245, b: 250 }
        }
      })
      .jpeg({ quality: 90 })
      .toBuffer();
      
      console.log(`✅ Placeholder thumbnails created for ${fileExtension} file`);
    }
    
    // Save files with Object Storage support
    let thumbnailImageUrl: string;
    let posterImageUrl: string;
    let thumbnailPath: string;
    let posterPath: string;

    if (isObjectStorageConfigured() && isProductionEnvironment()) {
      console.log(`☁️ [THUMBNAILS] Using Object Storage for persistent thumbnails`);
      
      try {
        // Convert image buffers to base64 for Object Storage (same fix as PDFs)
        const thumbnailBase64 = thumbnailBuffer.toString('base64');
        const posterBase64 = posterBuffer.toString('base64');
        
        // Upload to Object Storage with base64 encoding
        thumbnailImageUrl = await uploadFileToStorage(thumbnailFileName, thumbnailBase64, 'image/jpeg');
        posterImageUrl = await uploadFileToStorage(posterFileName, posterBase64, 'image/jpeg');
        
        console.log(`✅ [OBJECT STORAGE] Thumbnails uploaded to cloud storage`);
        
        // Set paths to indicate cloud storage
        thumbnailPath = thumbnailImageUrl;
        posterPath = posterImageUrl;
      } catch (storageError) {
        console.error("❌ [OBJECT STORAGE] Failed to upload thumbnails, falling back to filesystem:", storageError);
        
        // Fallback to filesystem
        thumbnailPath = join(outputDir, thumbnailFileName);
        posterPath = join(outputDir, posterFileName);
        
        writeFileSync(thumbnailPath, thumbnailBuffer);
        writeFileSync(posterPath, posterBuffer);
        
        thumbnailImageUrl = `/uploads/${thumbnailFileName}`;
        posterImageUrl = `/uploads/${posterFileName}`;
      }
    } else {
      console.log(`📁 [THUMBNAILS] Using filesystem storage (development mode)`);
      
      // Save to filesystem
      thumbnailPath = join(outputDir, thumbnailFileName);
      posterPath = join(outputDir, posterFileName);
      
      writeFileSync(thumbnailPath, thumbnailBuffer);
      writeFileSync(posterPath, posterBuffer);
      
      thumbnailImageUrl = `/uploads/${thumbnailFileName}`;
      posterImageUrl = `/uploads/${posterFileName}`;
    }
    
    console.log(`✅ Thumbnails generated successfully:
      - Thumbnail: ${thumbnailImageUrl}
      - Poster: ${posterImageUrl}
      - Dominant Color: ${dominantColor}`);
    
    return {
      thumbnailImageUrl,
      posterImageUrl,
      assets: {
        thumbnailPath,
        posterPath,
        dominantColor,
        dimensions: {
          thumbnail: { width: 300, height: 300 },
          poster: { width: 800, height: 600 }
        }
      }
    };
    
  } catch (error) {
    console.error('❌ Thumbnail generation failed:', error);
    return {
      thumbnailImageUrl: null,
      posterImageUrl: null,
      assets: { error: error.message }
    };
  }
}

async function generateRealPDFThumbnails(filePath: string, fileName: string, dimensions: {
  thumbnailWidth: number;
  thumbnailHeight: number;
  posterWidth: number;
  posterHeight: number;
}) {
  try {
    console.log(`🎨 Attempting real PDF page render for: ${fileName}`);
    
    // Check if Canvas is available
    if (!createCanvas || !NodeCanvasFactory) {
      throw new Error('Canvas dependencies not available');
    }
    
    // Dynamic import of PDF.js legacy build for Node.js compatibility
    const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.mjs');
    console.log('✅ PDF.js legacy build dynamically imported:', !!pdfjs.getDocument);
    
    // Read PDF from disk as bytes
    const { readFileSync, existsSync } = await import('fs');
    if (!existsSync(filePath)) {
      throw new Error(`PDF file not found: ${filePath}`);
    }
    
    const fileBytes = readFileSync(filePath);
    if (!fileBytes || fileBytes.length === 0) {
      throw new Error(`PDF is empty: ${filePath}`);
    }
    
    console.log(`📄 PDF bytes loaded: ${fileBytes.length} bytes from ${filePath}`);
    
    // Convert Buffer to Uint8Array for PDF.js compatibility
    const uint8Array = new Uint8Array(fileBytes);
    
    // Load PDF document with disableWorker for Node.js compatibility
    const loadingTask = pdfjs.getDocument({ 
      data: uint8Array, 
      disableWorker: true  // Critical for Node.js
    });
    const pdf = await loadingTask.promise;
    
    // Get first page
    const page = await pdf.getPage(1);
    
    // Calculate scale for high quality rendering (target ~900px width)
    const viewport = page.getViewport({ scale: 1 });
    const scale = 900 / viewport.width;
    const scaledViewport = page.getViewport({ scale });
    
    // Create canvas for rendering
    const canvasFactory = new NodeCanvasFactory();
    const canvasAndContext = canvasFactory.create(
      Math.ceil(scaledViewport.width),
      Math.ceil(scaledViewport.height)
    );
    
    // Render PDF page to canvas
    await page.render({
      canvasContext: canvasAndContext.context,
      viewport: scaledViewport,
      canvasFactory
    }).promise;
    
    // Get raw image buffer from canvas
    const rawImageBuffer = canvasAndContext.canvas.toBuffer('image/png');
    
    // Generate thumbnail (300x300)
    const thumbnailBuffer = await sharp(rawImageBuffer)
      .resize(dimensions.thumbnailWidth, dimensions.thumbnailHeight, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255 }
      })
      .jpeg({ quality: 85 })
      .toBuffer();
    
    // Generate poster (800x600)
    const posterBuffer = await sharp(rawImageBuffer)
      .resize(dimensions.posterWidth, dimensions.posterHeight, {
        fit: 'contain', 
        background: { r: 255, g: 255, b: 255 }
      })
      .jpeg({ quality: 90 })
      .toBuffer();
    
    // Extract dominant color from the raw image
    const stats = await sharp(rawImageBuffer).resize(1, 1).raw().toBuffer();
    const dominantColor = `#${stats[0].toString(16).padStart(2, '0')}${stats[1].toString(16).padStart(2, '0')}${stats[2].toString(16).padStart(2, '0')}`;
    
    // Cleanup canvas resources
    canvasFactory.destroy(canvasAndContext);
    
    console.log('✅ Real PDF first page extracted successfully');
    
    return {
      thumbnailBuffer,
      posterBuffer,
      dominantColor
    };
    
  } catch (error) {
    console.error('❌ Real PDF thumbnail generation failed:', error);
    throw error;
  }
}

async function generateDocumentThumbnails(filePath: string, fileName: string, dimensions: {
  thumbnailWidth: number;
  thumbnailHeight: number;
  posterWidth: number;
  posterHeight: number;
}) {
  try {
    // Extract document metadata for creating representative thumbnails
    const fileBuffer = readFileSync(filePath);
    const fileSize = fileBuffer.length;
    const fileSizeKB = Math.round(fileSize / 1024);
    
    // Get PDF text content for analysis
    let textPreview = '';
    try {
      const pdfParse = (await import('pdf-parse')).default;
      const pdfData = await pdfParse(fileBuffer);
      textPreview = pdfData.text.slice(0, 200).trim();
    } catch (error) {
      console.log('PDF text extraction failed, using filename for preview');
      textPreview = fileName.replace(/\.[^/.]+$/, '');
    }
    
    // Create SVG-like document representation using Sharp
    const titleText = textPreview || fileName.replace(/\.[^/.]+$/, '');
    const displayTitle = titleText.length > 50 ? titleText.slice(0, 47) + '...' : titleText;
    
    // Generate document-style thumbnail with paper appearance
    const thumbnailSvg = `
      <svg width="${dimensions.thumbnailWidth}" height="${dimensions.thumbnailHeight}" xmlns="http://www.w3.org/2000/svg">
        <!-- Paper background with shadow -->
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="3" dy="6" stdDeviation="4" flood-opacity="0.25"/>
          </filter>
          <linearGradient id="paperGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#f8fafc;stop-opacity:1" />
          </linearGradient>
        </defs>
        
        <!-- Paper background -->
        <rect x="15" y="10" width="${dimensions.thumbnailWidth - 30}" height="${dimensions.thumbnailHeight - 20}" 
              fill="url(#paperGrad)" stroke="#e2e8f0" stroke-width="2" filter="url(#shadow)" rx="8"/>
        
        <!-- PDF icon indicator -->
        <rect x="25" y="20" width="35" height="40" fill="#dc2626" rx="3"/>
        <text x="42.5" y="45" font-family="Arial" font-size="12" fill="white" text-anchor="middle" font-weight="bold">PDF</text>
        
        <!-- Document title -->
        <text x="75" y="30" font-family="Arial" font-size="13" fill="#111827" font-weight="bold">
          ${displayTitle.split(' ').slice(0, 3).join(' ')}
        </text>
        <text x="75" y="50" font-family="Arial" font-size="13" fill="#111827" font-weight="bold">
          ${displayTitle.split(' ').slice(3, 6).join(' ')}
        </text>
        
        <!-- File info -->
        <text x="25" y="${dimensions.thumbnailHeight - 50}" font-family="Arial" font-size="10" fill="#6b7280">
          ${fileSizeKB}KB Document
        </text>
        
        <!-- Document lines representation -->
        <g opacity="0.4">
          <rect x="25" y="80" width="${dimensions.thumbnailWidth - 50}" height="3" fill="#d1d5db" rx="1"/>
          <rect x="25" y="90" width="${dimensions.thumbnailWidth - 70}" height="3" fill="#d1d5db" rx="1"/>
          <rect x="25" y="100" width="${dimensions.thumbnailWidth - 60}" height="3" fill="#d1d5db" rx="1"/>
          <rect x="25" y="110" width="${dimensions.thumbnailWidth - 80}" height="3" fill="#d1d5db" rx="1"/>
          <rect x="25" y="120" width="${dimensions.thumbnailWidth - 50}" height="3" fill="#d1d5db" rx="1"/>
        </g>
        
        <!-- Corner fold effect -->
        <polygon points="${dimensions.thumbnailWidth - 35},10 ${dimensions.thumbnailWidth - 15},10 ${dimensions.thumbnailWidth - 15},30" 
                 fill="#f1f5f9" stroke="#e2e8f0" stroke-width="1"/>
        <line x1="${dimensions.thumbnailWidth - 35}" y1="10" x2="${dimensions.thumbnailWidth - 35}" y2="30" 
              stroke="#e2e8f0" stroke-width="1"/>
        <line x1="${dimensions.thumbnailWidth - 35}" y1="30" x2="${dimensions.thumbnailWidth - 15}" y2="30" 
              stroke="#e2e8f0" stroke-width="1"/>
      </svg>
    `;
    
    // Generate larger poster version
    const posterSvg = `
      <svg width="${dimensions.posterWidth}" height="${dimensions.posterHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="3" dy="6" stdDeviation="5" flood-opacity="0.15"/>
          </filter>
        </defs>
        <rect x="40" y="30" width="${dimensions.posterWidth - 80}" height="${dimensions.posterHeight - 60}" 
              fill="white" stroke="#e2e8f0" stroke-width="2" filter="url(#shadow)" rx="8"/>
        
        <!-- PDF icon -->
        <rect x="60" y="50" width="50" height="60" fill="#ef4444" rx="4"/>
        <text x="85" y="85" font-family="Arial" font-size="16" fill="white" text-anchor="middle" font-weight="bold">PDF</text>
        
        <!-- Document content -->
        <text x="130" y="70" font-family="Arial" font-size="18" fill="#1f2937" font-weight="bold">
          ${displayTitle}
        </text>
        <text x="60" y="${dimensions.posterHeight - 60}" font-family="Arial" font-size="14" fill="#6b7280">
          Document • ${fileSizeKB}KB • ${new Date().toLocaleDateString()}
        </text>
      </svg>
    `;
    
    // Convert SVG to JPG using Sharp
    const thumbnailBuffer = await sharp(Buffer.from(thumbnailSvg))
      .jpeg({ quality: 85 })
      .toBuffer();
    
    const posterBuffer = await sharp(Buffer.from(posterSvg))
      .jpeg({ quality: 90 })
      .toBuffer();
    
    return {
      thumbnailBuffer,
      posterBuffer,
      dominantColor: '#ef4444' // Red color from PDF icon
    };
    
  } catch (error) {
    console.error('❌ Document thumbnail generation failed:', error);
    throw error;
  }
}