import pdfParse from 'pdf-parse';
import fs from 'fs';

async function extractText() {
  try {
    // Use the most recent PDF file
    const pdfPath = 'uploads/project-documents/edcc9e37-f8e0-4412-87b2-38bd92bedd07.pdf';
    
    console.log('Reading PDF file...');
    const dataBuffer = fs.readFileSync(pdfPath);
    
    console.log('Extracting text...');
    const data = await pdfParse(dataBuffer);
    
    console.log(`\n=== EXTRACTED TEXT FROM YOUR PDF ===`);
    console.log(`File size: ${dataBuffer.length} bytes`);
    console.log(`Text length: ${data.text.length} characters`);
    console.log(`Number of pages: ${data.numpages}`);
    console.log(`\n=== FULL TEXT CONTENT ===\n`);
    console.log(data.text);
    console.log(`\n=== END OF EXTRACTED TEXT ===`);
    
  } catch (error) {
    console.error('Error extracting text:', error.message);
    
    // Try with a simpler approach using server's document processor
    console.log('\nTrying alternative extraction method...');
    try {
      const { processDocument } = await import('./server/services/documentProcessor.js');
      const result = await processDocument('uploads/project-documents/edcc9e37-f8e0-4412-87b2-38bd92bedd07.pdf');
      console.log('\n=== EXTRACTED TEXT (Alternative Method) ===\n');
      console.log(result.extractedText);
      console.log(`\nText length: ${result.extractedText.length} characters`);
    } catch (altError) {
      console.error('Alternative extraction failed:', altError.message);
    }
  }
}

extractText();