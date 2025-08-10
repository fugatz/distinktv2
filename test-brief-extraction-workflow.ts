import { promises as fs } from 'fs';
import path from 'path';

async function testBriefExtractionWorkflow() {
  console.log('🧪 Testing Brief Extraction Workflow with Existing PDF...');
  
  try {
    // Check if the test PDF exists
    const testPdfPath = 'test-brief.pdf';
    
    try {
      await fs.access(testPdfPath);
      console.log(`✅ Found test PDF: ${testPdfPath}`);
    } catch {
      console.log(`❌ Test PDF not found at: ${testPdfPath}`);
      return;
    }
    
    // Read the test PDF
    const pdfBuffer = await fs.readFile(testPdfPath);
    console.log(`📄 PDF buffer size: ${pdfBuffer.length} bytes`);
    
    // Test PDF parsing (same as brief extraction)
    try {
      const pdfParse = (await import('pdf-parse')).default;
      const pdfData = await pdfParse(pdfBuffer);
      console.log(`📝 PDF text extracted: ${pdfData.text.length} characters`);
      console.log(`📝 First 200 characters: ${pdfData.text.substring(0, 200)}`);
    } catch (pdfError) {
      console.log(`❌ PDF parsing failed: ${pdfError.message}`);
    }
    
    // Test thumbnail generation with the PDF buffer
    console.log('🎨 Testing thumbnail generation...');
    try {
      const { generateThumbnails } = await import('./server/services/brief/assetWorker');
      
      // Create a temporary file for thumbnail generation
      const tempPath = 'temp-test.pdf';
      await fs.writeFile(tempPath, pdfBuffer);
      
      const result = await generateThumbnails({
        filePath: tempPath,
        fileName: 'test-brief.pdf',
        outputDir: 'public/uploads'
      });
      
      console.log('✅ Thumbnail generation result:', result);
      
      // Clean up temp file
      await fs.unlink(tempPath);
      
    } catch (thumbError) {
      console.log(`❌ Thumbnail generation failed: ${thumbError.message}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testBriefExtractionWorkflow();