import { DocumentApi, Configuration } from 'boldsign';

async function testMinimalBoldsign() {
  try {
    console.log('🔧 Testing minimal Boldsign document creation...');
    
    const config = new Configuration({
      apiKey: process.env.BOLDSIGN_API_KEY,
      basePath: 'https://api.boldsign.com'
    });
    
    const documentApi = new DocumentApi(config);
    
    // Create a simple PDF content (minimal valid PDF)
    const minimalPDF = Buffer.from(`%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
100 700 Td
(Test Document) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000203 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
295
%%EOF`);

    // Test 1: Using base64 string
    console.log('\n📝 Test 1: Base64 string format...');
    try {
      const request1 = {
        documentName: 'Test Document Base64',
        message: 'Please sign this test document',
        recipients: [{
          recipientName: 'Test User',
          recipientEmail: 'test@example.com',
          role: 'Signer',
          enableEmbeddedSigning: true
        }],
        files: [{
          fileName: 'test.pdf',
          fileData: minimalPDF.toString('base64')
        }]
      };
      
      const result1 = await documentApi.sendDocument(request1);
      console.log('✅ Base64 string worked:', result1.documentId);
      
    } catch (error) {
      console.log('❌ Base64 string failed:', error.message);
    }

    // Test 2: Using Buffer directly
    console.log('\n📝 Test 2: Buffer format...');
    try {
      const request2 = {
        documentName: 'Test Document Buffer',
        message: 'Please sign this test document',
        recipients: [{
          recipientName: 'Test User',
          recipientEmail: 'test@example.com',
          role: 'Signer',
          enableEmbeddedSigning: true
        }],
        files: [{
          fileName: 'test.pdf',
          fileData: minimalPDF
        }]
      };
      
      const result2 = await documentApi.sendDocument(request2);
      console.log('✅ Buffer worked:', result2.documentId);
      
    } catch (error) {
      console.log('❌ Buffer failed:', error.message);
    }

    // Test 3: Using File-like object
    console.log('\n📝 Test 3: File-like object format...');
    try {
      const fileObject = {
        name: 'test.pdf',
        size: minimalPDF.length,
        type: 'application/pdf',
        stream: () => minimalPDF
      };
      
      const request3 = {
        documentName: 'Test Document File',
        message: 'Please sign this test document',
        recipients: [{
          recipientName: 'Test User',
          recipientEmail: 'test@example.com',
          role: 'Signer',
          enableEmbeddedSigning: true
        }],
        files: [{
          fileName: 'test.pdf',
          fileData: fileObject
        }]
      };
      
      const result3 = await documentApi.sendDocument(request3);
      console.log('✅ File object worked:', result3.documentId);
      
    } catch (error) {
      console.log('❌ File object failed:', error.message);
    }

  } catch (error) {
    console.error('💥 Test failed:', error.message);
  }
}

testMinimalBoldsign();