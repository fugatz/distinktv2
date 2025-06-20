import fetch from 'node-fetch';

async function checkDocumentStatus() {
  try {
    const documentId = 'BS-1750436601643-chris-gibbin';
    
    console.log(`Checking status for document: ${documentId}`);
    
    const response = await fetch(`https://api.boldsign.com/v1/document/properties?documentId=${documentId}`, {
      method: 'GET',
      headers: {
        'X-API-KEY': process.env.BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const documentData = await response.json();
      console.log('Document Status:', documentData.status);
      console.log('Document Details:', JSON.stringify(documentData, null, 2));
    } else {
      const error = await response.text();
      console.log('Error checking document:', response.status, error);
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkDocumentStatus();