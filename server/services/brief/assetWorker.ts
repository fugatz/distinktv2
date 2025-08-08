import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { createCanvas, loadImage } from 'canvas';
import * as pdfjs from 'pdfjs-dist';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = 'pdfjs-dist/build/pdf.worker.js';

// Asset worker implementation for thumbnail generation with real PDF processing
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
    const thumbnailFileName = `${baseFileName}_thumb_${timestamp}.png`;
    const posterFileName = `${baseFileName}_poster_${timestamp}.png`;
    
    // Detect file type and generate appropriate thumbnails
    const fileExtension = fileName.toLowerCase().split('.').pop();
    let thumbnailBuffer: Buffer;
    let posterBuffer: Buffer;
    let dominantColor = '#f0f0f5';
    
    if (fileExtension === 'pdf') {
      // Generate real PDF thumbnails
      const pdfResult = await generatePDFThumbnails(filePath, {
        thumbnailWidth: 300,
        thumbnailHeight: 300,
        posterWidth: 800,
        posterHeight: 600
      });
      
      thumbnailBuffer = pdfResult.thumbnailBuffer;
      posterBuffer = pdfResult.posterBuffer;
      dominantColor = pdfResult.dominantColor;
      
      console.log(`✅ PDF thumbnails extracted from first page`);
    } else {
      // Create placeholder thumbnails for non-PDF files
      thumbnailBuffer = await sharp({
        create: {
          width: 300,
          height: 300,
          channels: 4,
          background: { r: 240, g: 240, b: 245, alpha: 1 }
        }
      })
      .png({ quality: 85, compressionLevel: 9 })
      .toBuffer();
      
      posterBuffer = await sharp({
        create: {
          width: 800,
          height: 600,
          channels: 4,
          background: { r: 245, g: 245, b: 250, alpha: 1 }
        }
      })
      .png({ quality: 90, compressionLevel: 8 })
      .toBuffer();
      
      console.log(`✅ Placeholder thumbnails created for ${fileExtension} file`);
    }
    
    // Save files
    const thumbnailPath = join(outputDir, thumbnailFileName);
    const posterPath = join(outputDir, posterFileName);
    
    writeFileSync(thumbnailPath, thumbnailBuffer);
    writeFileSync(posterPath, posterBuffer);
    
    // Generate URLs (relative to public directory)
    const thumbnailImageUrl = `/uploads/${thumbnailFileName}`;
    const posterImageUrl = `/uploads/${posterFileName}`;
    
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

async function generatePDFThumbnails(filePath: string, dimensions: {
  thumbnailWidth: number;
  thumbnailHeight: number;
  posterWidth: number;
  posterHeight: number;
}) {
  try {
    // Read PDF file
    const fileBuffer = readFileSync(filePath);
    
    // Load PDF document
    const loadingTask = pdfjs.getDocument({ data: fileBuffer });
    const pdfDoc = await loadingTask.promise;
    
    // Get first page for thumbnail
    const page = await pdfDoc.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 }); // High resolution for quality
    
    // Create canvas for rendering
    const canvas = createCanvas(viewport.width, viewport.height);
    const context = canvas.getContext('2d');
    
    // Render PDF page to canvas
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
      canvas: canvas, // Add canvas property for pdfjs-dist compatibility
    };
    
    await page.render(renderContext).promise;
    
    // Convert canvas to buffer
    const canvasBuffer = canvas.toBuffer('image/png');
    
    // Generate thumbnail (300x300)
    const thumbnailBuffer = await sharp(canvasBuffer)
      .resize(dimensions.thumbnailWidth, dimensions.thumbnailHeight, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 1 }
      })
      .png({ quality: 85, compressionLevel: 9 })
      .toBuffer();
    
    // Generate poster (800x600)
    const posterBuffer = await sharp(canvasBuffer)
      .resize(dimensions.posterWidth, dimensions.posterHeight, {
        fit: 'contain', 
        background: { r: 255, g: 255, b: 255, alpha: 1 }
      })
      .png({ quality: 90, compressionLevel: 8 })
      .toBuffer();
    
    // Extract dominant color using Sharp
    const stats = await sharp(canvasBuffer).resize(1, 1).raw().toBuffer();
    const dominantColor = `#${stats[0].toString(16).padStart(2, '0')}${stats[1].toString(16).padStart(2, '0')}${stats[2].toString(16).padStart(2, '0')}`;
    
    return {
      thumbnailBuffer,
      posterBuffer,
      dominantColor
    };
    
  } catch (error) {
    console.error('❌ PDF thumbnail generation failed:', error);
    throw error;
  }
}