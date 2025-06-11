const { storage } = require('./server/storage');
const boldsignController = require('./server/controllers/boldsign-fixed');

async function testBoldsignIntegration() {
  console.log('🔍 Testing Boldsign Integration...');
  
  try {
    // Test 1: Check if storage methods work
    console.log('1. Testing storage methods...');
    
    // Test creating a signature request
    const testSignatureData = {
      documentId: 'test-doc-' + Date.now(),
      userId: 1,
      userType: 'client',
      status: 'created',
      embeddedSigningUrl: 'https://app.boldsign.com/embed/test'
    };
    
    const signatureRequest = await storage.createSignatureRequest(testSignatureData);
    console.log('✅ Created signature request:', signatureRequest);
    
    // Test getting the signature request
    const retrievedRequest = await storage.getSignatureRequestByDocumentId(testSignatureData.documentId);
    console.log('✅ Retrieved signature request:', retrievedRequest);
    
    // Test updating the signature request
    const updateResult = await storage.updateSignatureRequest(
      testSignatureData.documentId, 
      { status: 'sent' }
    );
    console.log('✅ Updated signature request:', updateResult);
    
    // Test 2: Check Boldsign service configuration
    console.log('\n2. Testing Boldsign service configuration...');
    
    const { isBoldsignConfigured } = require('./server/services/boldsign-complete');
    const isConfigured = isBoldsignConfigured();
    console.log('✅ Boldsign configured:', isConfigured);
    
    if (!isConfigured) {
      console.log('⚠️  BOLDSIGN_API_KEY environment variable not set');
      console.log('   The service will return appropriate error messages for users');
    }
    
    // Test 3: Test controller health check endpoint
    console.log('\n3. Testing controller health check...');
    
    const mockReq = {};
    const mockRes = {
      status: (code) => ({
        json: (data) => {
          console.log('✅ Health check response:', { status: code, data });
          return { status: code, data };
        }
      })
    };
    
    await boldsignController.checkServiceHealth(mockReq, mockRes, () => {});
    
    console.log('\n🎉 Boldsign integration test completed successfully!');
    console.log('\nAvailable API endpoints:');
    console.log('  POST /api/boldsign/create - Create signature request');
    console.log('  GET  /api/boldsign/status/:documentId - Get signature status');
    console.log('  POST /api/boldsign/refresh/:documentId - Refresh signing URL');
    console.log('  GET  /api/boldsign/download/:documentId - Download signed document');
    console.log('  DELETE /api/boldsign/cancel/:documentId - Cancel signature request');
    console.log('  POST /api/boldsign/webhook - Handle Boldsign webhooks');
    console.log('  GET  /api/boldsign/health - Check service health');
    
  } catch (error) {
    console.error('❌ Boldsign integration test failed:', error);
    process.exit(1);
  }
}

// Only run if this file is executed directly
if (require.main === module) {
  testBoldsignIntegration().then(() => {
    console.log('\n✅ Test completed. Integration is ready for use.');
    process.exit(0);
  }).catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
}

module.exports = { testBoldsignIntegration };