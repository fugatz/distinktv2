#!/usr/bin/env node

/**
 * Simple BoldSign API test using curl approach
 * Focus on getting embedded document URL with minimal complexity
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Environment variables
const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;
const BOLDSIGN_API_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com/v1';
const CREATOR_TEMPLATE_ID = 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3';

console.log('🔥 Testing BoldSign with simple curl approach...\n');

/**
 * Test 1: Get template details first to understand structure
 */
async function getTemplateDetails() {
  console.log('📋 Test 1: Getting template details...');
  
  const curlCommand = `curl -X GET "${BOLDSIGN_API_URL}/templates/${CREATOR_TEMPLATE_ID}" \
    -H "accept: application/json" \
    -H "X-API-KEY: ${BOLDSIGN_API_KEY}"`;
  
  try {
    const { stdout, stderr } = await execAsync(curlCommand);
    
    if (stderr) {
      console.log('STDERR:', stderr);
    }
    
    const response = JSON.parse(stdout);
    console.log('✅ Full Template Response:', JSON.stringify(response, null, 2));
    console.log('- Template Name:', response.templateName);
    console.log('- Status:', response.status);
    console.log('- Roles:', response.roles?.map(r => `${r.name} (${r.signerType})`).join(', '));
    console.log('- Form Fields Count:', response.formFields?.length || 0);
    
    return response;
  } catch (error) {
    console.error('❌ Failed to get template details:', error.message);
    return null;
  }
}

/**
 * Test 2: Create embedded document request with minimal data
 */
async function createEmbeddedDocument() {
  console.log('\n📋 Test 2: Creating embedded document with minimal payload...');
  
  // Minimal payload based on template structure
  const payload = {
    templateId: CREATOR_TEMPLATE_ID,
    title: "Creator Agreement - Test",
    message: "Please sign this creator agreement",
    roles: [
      {
        roleIndex: 1,
        signerName: "Test Creator",
        signerEmail: "test@example.com"
      },
      {
        roleIndex: 2,
        signerName: "Distinkt Agency",
        signerEmail: "enquiries@distinkt.co"
      }
    ],
    brandId: "",
    labels: [],
    disableEmails: false,
    disableSMS: false,
    autoDetectFields: false,
    enablePrintAndSign: false,
    autoReminders: false,
    reminderSettings: {
      enableAutoReminder: false
    }
  };
  
  const curlCommand = `curl -X POST "${BOLDSIGN_API_URL}/documents/createEmbeddedRequestUrl" \
    -H "accept: application/json" \
    -H "Content-Type: application/json" \
    -H "X-API-KEY: ${BOLDSIGN_API_KEY}" \
    -d '${JSON.stringify(payload)}'`;
  
  try {
    const { stdout, stderr } = await execAsync(curlCommand);
    
    if (stderr) {
      console.log('STDERR:', stderr);
    }
    
    const response = JSON.parse(stdout);
    
    if (response.errors) {
      console.error('❌ API Errors:', JSON.stringify(response.errors, null, 2));
      return null;
    }
    
    console.log('✅ Document Created Successfully!');
    console.log('- Document ID:', response.documentId);
    console.log('- Send URL:', response.sendUrl);
    console.log('- Embed URLs:', Object.keys(response.embeddedSigningUrls || {}));
    
    return response;
    
  } catch (error) {
    console.error('❌ Failed to create document:', error.message);
    if (error.stdout) {
      console.log('Response:', error.stdout);
    }
    return null;
  }
}

/**
 * Test 3: Try with different role structure
 */
async function createWithAlternativeRoles() {
  console.log('\n📋 Test 3: Trying alternative role structure...');
  
  const payload = {
    templateId: CREATOR_TEMPLATE_ID,
    title: "Creator Agreement - Alt Test",
    message: "Please sign this creator agreement",
    signers: [
      {
        name: "Test Creator",
        emailAddress: "test@example.com",
        signerRole: "Creator",
        roleIndex: 1
      },
      {
        name: "Distinkt Agency",
        emailAddress: "enquiries@distinkt.co", 
        signerRole: "Agency",
        roleIndex: 2
      }
    ]
  };
  
  const curlCommand = `curl -X POST "${BOLDSIGN_API_URL}/documents/createEmbeddedRequestUrl" \
    -H "accept: application/json" \
    -H "Content-Type: application/json" \
    -H "X-API-KEY: ${BOLDSIGN_API_KEY}" \
    -d '${JSON.stringify(payload)}'`;
  
  try {
    const { stdout, stderr } = await execAsync(curlCommand);
    
    if (stderr) {
      console.log('STDERR:', stderr);
    }
    
    const response = JSON.parse(stdout);
    
    if (response.errors) {
      console.error('❌ API Errors:', JSON.stringify(response.errors, null, 2));
      return null;
    }
    
    console.log('✅ Document Created with Alternative Structure!');
    console.log('- Document ID:', response.documentId);
    console.log('- Embed URLs Available:', Object.keys(response.embeddedSigningUrls || {}));
    
    return response;
    
  } catch (error) {
    console.error('❌ Failed with alternative structure:', error.message);
    return null;
  }
}

// Run all tests
async function runTests() {
  console.log('Testing BoldSign API with curl approach...\n');
  
  // Test 1: Get template details
  const templateDetails = await getTemplateDetails();
  
  if (!templateDetails) {
    console.log('❌ Cannot proceed without template details');
    return;
  }
  
  // Test 2: Create embedded document
  const result1 = await createEmbeddedDocument();
  
  // Test 3: Try alternative approach if first fails
  if (!result1) {
    await createWithAlternativeRoles();
  }
  
  console.log('\n🎯 Test Complete!');
}

runTests().catch(console.error);