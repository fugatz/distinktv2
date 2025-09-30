import { Request, Response } from 'express';
import axios from 'axios';
import { logger } from '../utils/logger';

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;
const BOLDSIGN_API_BASE_URL = 'https://api.boldsign.com';

/**
 * Get a list of all signed (completed) agreements from BoldSign
 */
export async function getSignedAgreements(req: Request, res: Response) {
  try {
    if (!BOLDSIGN_API_KEY) {
      return res.status(500).json({ 
        error: 'BoldSign API key not configured' 
      });
    }

    // Extract query parameters for filtering
    const { 
      page = '1', 
      pageSize = '50',
      status = 'Completed' 
    } = req.query;

    logger.info(`Fetching signed agreements from BoldSign API (page: ${page}, pageSize: ${pageSize}, status: ${status})`);

    // Call BoldSign API to list documents
    const response = await axios.get(`${BOLDSIGN_API_BASE_URL}/v1/document/list`, {
      params: {
        page,
        pageSize,
        status, // Completed = signed documents
        sortedColumn: 'activityDate',
        sortDirection: 'DESC'
      },
      headers: {
        'accept': 'application/json',
        'X-API-KEY': BOLDSIGN_API_KEY
      }
    });

    logger.info(`Successfully retrieved ${response.data.result?.length || 0} signed agreements from BoldSign`);

    // Return the list of documents
    res.json({
      success: true,
      pageDetails: response.data.pageDetails,
      agreements: response.data.result || []
    });

  } catch (error: any) {
    logger.error('Error fetching signed agreements from BoldSign:', error);
    
    // Handle specific axios errors
    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Failed to fetch signed agreements from BoldSign',
        details: error.response.data
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch signed agreements',
      details: error.message 
    });
  }
}

/**
 * Get detailed properties of a specific document
 */
export async function getDocumentProperties(req: Request, res: Response) {
  try {
    if (!BOLDSIGN_API_KEY) {
      return res.status(500).json({ 
        error: 'BoldSign API key not configured' 
      });
    }

    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    logger.info(`Fetching document properties for: ${documentId}`);

    // Call BoldSign API to get document properties
    const response = await axios.get(`${BOLDSIGN_API_BASE_URL}/v1/document/properties`, {
      params: { documentId },
      headers: {
        'accept': 'application/json',
        'X-API-KEY': BOLDSIGN_API_KEY
      }
    });

    logger.info(`Successfully retrieved document properties for: ${documentId}`);

    res.json({
      success: true,
      document: response.data
    });

  } catch (error: any) {
    logger.error(`Error fetching document properties for ${req.params.documentId}:`, error);
    
    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Failed to fetch document properties',
        details: error.response.data
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch document properties',
      details: error.message 
    });
  }
}

/**
 * Download a signed document PDF
 */
export async function downloadSignedDocument(req: Request, res: Response) {
  try {
    if (!BOLDSIGN_API_KEY) {
      return res.status(500).json({ 
        error: 'BoldSign API key not configured' 
      });
    }

    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    logger.info(`Downloading signed document: ${documentId}`);

    // Call BoldSign API to download document
    const response = await axios.get(`${BOLDSIGN_API_BASE_URL}/v1/document/download`, {
      params: { documentId },
      headers: {
        'accept': 'application/json',
        'X-API-KEY': BOLDSIGN_API_KEY
      },
      responseType: 'arraybuffer' // Important for binary PDF data
    });

    logger.info(`Successfully downloaded document: ${documentId}`);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="signed-agreement-${documentId}.pdf"`);
    
    // Send the PDF buffer
    res.send(Buffer.from(response.data));

  } catch (error: any) {
    logger.error(`Error downloading document ${req.params.documentId}:`, error);
    
    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Failed to download document',
        details: error.response.data
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to download document',
      details: error.message 
    });
  }
}
