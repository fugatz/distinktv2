import { createAndGetEmbeddedSignLink } from './server/services/boldsign-embedded.js';

async function testBoldSignFlow() {
  console.log('🧪 Testing BoldSign Embedded Iframe Flow');
  console.log('========================================');
  
  try {
    const result = await createAndGetEmbeddedSignLink({
      templateId: process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      signerName: 'Test Director',
      signerEmail: 'test@example.com',
      signerRole: 'Talent',
      redirectUrl: 'https://distinkt.co/agreement-complete'
    });
    
    console.log('✅ BoldSign Flow Result:', result);
    
    if (result.success && result.sendUrl) {
      console.log('🎉 SUCCESS: Embedded iframe URL ready');
      console.log('📋 Document ID:', result.documentId);
      console.log('🔗 Signing URL:', result.sendUrl.substring(0, 100) + '...');
    } else {
      console.log('❌ FAILED:', result.error);
    }
    
  } catch (error) {
    console.log('💥 ERROR:', error.message);
  }
}

testBoldSignFlow();