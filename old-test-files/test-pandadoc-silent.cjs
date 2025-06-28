// Test script for PandaDoc silent delivery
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

async function testSilentDelivery() {
  console.log("\n🔍 Testing PandaDoc silent document delivery...");
  
  try {
    // Get the director agreement template ID 
    const TEMPLATE_ID = "MTCVZJbz9jmdHaSYZzW7fZ"; // director_agreement_1_3_5_14_25
    const TEST_EMAIL = "test@example.com";
    
    console.log(`\nStep 1: Creating document from template ID: ${TEMPLATE_ID}`);
    
    // Create a document directly using the API
    const documentPayload = {
      name: `Test Silent Document ${new Date().toISOString()}`,
      template_uuid: TEMPLATE_ID,
      recipients: [
        {
          email: TEST_EMAIL,
          first_name: "Test",
          last_name: "User",
          role: "Client" // Using correct role from template
        }
      ],
      metadata: {
        test: "true",
        purpose: "silent delivery test"
      }
    };
    
    // Create the document
    const documentResponse = await api.post('/documents', documentPayload);
    const document = documentResponse.data;
    
    console.log("\n✅ Document created successfully:");
    console.log(`- ID: ${document.id}`);
    console.log(`- Status: ${document.status}`);
    
    // Wait for the document to be processed
    console.log("\nWaiting for document to be processed...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check current status
    const statusResponse = await api.get(`/documents/${document.id}`);
    console.log(`- Current status: ${statusResponse.data.status}`);
    
    // Try silent send
    console.log("\nStep 2: Testing silent document delivery...");
    try {
      // First attempt: Try send_silent endpoint if available
      console.log("Method 1: Using send_silent endpoint");
      const silentResponse = await api.post(`/documents/${document.id}/send_silent`);
      
      console.log("\n✅ Silent delivery successful!");
      console.log(`- Response status: ${silentResponse.status}`);
      console.log(`- Document status: ${silentResponse.data.status || 'unknown'}`);
    } catch (silentError) {
      console.log(`❌ Silent delivery failed: ${silentError.message}`);
      
      if (silentError.response && silentError.response.status === 404) {
        console.log("Method 1 failed: send_silent endpoint not available in current API plan");
        
        // Second attempt: Try regular send with silent option
        console.log("\nMethod 2: Using send endpoint with silent parameter");
        try {
          const regularSendResponse = await api.post(`/documents/${document.id}/send`, {
            silent: true,
            subject: "Test Document (Silent)",
            message: "This is a test document sent silently."
          });
          
          console.log("\n✅ Send with silent parameter successful!");
          console.log(`- Response status: ${regularSendResponse.status}`);
          console.log(`- Document status: ${regularSendResponse.data.status || 'unknown'}`);
        } catch (regularSendError) {
          console.log(`❌ Send with silent parameter failed: ${regularSendError.message}`);
          
          // Third attempt: Try regular send without mentioning silent
          console.log("\nMethod 3: Using regular send endpoint");
          try {
            const fallbackSendResponse = await api.post(`/documents/${document.id}/send`, {
              subject: "Test Document",
              message: "This is a test document."
            });
            
            console.log("\n✅ Regular send successful!");
            console.log(`- Response status: ${fallbackSendResponse.status}`);
            console.log(`- Document status: ${fallbackSendResponse.data.status || 'unknown'}`);
          } catch (fallbackSendError) {
            console.log(`❌ Regular send failed: ${fallbackSendError.message}`);
            console.log("All send methods failed");
            
            if (fallbackSendError.response && fallbackSendError.response.data) {
              console.log("Error details:", JSON.stringify(fallbackSendError.response.data, null, 2));
            }
          }
        }
      } else if (silentError.response && silentError.response.data) {
        console.log("Error details:", JSON.stringify(silentError.response.data, null, 2));
      }
    }
    
    // Final document status check
    try {
      const finalStatusResponse = await api.get(`/documents/${document.id}`);
      console.log(`\nFinal document status: ${finalStatusResponse.data.status}`);
      console.log(`Document URL: https://app.pandadoc.com/doc/${document.id}`);
    } catch (error) {
      console.log(`\nCouldn't check final document status: ${error.message}`);
    }
    
  } catch (error) {
    console.error("\n❌ Error in PandaDoc test:", error.message);
    if (error.response) {
      console.error("API response:", JSON.stringify(error.response.data, null, 2));
    }
  }
}

// Run the test
testSilentDelivery().catch(err => {
  console.error("Fatal error:", err);
});
