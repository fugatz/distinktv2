// Simple test script to verify OneSignal integration
const BASE_URL = 'http://localhost:5000';

async function testOneSignalEndpoints() {
  console.log('🧪 Testing OneSignal Integration...\n');
  
  // Test notification status endpoint
  console.log('1. Testing notification status...');
  try {
    const response = await fetch(`${BASE_URL}/api/notifications/status`, {
      method: 'GET',
      credentials: 'include'
    });
    const data = await response.json();
    console.log(`✅ Status: ${response.status}`, data);
  } catch (error) {
    console.log(`❌ Status check failed:`, error.message);
  }
  
  // Test OneSignal service configuration
  console.log('\n2. Testing OneSignal configuration...');
  const hasAppId = process.env.ONESIGNAL_APP_ID ? '✅' : '❌';
  const hasRestApiKey = process.env.ONESIGNAL_REST_API_KEY ? '✅' : '❌';
  console.log(`   App ID: ${hasAppId}`);
  console.log(`   REST API Key: ${hasRestApiKey}`);
  
  // Test notification sending (requires authentication)
  console.log('\n3. Testing notification send...');
  try {
    const testPayload = {
      title: 'OneSignal Test',
      message: 'This is a test notification to verify integration',
      url: '/dashboard'
    };
    
    const response = await fetch(`${BASE_URL}/api/notifications/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(testPayload)
    });
    
    if (response.status === 401) {
      console.log('⚠️  Authentication required for notification testing');
    } else {
      const data = await response.json();
      console.log(`Status: ${response.status}`, data);
    }
  } catch (error) {
    console.log(`❌ Notification test failed:`, error.message);
  }
  
  console.log('\n✨ OneSignal test completed!');
}

// Run the tests
testOneSignalEndpoints().catch(console.error);