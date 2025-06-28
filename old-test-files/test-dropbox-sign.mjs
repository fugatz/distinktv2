import { SignatureRequestApi } from '@dropbox/sign';

export async function testDropboxSignAPI() {
  // Make sure the API key is available
  if (!process.env.DROPBOX_SIGN_API_KEY) {
    console.error('DROPBOX_SIGN_API_KEY environment variable is not set');
    return {
      success: false,
      message: 'DROPBOX_SIGN_API_KEY environment variable is not set',
      apiKeyExists: false
    };
  }

  // Initialize the client
  const signatureClient = new SignatureRequestApi();
  signatureClient.username = process.env.DROPBOX_SIGN_API_KEY;
  
  try {
    console.log("Testing Dropbox Sign API connection...");
    console.log("API Key (masked):", process.env.DROPBOX_SIGN_API_KEY.substring(0, 4) + "..." + 
                process.env.DROPBOX_SIGN_API_KEY.substring(process.env.DROPBOX_SIGN_API_KEY.length - 4));
    
    // Try to list signature requests (a simple test call)
    const result = await signatureClient.signatureRequestList();
    
    console.log("API Connection successful!");
    console.log(`Number of signature requests: ${result?.listInfo?.numResults || 0}`);
    
    // Return success
    return {
      success: true,
      message: "Dropbox Sign API connection successful",
      listCount: result?.listInfo?.numResults || 0,
      signatureRequests: result?.signatureRequests?.length || 0
    };
  } catch (error) {
    console.error("Dropbox Sign API connection failed:", error);
    
    return {
      success: false,
      error: error.message,
      details: JSON.stringify(error, null, 2)
    };
  }
}