import { createDocumentFromTemplate, createDocumentSession } from './server/services/pandadoc.ts';

// Test email for the recipient
const TEST_EMAIL = "test@example.com";

// Create a test document from the director agreement template
async function testPandaDocSessionFlow() {
  console.log("Testing PandaDoc document creation and session flow...");
  
  try {
    // Get the director agreement template ID from our logs
    const TEMPLATE_ID = "MTCVZJbz9jmdHaSYZzW7fZ"; // director_agreement_1_3_5_14_25
    
    console.log(`Step 1: Creating document from template ID: ${TEMPLATE_ID}`);
    
    // Create a document using our service
    const document = await createDocumentFromTemplate({
      templateId: TEMPLATE_ID,
      name: `Test Document ${new Date().toISOString()}`,
      recipients: [
        {
          email: TEST_EMAIL,
          first_name: "Test",
          last_name: "User",
          role: "Director"
        }
      ],
      fields: {
        // Any template fields could be pre-filled here
      },
      metadata: {
        test: "true",
        purpose: "session flow test"
      }
    });
    
    console.log("Document created successfully:");
    console.log(`- ID: ${document.id}`);
    console.log(`- Status: ${document.status}`);
    console.log(`- Name: ${document.name}`);
    
    // Wait a moment to ensure the document is registered in PandaDoc systems
    console.log("\nWaiting 5 seconds for document processing...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log(`\nStep 2: Creating document session for document ID: ${document.id}`);
    
    // Create a session using our improved service
    const session = await createDocumentSession(document.id, TEST_EMAIL);
    
    console.log("Session creation result:");
    if (session.id) {
      console.log(`- Session ID: ${session.id}`);
      console.log(`- Expires at: ${session.expiresAt}`);
      console.log(`- Embed URL: https://app.pandadoc.com/s/${session.id}`);
      console.log("\n✅ Test successful! Document and session created properly.");
    } else if (session.link) {
      console.log(`- Share link: ${session.link}`);
      console.log(`- Expires at: ${session.expiresAt}`);
      console.log("\n✅ Test successful! Document created with share link (fallback method).");
    } else if (session.directUrl) {
      console.log(`- Direct URL: ${session.directUrl}`);
      console.log(`- Document status: ${session.status}`);
      console.log("\n⚠️ Partial success: Document created but only direct URL is available.");
    } else {
      console.log(`- Error: ${session.error || "Unknown error"}`);
      console.log("\n❌ Test failed: Document created but session/share link could not be generated.");
    }
    
    return { document, session };
  } catch (error) {
    console.error("Error in PandaDoc test:", error.message);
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
