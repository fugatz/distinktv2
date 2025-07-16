// Test script to verify photographer profile edit functionality
const axios = require('axios');

async function testPhotographerProfileEdit() {
  console.log('🧪 Testing photographer profile edit functionality...');
  
  // First, let's test the GET endpoint to see if it works
  try {
    const response = await axios.get('http://localhost:5000/api/photographer/profile/current', {
      headers: {
        'Cookie': 'connect.sid=s%3AVjPpCnJcItxGeAqGa0yCKGooMt2xiP-3.WLhvPKJqKOBnrTrJnN8oGZ8j8VQI8SRlnvNfFMVTq2o'
      }
    });
    
    console.log('✅ GET /api/photographer/profile/current successful:');
    console.log('Response:', response.data);
    
    // Now test the PATCH endpoint
    const updateData = {
      bio: 'Updated war photographer with lots of experience on location',
      location: 'Los Angeles, CA'
    };
    
    const updateResponse = await axios.patch('http://localhost:5000/api/photographer/profile/current', updateData, {
      headers: {
        'Cookie': 'connect.sid=s%3AVjPpCnJcItxGeAqGa0yCKGooMt2xiP-3.WLhvPKJqKOBnrTrJnN8oGZ8j8VQI8SRlnvNfFMVTq2o',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ PATCH /api/photographer/profile/current successful:');
    console.log('Response:', updateResponse.data);
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testPhotographerProfileEdit();