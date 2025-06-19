// Direct test of BoldSign SDK
import { DocumentApi } from 'boldsign';

async function testBoldSignSDKDirect() {
  console.log('Testing BoldSign SDK Direct Connection');
  
  try {
    const documentApi = new DocumentApi();
    documentApi.setApiKey(process.env.BOLDSIGN_API_KEY);
    
    const documentId = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID; // d7e53a2e-659c-416b-80e9-ef6c7d7e97e3
    const signerEmail = "admin@distinkt.co";
    
    console.log('Document ID:', documentId);
    console.log('Signer Email:', signerEmail);
    console.log('API Key Set:', !!process.env.BOLDSIGN_API_KEY);
    
    const embeddedSigningLink = await documentApi.getEmbeddedSignLink(documentId, signerEmail);
    
    console.log('SUCCESS: BoldSign SDK Working');
    console.log('Embedded Signing Link Type:', typeof embeddedSigningLink);
    console.log('Embedded Signing Link:', embeddedSigningLink);
    
    return true;
    
  } catch (error) {
    console.error('BoldSign SDK Test Failed:', error.message);
    console.error('Error Details:', error);
    return false;
  }
}

testBoldSignSDKDirect();