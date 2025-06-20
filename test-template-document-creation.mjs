/**
 * Test creating a document FROM template (the correct BoldSign workflow)
 * Templates exist, now we create document instances from them
 */

const CREATOR_TEMPLATE_ID = 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3';
const TALENT_TEMPLATE_ID = 'f7755aff-c142-48df-b639-52fa01d5670d';

async function testCreateDocumentFromTemplate() {
  console.log('\n=== Testing Document Creation FROM Template ===');
  
  const apiKey = process.env.BOLDSIGN_API_KEY;
  const baseUrl = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
  
  if (!apiKey) {
    throw new Error('BOLDSIGN_API_KEY environment variable is required');
  }

  // Test creator agreement document creation
  const creatorDocumentPayload = {
    templateId: CREATOR_TEMPLATE_ID,
    title: "Creator Agreement - Test User",
    message: "Please review and sign this creator agreement.",
    signers: [
      {
        name: "Test Creator",
        emailAddress: "test.creator@example.com",
        signerRole: "Creator",
        signerOrder: 1,
        signerType: "Signer"
      },
      {
        name: "Agency Representative", 
        emailAddress: "agency@distinkt.co",
        signerRole: "Agency",
        signerOrder: 2,
        signerType: "Signer"
      }
    ],
    enableSigningOrder: true,
    hideDocumentId: false,
    allowSignerRoleEditing: false,
    reminderSettings: {
      enableAutoReminder: true,
      reminderDays: 3,
      reminderCount: 3
    }
  };

  try {
    console.log('\n🔨 Creating document from Creator template...');
    console.log('Template ID:', CREATOR_TEMPLATE_ID);
    console.log('Payload:', JSON.stringify(creatorDocumentPayload, null, 2));

    const response = await fetch(`${baseUrl}/v1/document/createFromTemplate`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
        'accept': 'application/json'
      },
      body: JSON.stringify(creatorDocumentPayload)
    });

    const responseText = await response.text();
    console.log('\n📋 Raw Response:', responseText);
    console.log('Status:', response.status);
    console.log('Headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      console.error('❌ Failed to create document');
      console.error('Status:', response.status);
      console.error('Response:', responseText);
      return null;
    }

    const result = JSON.parse(responseText);
    console.log('\n✅ Document created successfully!');
    console.log('Document ID:', result.documentId);
    console.log('Message:', result.message || 'Document created');

    // Get the embedded signing URL
    if (result.documentId) {
      console.log('\n🔗 Getting embedded signing URL...');
      const embeddedUrlResponse = await fetch(`${baseUrl}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: result.documentId,
          signerEmail: "test.creator@example.com",
          redirectUrl: "https://distinkt.co/agreements/complete",
          showToolbar: true,
          showSaveButton: true,
          showSendButton: false,
          showPreviewButton: true,
          showNavigationButtons: true,
          showTooltip: true,
          viewOption: "PreparePage",
          locale: "EN"
        })
      });

      const embeddedResult = await embeddedUrlResponse.text();
      console.log('Embedded URL Response:', embeddedResult);
    }

    return result;

  } catch (error) {
    console.error('❌ Error creating document:', error);
    return null;
  }
}

// Run the test
testCreateDocumentFromTemplate()
  .then(result => {
    if (result) {
      console.log('\n🎉 SUCCESS: Document creation workflow verified!');
      console.log('Next step: Integrate this into creator registration');
    } else {
      console.log('\n❌ FAILED: Need to investigate BoldSign template configuration');
    }
  })
  .catch(error => {
    console.error('Test failed:', error);
  });