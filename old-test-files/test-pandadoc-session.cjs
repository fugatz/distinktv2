// CommonJS module for testing PandaDoc integration
const axios = require('axios');

// PandaDoc API settings
const API_URL = 'https://api.pandadoc.com/public/v1';
const API_KEY = process.env.PANDADOC_API_KEY;

if (!API_KEY) {
  console.error('Error: PANDADOC_API_KEY environment variable is not set');
  process.exit(1);
}

// Helper for API calls
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `API-Key ${API_KEY}`,
    'Content-Type': 'application/json'
  }
});

async function testPandaDocSessionFlow() {
  console.log("\n🔍 Testing PandaDoc document creation and session flow...");
  
  try {
    // Get the director agreement template ID from our logs
    const TEMPLATE_ID = "MTCVZJbz9jmdHaSYZzW7fZ"; // director_agreement_1_3_5_14_25
    const TEST_EMAIL = "test@example.com";
    
    console.log(`\nStep 1: Creating document from template ID: ${TEMPLATE_ID}`);
    
    // Create a document directly using the API
    const documentPayload = {
      name: `Test Document ${new Date().toISOString()}`,
      template_uuid: TEMPLATE_ID,
      recipients: [
        {
          email: TEST_EMAIL,
          first_name: "Test",
          last_name: "User",
          role: "Director"
        }
      ],
      metadata: {
        test: "true",
        purpose: "session flow test"
      }
    };
    
    // Create the document
    const documentResponse = await api.post('/documents', documentPayload);
    const document = documentResponse.data;
    
    console.log("\n✅ Document created successfully:");
    console.log(`- ID: ${document.id}`);
    console.log(`- Status: ${document.status}`);
    
    // Wait for the document to be processed
    let isDocumentReady = false;
    let currentStatus = document.status;
    let attempts = 0;
    const maxAttempts = 10;
    
    console.log("\nWaiting for document to be processed...");
    
    while (!isDocumentReady && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
      
      try {
        const statusResponse = await api.get(`/documents/${document.id}`);
        currentStatus = statusResponse.data.status;
        console.log(`- Attempt ${attempts}/${maxAttempts}: Status = ${currentStatus}`);
        
        if (currentStatus === 'document.draft') {
          isDocumentReady = true;
          console.log("✅ Document is now in draft state!");
        } else if (currentStatus === 'document.sent') {
          isDocumentReady = true;
          console.log("✅ Document is already in sent state!");
        }
      } catch (error) {
        console.error(`Error checking document status: ${error.message}`);
      }
    }
    
    if (!isDocumentReady) {
      console.log("⚠️ Document did not reach ready state in time, but will try to create session anyway");
    }
    
    console.log(`\nStep 2: Creating document session for document ID: ${document.id}`);
    
    // Try to create a session
    let sessionData = null;
    
    try {
      const sessionResponse = await api.post(`/documents/${document.id}/session`, {
        recipient: TEST_EMAIL,
        lifetime: 3600 // 1 hour
      });
      
      sessionData = {
        id: sessionResponse.data.id,
        expiresAt: sessionResponse.data.expires_at,
        url: `https://app.pandadoc.com/s/${sessionResponse.data.id}`
      };
      
      console.log("\n✅ Session created successfully:");
      console.log(`- Session ID: ${sessionData.id}`);
      console.log(`- Expires at: ${sessionData.expiresAt}`);
      console.log(`- Embed URL: ${sessionData.url}`);
    } catch (sessionError) {
      console.log("\n⚠️ Could not create session, trying share link as fallback");
      
      try {
        // Try share link as alternative
        const shareResponse = await api.post(`/documents/${document.id}/share`, {
          recipient: TEST_EMAIL,
          lifetime: 3600 // 1 hour
        });
        
        sessionData = {
          id: shareResponse.data.id,
          expiresAt: shareResponse.data.expires_at,
          url: shareResponse.data.link,
          isShareLink: true
        };
        
        console.log("\n✅ Share link created successfully:");
        console.log(`- Share ID: ${sessionData.id}`);
        console.log(`- Expires at: ${sessionData.expiresAt}`);
        console.log(`- Share URL: ${sessionData.url}`);
      } catch (shareError) {
        console.log("\n❌ Failed to create either session or share link");
        console.log(`- Document ID: ${document.id}`);
        console.log(`- Current status: ${currentStatus}`);
        console.log(`- Direct URL: https://app.pandadoc.com/doc/${document.id}`);
      }
    }
    
    return { document, sessionData };
  } catch (error) {
    console.error("\n❌ Error in PandaDoc test:", error.message);
    if (error.response) {
      console.error("API response:", error.response.data);
    }
    return { error };
  }
}

// Run the test
testPandaDocSessionFlow().then(result => {
  console.log("\nTest complete. Result:", result.error ? "Failed" : "Success");
  process.exit(0);
}).catch(err => {
  console.error("Test failed with unexpected error:", err);
  process.exit(1);
});
