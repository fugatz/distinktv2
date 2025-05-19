// Test PandaDoc integration with Director role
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

async function testDirectorRoleFlow() {
  console.log("\n🔍 Testing PandaDoc with Director role...");
  
  try {
    // Get the director agreement template ID 
    const TEMPLATE_ID = "MTCVZJbz9jmdHaSYZzW7fZ"; // director_agreement_1_3_5_14_25
    const TEST_EMAIL = "test@example.com";
    
    console.log(`\nStep 1: Creating document from template ID: ${TEMPLATE_ID} with Director role`);
    
    // Create a document directly using the API
    const documentPayload = {
      name: `Director Agreement Test ${new Date().toISOString()}`,
      template_uuid: TEMPLATE_ID,
      recipients: [
        {
          email: TEST_EMAIL,
          first_name: "Test",
          last_name: "Director",
          role: "Director" // Using Director role
        }
      ],
      metadata: {
        test: "true",
        purpose: "director role test"
      }
    };
    
    // Create the document
    try {
      const documentResponse = await api.post('/documents', documentPayload);
      const document = documentResponse.data;
      
      console.log("\n✅ Document created successfully:");
      console.log(`- ID: ${document.id}`);
      console.log(`- Status: ${document.status}`);
      
      // Wait for the document to be processed
      console.log("\nWaiting for document to be processed...");
      let documentStatus = document.status;
      let checkCount = 0;
      
      while (documentStatus !== 'document.draft' && checkCount < 10) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        checkCount++;
        
        try {
          const statusResponse = await api.get(`/documents/${document.id}`);
          documentStatus = statusResponse.data.status;
          console.log(`Check ${checkCount}: Status = ${documentStatus}`);
          
          if (documentStatus === 'document.draft') {
            console.log("✅ Document reached draft state!");
            break;
          }
        } catch (statusError) {
          console.error(`Error checking status: ${statusError.message}`);
        }
      }
      
      // Try to create a session for embedded signing
      console.log(`\nStep 2: Creating document session for document ID: ${document.id}`);
      
      try {
        const sessionResponse = await api.post(`/documents/${document.id}/session`, {
          recipient: TEST_EMAIL,
          lifetime: 3600 // 1 hour
        });
        
        console.log("✅ Session created successfully!");
        console.log(`- Session ID: ${sessionResponse.data.id}`);
        console.log(`- Embed URL: https://app.pandadoc.com/s/${sessionResponse.data.id}`);
        
        // Test passed
        console.log("\n🎉 SUCCESS: Complete flow with Director role works!");
        console.log("Director role is accepted and documents can be created and shared");
        
      } catch (sessionError) {
        console.log(`❌ Session creation failed: ${sessionError.message}`);
        
        if (sessionError.response && sessionError.response.data) {
          console.log("Error details:", JSON.stringify(sessionError.response.data, null, 2));
        }
        
        // Try alternative approach - share link
        console.log("\nTrying document share link as alternative...");
        
        try {
          const shareResponse = await api.post(`/documents/${document.id}/share`, {
            recipient: TEST_EMAIL,
            lifetime: 3600 // 1 hour
          });
          
          console.log("✅ Share link created successfully!");
          console.log(`- Link: ${shareResponse.data.link}`);
          console.log(`- Expires: ${shareResponse.data.expires_at}`);
          
          // Test passed but with fallback
          console.log("\n🎉 SUCCESS with FALLBACK: Director role works with share link method!");
          
        } catch (shareError) {
          console.log(`❌ Share link creation failed: ${shareError.message}`);
          console.log("⚠️ Document created but could not be shared - check your PandaDoc account limitations");
          
          if (shareError.response && shareError.response.data) {
            console.log("Error details:", JSON.stringify(shareError.response.data, null, 2));
          }
        }
      }
      
    } catch (docError) {
      console.log(`❌ Document creation failed: ${docError.message}`);
      
      if (docError.response && docError.response.data) {
        console.log("Error details:", JSON.stringify(docError.response.data, null, 2));
        
        // See if this was a role error
        if (docError.response.data.detail && 
            docError.response.data.detail.non_field_errors && 
            docError.response.data.detail.non_field_errors.some(err => 
              err.includes('Role') && err.includes('does not exist'))) {
          
          console.log("\n⚠️ Role error detected - Director role doesn't exist in template!");
          console.log("You need to update your template in PandaDoc to include the Director role.");
        }
      }
      
      console.log("\nTesting with fallback to Client role...");
      
      // Try again with Client role
      documentPayload.recipients[0].role = "Client";
      
      try {
        const fallbackResponse = await api.post('/documents', documentPayload);
        console.log("\n✅ Document created successfully with Client role:");
        console.log(`- ID: ${fallbackResponse.data.id}`);
        console.log(`- Status: ${fallbackResponse.data.status}`);
        console.log("\n⚠️ IMPORTANT: You should update your template to include the Director role, or update your code to use Client role.");
      } catch (fallbackError) {
        console.log(`❌ Document creation also failed with Client role: ${fallbackError.message}`);
        console.log("Unable to create documents with either role - check your PandaDoc account and templates.");
      }
    }
    
  } catch (error) {
    console.error("\n❌ Unexpected error in PandaDoc test:", error.message);
  }
}

// Run the test
testDirectorRoleFlow().catch(err => {
  console.error("Fatal error:", err);
});
