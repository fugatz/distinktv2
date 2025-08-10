#!/usr/bin/env tsx

// Test script to verify the document processing after project creation

import fs from 'fs';
import path from 'path';

async function testDocumentProcessing() {
  const baseUrl = 'http://localhost:5000';
  
  // First, login as a client
  console.log('1. Logging in as client...');
  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: 'enquiries@distinkt.co',
      password: 'password123'
    }),
    credentials: 'include'
  });
  
  if (!loginResponse.ok) {
    console.error('Login failed:', await loginResponse.text());
    return;
  }
  
  const cookies = loginResponse.headers.get('set-cookie');
  console.log('✅ Login successful');
  
  // Test the process-documents endpoint with mock data
  console.log('\n2. Testing process-documents endpoint...');
  
  const testData = {
    projectId: 999, // Test project ID
    uploadedFiles: [
      {
        originalname: 'test-brief.pdf',
        filename: 'temp_1234567890_test-brief.pdf',
        path: '/tmp/temp_1234567890_test-brief.pdf',
        mimetype: 'application/pdf',
        size: 123456
      }
    ]
  };
  
  const processResponse = await fetch(`${baseUrl}/api/projects/process-documents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookies || ''
    },
    body: JSON.stringify(testData)
  });
  
  if (!processResponse.ok) {
    console.error('Process documents failed:', processResponse.status, await processResponse.text());
    return;
  }
  
  const result = await processResponse.json();
  console.log('✅ Process documents response:', JSON.stringify(result, null, 2));
}

// Run the test
testDocumentProcessing().catch(console.error);