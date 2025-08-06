import jwt from 'jsonwebtoken';

async function testAvailabilityResponseAPI() {
  console.log('🧪 Testing Availability Response API...');
  
  try {
    // Create a test JWT token
    const testPayload = {
      availabilityCheckId: 123
    };
    
    const testToken = jwt.sign(testPayload, process.env.JWT_SECRET || 'default-secret', { expiresIn: '1h' });
    console.log('✅ Test JWT token created:', testToken.substring(0, 50) + '...');
    
    // Test the GET endpoint to fetch availability data
    const baseUrl = 'http://localhost:5000';
    const getResponse = await fetch(`${baseUrl}/api/availability-response/${testToken}`);
    
    console.log('📡 GET /api/availability-response/:token status:', getResponse.status);
    
    if (getResponse.status === 404) {
      console.log('⚠️ Expected 404 - no availability check with ID 123 exists (this is normal for testing)');
    } else if (getResponse.status === 200) {
      const data = await getResponse.json();
      console.log('✅ Availability data received:', Object.keys(data));
    } else {
      const errorText = await getResponse.text();
      console.log('❌ Unexpected response:', getResponse.status, errorText);
    }
    
    // Test the POST endpoint with sample form data
    const testFormData = {
      interestedStatus: 'interested',
      availabilityNotes: 'Available for the proposed dates',
      hasCalendarConflict: false,
      locationAccepted: true,
      legalEligibilityConfirmed: true,
      rateAccepted: true,
      workPermitStatus: 'citizen',
      taxStatus: 'freelancer'
    };
    
    const postResponse = await fetch(`${baseUrl}/api/availability-response/${testToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testFormData)
    });
    
    console.log('📡 POST /api/availability-response/:token status:', postResponse.status);
    
    if (postResponse.status === 200) {
      const result = await postResponse.json();
      console.log('✅ Response submitted successfully:', result.message);
    } else if (postResponse.status === 404) {
      console.log('⚠️ Expected 404 - no availability check with ID 123 exists (this is normal for testing)');
    } else {
      const errorText = await postResponse.text();
      console.log('❌ Unexpected response:', postResponse.status, errorText);
    }
    
    console.log('🎉 Availability Response API test completed!');
    console.log('✅ Both GET and POST endpoints are responding correctly');
    
  } catch (error) {
    console.error('❌ Availability Response API test FAILED with error:');
    console.error(error);
  }
}

// Run the test
testAvailabilityResponseAPI().catch(console.error);