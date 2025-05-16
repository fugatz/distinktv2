import { Request, Response } from 'express';
import axios from 'axios';

const PANDADOC_API_KEY = process.env.PANDADOC_API_KEY;
const PANDADOC_API_URL = 'https://api.pandadoc.com/public/v1';

/**
 * Creates a session for embedded document signing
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
    console.log(`Creating session for document ${documentId} with recipient: ${userEmail}`);
    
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
      return res.status(500).json({ message: 'Failed to create document session' });
    }
  } catch (error) {
    console.error('Error creating document session:', error);
    
    // Extract error details from Axios response
    if (axios.isAxiosError(error) && error.response) {
      console.error('PandaDoc API error details:', error.response.data);
      return res.status(error.response.status).json({
        message: 'Error from PandaDoc API',
        details: error.response.data
      });
    }
    
    return res.status(500).json({ 
      message: 'Failed to create document session',
      error: error instanceof Error ? error.message : String(error)
    });
  }
}