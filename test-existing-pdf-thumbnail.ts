import { promises as fs } from 'fs';
import path from 'path';

async function testExistingPDFThumbnail() {
  console.log('🧪 Testing thumbnail generation for existing PDF...');
  
  try {
    // Import the thumbnail generation function
    const { generateThumbnails } = await import('./server/services/brief/assetWorker');
    
    // Test with the uploaded PDF - we need to find the actual file
    // The file path in database is /uploads/73, let's check if it exists
    const uploadPaths = [
      'public/uploads/73',
      'uploads/73', 
      'public/uploads/73.pdf'
    ];
    
    let existingFile = null;
    for (const checkPath of uploadPaths) {
      try {
        const stats = await fs.stat(checkPath);
        if (stats.isFile()) {
          existingFile = checkPath;
          console.log(`✅ Found uploaded file at: ${checkPath}`);
          break;
        }
      } catch (e) {
        // File doesn't exist at this path
      }
    }
    
    if (!existingFile) {
      console.log('❌ Could not find the uploaded PDF file');
      console.log('📁 Checking uploads directory contents...');
      
      try {
        const uploadsContents = await fs.readdir('public/uploads');
        console.log('Files in public/uploads:', uploadsContents.slice(0, 10));
      } catch (e) {
        console.log('Could not read uploads directory');
      }
      
      return;
    }
    
    // Generate thumbnails for the existing file
    console.log(`🎨 Generating thumbnails for: ${existingFile}`);
    
    const result = await generateThumbnails({
      filePath: existingFile,
      fileName: 'Director Deck - Inspire Sleep_Brand Campaign v01 (3).pdf',
      outputDir: 'public/uploads'
    });
    
    console.log('✅ Thumbnail generation result:', result);
    
    if (result.thumbnailImageUrl && result.posterImageUrl) {
      console.log('🎯 SUCCESS: Thumbnails generated successfully!');
      console.log(`   Thumbnail: ${result.thumbnailImageUrl}`);
      console.log(`   Poster: ${result.posterImageUrl}`);
      
      // Test updating the project with these thumbnails
      console.log('📝 Testing project update with thumbnails...');
      
    } else {
      console.log('❌ Thumbnail generation returned null URLs');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testExistingPDFThumbnail();