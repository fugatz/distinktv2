const fs = require('fs');
const path = require('path');

async function createCreatorAgreementTemplate() {
  console.log('🔧 Creating Creator Agreement BoldSign Template\n');

  const apiKey = process.env.BOLDSIGN_API_KEY;
  const baseUrl = 'https://api.boldsign.com/v1';
  
  if (!apiKey) {
    console.log('❌ BOLDSIGN_API_KEY not found in environment');
    return;
  }

  // Read the HTML template
  const templatePath = path.join(__dirname, 'public', 'agreements', 'creator-agreement.html');
  
  if (!fs.existsSync(templatePath)) {
    console.log('❌ Creator agreement template not found at:', templatePath);
    return;
  }

  const htmlContent = fs.readFileSync(templatePath, 'utf8');
  console.log('✅ Loaded creator agreement template');

  // Create BoldSign template
  console.log('\n📤 Creating BoldSign template...');
  
  try {
    const formData = new FormData();
    
    // Create blob from HTML content
    const blob = new Blob([htmlContent], { type: 'text/html' });
    formData.append('Files', blob, 'creator-agreement.html');
    
    // Template configuration
    const templateData = {
      title: 'Creator Agency Agreement',
      description: 'Standard creator agency agreement for Distinkt.co platform',
      documentInfo: [{
        id: 'creator-agreement',
        name: 'Creator Agency Agreement'
      }],
      roles: [{
        index: 1,
        name: 'Creator',
        signingOrder: 1,
        hostSign: false,
        authenticationOptions: {
          authenticationTypes: ['EmailOTP']
        },
        formFields: [{
          id: 'creator_name',
          name: 'CREATOR_NAME',
          fieldType: 'TextBox',
          pageNumber: 1,
          bounds: {
            x: 100,
            y: 100,
            width: 200,
            height: 30
          },
          isRequired: true
        }, {
          id: 'creator_email',
          name: 'CREATOR_EMAIL',
          fieldType: 'EmailAddress',
          pageNumber: 1,
          bounds: {
            x: 100,
            y: 140,
            width: 200,
            height: 30
          },
          isRequired: true
        }, {
          id: 'social_handles',
          name: 'SOCIAL_HANDLES',
          fieldType: 'TextBox',
          pageNumber: 1,
          bounds: {
            x: 100,
            y: 180,
            width: 300,
            height: 30
          },
          isRequired: true
        }, {
          id: 'agreement_date',
          name: 'DATE',
          fieldType: 'DateSigned',
          pageNumber: 1,
          bounds: {
            x: 100,
            y: 220,
            width: 150,
            height: 30
          },
          isRequired: true
        }, {
          id: 'creator_signature',
          name: 'Creator Signature',
          fieldType: 'Signature',
          pageNumber: 1,
          bounds: {
            x: 100,
            y: 260,
            width: 200,
            height: 50
          },
          isRequired: true
        }]
      }],
      enableSigningOrder: false,
      hideDocumentId: false,
      locale: 'EN'
    };
    
    formData.append('TemplateData', JSON.stringify(templateData));

    const response = await fetch(`${baseUrl}/template/create`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey
      },
      body: formData
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Creator agreement template created successfully!');
      console.log('📋 Template Details:');
      console.log(`   ID: ${result.templateId}`);
      console.log(`   Title: ${result.title}`);
      console.log(`   Status: ${result.status}`);
      
      // Save template ID for later use
      const templateInfo = {
        creatorTemplateId: result.templateId,
        createdAt: new Date().toISOString(),
        title: result.title
      };
      
      fs.writeFileSync('creator-template-info.json', JSON.stringify(templateInfo, null, 2));
      console.log('💾 Template info saved to creator-template-info.json');
      
      return result.templateId;
      
    } else {
      const error = await response.text();
      console.log('❌ Failed to create template:', error);
      
      // Try simpler approach with just document upload
      console.log('\n🔄 Trying alternative template creation method...');
      return await createSimpleTemplate(apiKey, baseUrl, htmlContent);
    }
    
  } catch (error) {
    console.log('❌ Error creating template:', error.message);
    
    // Fallback to simple template creation
    console.log('\n🔄 Trying fallback template creation...');
    return await createSimpleTemplate(apiKey, baseUrl, htmlContent);
  }
}

async function createSimpleTemplate(apiKey, baseUrl, htmlContent) {
  try {
    // Convert HTML to a simple document first
    const documentData = {
      title: 'Creator Agency Agreement',
      message: 'Please review and sign the creator agency agreement.',
      files: [{
        name: 'creator-agreement.html',
        contentType: 'text/html',
        fileData: Buffer.from(htmlContent).toString('base64')
      }],
      roles: [{
        roleIndex: 1,
        signerName: 'Creator',
        signerEmail: 'creator@example.com'
      }],
      useTemplate: false,
      enableSigningOrder: false,
      hideDocumentId: false
    };

    const response = await fetch(`${baseUrl}/document/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(documentData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Test document created successfully!');
      console.log(`📄 Document ID: ${result.documentId}`);
      console.log('📝 Note: This is a test document. You can use this as a reference to create the template manually in BoldSign.');
      return result.documentId;
    } else {
      const error = await response.text();
      console.log('❌ Fallback method also failed:', error);
      return null;
    }
    
  } catch (error) {
    console.log('❌ Fallback error:', error.message);
    return null;
  }
}

async function testCreatorAgreementWorkflow() {
  console.log('\n🧪 Testing Creator Agreement Workflow\n');
  
  const templateId = await createCreatorAgreementTemplate();
  
  if (templateId) {
    console.log('\n✅ Creator agreement template setup complete!');
    console.log('\n📋 Next Steps:');
    console.log('1. Update BOLDSIGN_CREATOR_TEMPLATE_ID in environment variables');
    console.log('2. Test creator registration flow');
    console.log('3. Verify signature process');
    console.log(`4. Template ID: ${templateId}`);
  } else {
    console.log('\n⚠️ Template creation failed. Manual setup required.');
    console.log('\n📋 Manual Setup Instructions:');
    console.log('1. Log into your BoldSign account');
    console.log('2. Create a new template');
    console.log('3. Upload the creator-agreement.html file');
    console.log('4. Add signature fields for Creator');
    console.log('5. Save the template and note the ID');
  }
}

// Run the test
if (require.main === module) {
  testCreatorAgreementWorkflow().catch(console.error);
}

module.exports = { createCreatorAgreementTemplate, testCreatorAgreementWorkflow };