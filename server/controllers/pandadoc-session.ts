import { Request, Response } from 'express';
import axios from 'axios';

const PANDADOC_API_KEY = process.env.PANDADOC_API_KEY;
const PANDADOC_API_URL = 'https://api.pandadoc.com/public/v1';

/**
 * Creates a session for embedded document signing
 * 
 * Steps for embedded signing according to PandaDoc documentation:
 * 1. Document must be in draft status
 * 2. Send document silently to prepare it for signing
 * 3. Create a session for embedded signing
 */
export async function createDocumentSession(req: Request, res: Response) {
  try {
    const { documentId } = req.params;
    
    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    console.log(`Creating session for document: ${documentId}`);

    // Get the authenticated user's email
    const userEmail = req.user && 'email' in req.user ? req.user.email : 'admin@distinkt.co';
    console.log(`Processing document ${documentId} for recipient: ${userEmail}`);
    
    // Step 1: Check document status
    try {
      const statusResponse = await axios.get(
        `${PANDADOC_API_URL}/documents/${documentId}`,
        {
          headers: {
            'Authorization': `API-Key ${PANDADOC_API_KEY}`
          }
        }
      );
      
      console.log(`Document status: ${statusResponse.data.status}`);
      
      // Step 2: If document is in draft status, send it silently first
      if (statusResponse.data.status === 'document.draft') {
        console.log('Document is in draft status, sending silently...');
        
        try {
          const sendResponse = await axios.post(
            `${PANDADOC_API_URL}/documents/${documentId}/send`,
            {
              silent: true,
              subject: 'Director Agreement for Signature',
              message: 'Please review and sign this document'
            },
            {
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `API-Key ${PANDADOC_API_KEY}`
              }
            }
          );
          
          console.log('Document sent successfully for silent signing');
        } catch (sendError) {
          console.error('Error sending document silently:', sendError);
          // Continue anyway as this might be a demo account limitation
        }
      }
    } catch (statusError) {
      console.error('Error checking document status:', statusError);
      // Continue to session creation anyway
    }
    
    // Step 3: Create session for embedded signing
    console.log('Creating embedded signing session...');
    
    // PandaDoc API requires these specific parameters
    const payload = {
      expires_in: 3600, // Session expiration in seconds
      recipient: userEmail // Must specify recipient email
    };

    const response = await axios.post(
      `${PANDADOC_API_URL}/documents/${documentId}/session`,
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `API-Key ${PANDADOC_API_KEY}`
        }
      }
    );

    // If successful, return the session ID
    if (response.data && response.data.id) {
      console.log(`Session created successfully: ${response.data.id}`);
      return res.status(200).json({
        sessionId: response.data.id,
        expires_in: response.data.expires_in
      });
    } else {
      console.error('No session ID returned from PandaDoc API');
      
      // If we can't create a session, return direct document URL as fallback
      return res.status(200).json({
        fallbackUrl: `https://app.pandadoc.com/document/${documentId}`,
        message: 'Session creation failed, using direct URL as fallback'
      });
    }
  } catch (error) {
    console.error('Error creating document session:', error);
    
    // Extract error details from Axios response
    if (axios.isAxiosError(error) && error.response) {
      console.error('PandaDoc API error details:', error.response.data);
      
      // If we can't create a session, return direct document URL as fallback
      return res.status(200).json({
        fallbackUrl: `https://app.pandadoc.com/document/${req.params.documentId}`,
        message: 'Session creation failed, using direct URL as fallback',
        details: error.response.data
      });
    }
    
    return res.status(200).json({ 
      fallbackUrl: `https://app.pandadoc.com/document/${req.params.documentId}`,
      message: 'Session creation failed, using direct URL as fallback',
      error: error instanceof Error ? error.message : String(error)
    });
  }
}