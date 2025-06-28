import { SignatureRequestApi } from '@dropbox/sign';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set this to your Dropbox Sign API key from environment variables
const apiKey = process.env.DROPBOX_SIGN_API_KEY;

if (!apiKey) {
  console.error('DROPBOX_SIGN_API_KEY is not set in environment variables');
  process.exit(1);
}

const signatureClient = new SignatureRequestApi();
signatureClient.username = apiKey;

async function testDirectTextUpload() {
  try {
    console.log('Testing direct text upload...');
    
    const agreementText = `DISTINKT.CO TEST AGREEMENT
Last Updated: May 15, 2025
Version TEST

This is a test agreement to verify the Dropbox Sign API integration.
If you see this text in the Dropbox Sign dashboard, the text content upload is working correctly.

DIRECTOR:
[SIGNATURE]
Name: _________________________
Email: _________________________
Date: _________________________`;

    const sendRequest = {
      title: 'Distinkt.co Test Agreement',
      subject: 'TEST - Please sign this test agreement',
      message: 'This is a test signature request to verify our integration.',
      signers: [
        {
          emailAddress: 'test@example.com',
          name: 'Test Director',
        },
        {
          emailAddress: 'admin@example.com',
          name: 'Test Admin',
        },
      ],
      metadata: {
        clientId: `test-${new Date().toISOString()}`,
      },
      testMode: true,
      // Create a temporary file and use it
      file: fs.readFileSync(path.join(__dirname, '../public/agreements/agreement-v1.1.txt'))
    };

    console.log('Sending test signature request...');
    const result = await signatureClient.signatureRequestSend(sendRequest);
    
    console.log('Test successful!');
    console.log('Signature Request ID:', result.signatureRequest?.signatureRequestId);
    console.log('Signing URL:', result.signatureRequest?.signingUrl);
    
    return result;
  } catch (error) {
    console.error('Error in test:', error.message);
    if (error.response?.data) {
      console.error('API Error Details:', JSON.stringify(error.response.data, null, 2));
    }
    throw error;
  }
}

testDirectTextUpload()
  .then(() => console.log('Test completed successfully'))
  .catch(err => console.error('Test failed:', err));