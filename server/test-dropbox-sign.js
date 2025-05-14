const { SignatureRequestApi } = require('@dropbox/sign');

async function testDropboxSignAPI() {
  // Make sure the API key is available
  if (!process.env.DROPBOX_SIGN_API_KEY) {
    console.error('DROPBOX_SIGN_API_KEY environment variable is not set');
    return;
  }

  // Initialize the client
  const signatureClient = new SignatureRequestApi();
  signatureClient.username = process.env.DROPBOX_SIGN_API_KEY;
  
  try {
    console.log("Testing Dropbox Sign API connection...");
    
    // Try to list signature requests (a simple test call)
    const result = await signatureClient.signatureRequestList();
    
    console.log("API Connection successful!");
    console.log(`Number of signature requests: ${result?.listInfo?.numResults || 0}`);
    
    // Return success
    return {
      success: true,
      listCount: result?.listInfo?.numResults || 0,
      signatureRequests: result?.signatureRequests?.length || 0
    };
  } catch (error) {
    console.error("Dropbox Sign API connection failed:", error);
    
    return {
      success: false,
      error: error.message,
      details: error
    };
  }
}

// Execute the test if this file is run directly
if (require.main === module) {
  // Load environment variables from .env file if present
  require('dotenv').config();
  
  testDropboxSignAPI()
    .then(result => {
      console.log("Test completed with result:", result);
      process.exit(result.success ? 0 : 1);
    })
    .catch(err => {
      console.error("Test failed with error:", err);
      process.exit(1);
    });
}

module.exports = { testDropboxSignAPI };