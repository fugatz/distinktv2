import fetch from 'node-fetch';

async function testCreatorRegistration() {
  try {
    // First, delete any existing user
    console.log('Deleting existing user...');
    const deleteResponse = await fetch('http://localhost:5000/api/admin/delete-user-by-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'gibbin@somethingmassive.com'
      })
    });

    console.log('Delete response:', deleteResponse.status);

    // Test the complete registration flow - match frontend format
    const registrationData = {
      email: 'gibbin@somethingmassive.com',
      password: 'Cappikiwi69',
      name: 'Chris Gibbin',
      role: 'creator',
      displayName: '10zzzburn',
      bio: 'barking dog and crows',
      location: 'Los Angeles',
      website: 'https://somethingmassive.com',
      primaryPlatform: 'instagram',
      experienceLevel: 'mega',
      contentNiches: ['Beauty & Skincare', 'Travel & Adventure', 'Gaming'],
      followersCount: 9999,
      averageViews: 999, 
      collaborationRate: 9999,
      availableForWork: true
    };

    console.log('Testing creator registration with real BoldSign integration...');
    const response = await fetch('http://localhost:5000/api/creators/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(registrationData)
    });

    const result = await response.json();
    console.log('Registration response:', response.status, result);

    if (response.ok && result.user) {
      console.log('✅ Registration successful! User ID:', result.user.id);
      
      // Now test BoldSign agreement creation
      console.log('Testing BoldSign agreement creation...');
      const agreementResponse = await fetch('http://localhost:5000/api/boldsign/creator-agreement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: result.user.name,
          email: result.user.email
        })
      });

      const agreementResult = await agreementResponse.json();
      console.log('Agreement response:', agreementResponse.status, agreementResult);

      if (agreementResponse.ok && agreementResult.success) {
        console.log('✅ BoldSign integration working!');
        console.log('Document ID:', agreementResult.documentId);
        console.log('Embedded signing URL available:', !!agreementResult.embeddedSigningUrl);
      } else {
        console.log('❌ BoldSign integration failed:', agreementResult.message);
        console.log('Error details:', agreementResult.error);
      }
    } else {
      console.log('❌ Registration failed:', result.message);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testCreatorRegistration();