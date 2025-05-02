// A simple script to test the tag endpoints directly

const fetch = require('node-fetch');

async function testTagEndpoints() {
  try {
    // Replace with your actual directorId and tagId to test
    const directorId = 17;
    const tagId = 31; // Use one that was failing previously
    
    console.log(`Testing adding tag ${tagId} to director ${directorId}`);
    
    // First, we should be logged in as admin
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@distinkt.co',
        password: 'Cappikiwi69'  
      }),
      credentials: 'include'
    });
    
    if (!loginRes.ok) {
      throw new Error(`Login failed: ${loginRes.status} ${loginRes.statusText}`);
    }
    
    console.log('Logged in successfully');
    const cookies = loginRes.headers.get('set-cookie');
    
    // Now try to add the tag
    const addTagRes = await fetch(`http://localhost:5000/api/directors/${directorId}/tags`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': cookies 
      },
      body: JSON.stringify({ tagId }),
      credentials: 'include'
    });
    
    const addTagData = await addTagRes.json();
    
    console.log(`Add tag response: ${addTagRes.status} ${addTagRes.statusText}`);
    console.log('Response data:', addTagData);
    
  } catch (error) {
    console.error('Error testing tag endpoints:', error);
  }
}

testTagEndpoints();