import fetch from 'node-fetch';

async function listRecentDocuments() {
  try {
    console.log('Fetching recent BoldSign documents...');
    
    const response = await fetch('https://api.boldsign.com/v1/document/list?PageSize=10', {
      method: 'GET',
      headers: {
        'X-API-KEY': process.env.BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const data = await response.json();
      console.log('Recent documents:');
      
      if (data.result && data.result.length > 0) {
        data.result.forEach((doc, index) => {
          console.log(`${index + 1}. Document ID: ${doc.documentId}`);
          console.log(`   Title: ${doc.title}`);
          console.log(`   Status: ${doc.status}`);
          console.log(`   Created: ${doc.createdDate}`);
          console.log(`   Signers: ${doc.signers?.map(s => s.signerEmail).join(', ')}`);
          console.log('');
        });
        
        // Find our document
        const ourDoc = data.result.find(doc => 
          doc.title?.includes('Chris Gibbin') || 
          doc.signers?.some(s => s.signerEmail === 'gibbin@somethingmassive.com')
        );
        
        if (ourDoc) {
          console.log('Found our document:');
          console.log('Document ID:', ourDoc.documentId);
          console.log('Embedded URL:', `https://app.boldsign.com/document/embeddedSign/${ourDoc.documentId}?signerEmail=gibbin%40somethingmassive.com`);
        }
      } else {
        console.log('No documents found');
      }
    } else {
      const error = await response.text();
      console.log('Error:', response.status, error);
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

listRecentDocuments();