import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import FormData from 'form-data';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get API key from environment variables
const apiKey = process.env.DROPBOX_SIGN_API_KEY;

if (!apiKey) {
  console.error('DROPBOX_SIGN_API_KEY is not set in environment variables');
  process.exit(1);
}

async function testSignatureRequestWithFormData() {
  try {
    console.log('Testing direct file upload with form data...');
    
    // Path to our agreement file
    const filePath = path.join(__dirname, '../public/agreements/agreement-v1.1.txt');
    
    // Create a FormData instance
    const formData = new FormData();
    
    // Add required fields
    formData.append('title', 'Distinkt.co Test Agreement');
    formData.append('subject', 'TEST - Please sign this test agreement');
    formData.append('message', 'This is a test signature request to verify our integration.');
    formData.append('test_mode', 'true');
    
    // Add signers info
    formData.append('signers[0][name]', 'Test Director');
    formData.append('signers[0][email_address]', 'test@example.com');
    formData.append('signers[1][name]', 'Test Admin');
    formData.append('signers[1][email_address]', 'admin@example.com');
    
    // Add metadata
    formData.append('metadata[clientId]', `test-${new Date().toISOString()}`);
    
    // Add the file
    formData.append('file', fs.createReadStream(filePath));
    
    console.log('Sending signature request with file...');
    
    // Make the API request
    const response = await axios.post(
      'https://api.hellosign.com/v3/signature_request/send',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Basic ${Buffer.from(apiKey + ':').toString('base64')}`,
        },
      }
    );
    
    console.log('Test successful!');
    console.log('API Response:', JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.error('Error in test:', error.message);
    if (error.response?.data) {
      console.error('API Error Details:', JSON.stringify(error.response.data, null, 2));
    }
    throw error;
  }
}

testSignatureRequestWithFormData()
  .then(() => console.log('Test completed successfully'))
  .catch(err => console.error('Test failed:', err));