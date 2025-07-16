import { agreementVersionChecker } from './server/services/agreement-version-checker.js';

async function testBoldSignAPI() {
  console.log('🔍 Testing BoldSign API integration...');
  
  try {
    // Test with gibbin@gmail.com (user 24, director profile 17)
    const userEmail = 'gibbin@gmail.com';
    const templateId = process.env.BOLDSIGN_TALENT_TEMPLATE_ID || '6225f0b2-01c8-45a0-9721-4165cc700011';
    
    console.log(`Testing with email: ${userEmail}`);
    console.log(`Template ID: ${templateId}`);
    
    const result = await agreementVersionChecker.checkAgreementVersionStatus('director', 17);
    
    console.log('✅ BoldSign API Result:', JSON.stringify(result, null, 2));
    
    // Test the BoldSign version checker directly
    const { boldSignVersionChecker } = await import('./server/services/boldsign-version-checker.js');
    const versionResult = await boldSignVersionChecker.hasSignedLatestVersion(userEmail, templateId);
    
    console.log('✅ Direct BoldSign Version Check:', JSON.stringify(versionResult, null, 2));
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testBoldSignAPI();