/**
 * BoldSign Template Workflow Test
 * Tests the complete template creation and embedded signing process
 */

import fetch from 'node-fetch';

const API_KEY = process.env.BOLDSIGN_API_KEY;
const BASE_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';

if (!API_KEY) {
  console.error('❌ BOLDSIGN_API_KEY not found');
  process.exit(1);
}

class BoldSignTemplateWorkflowTester {
  constructor() {
    this.headers = {
      'X-API-KEY': API_KEY,
      'Content-Type': 'application/json'
    };
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const prefix = isError ? '❌' : '✅';
    console.log(`${prefix} [${timestamp}] ${message}`);
  }

  async discoverAvailableTemplates() {
    this.log('Discovering available templates...');
    
    try {
      const response = await fetch(`${BASE_URL}/v1/template/list?PageSize=50`, {
        headers: this.headers
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      this.log(`Found ${data.result?.length || 0} templates`);
      
      if (data.result && data.result.length > 0) {
        data.result.forEach(template => {
          console.log(`  📋 Template: "${template.templateName}" | ID: ${template.templateId || 'null'} | Status: ${template.status}`);
        });
      }

      return data.result || [];
    } catch (error) {
      this.log(`Failed to discover templates: ${error.message}`, true);
      return [];
    }
  }

  async createDocumentFromTemplate(templateId, signerEmail, signerName) {
    this.log(`Creating document from template ${templateId}...`);
    
    const payload = {
      templateId: templateId,
      title: `Test Agreement - ${signerName} - ${new Date().toISOString()}`,
      message: 'Please review and sign this agreement.',
      roles: [
        {
          roleIndex: 1,
          signerName: signerName,
          signerEmail: signerEmail,
          signerType: 'Signer',
          signerOrder: 1,
          deliveryMode: 'Email'
        }
      ],
      enablePrintAndSign: false,
      enableReassign: false,
      hideDocumentId: false,
      allowNewRoleCreation: false
    };

    try {
      const response = await fetch(`${BASE_URL}/v1/document/send`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(payload)
      });

      const responseText = await response.text();
      
      if (!response.ok) {
        this.log(`Document creation failed: HTTP ${response.status}`, true);
        console.log('Response:', responseText);
        return null;
      }

      const data = JSON.parse(responseText);
      this.log(`Document created successfully: ${data.documentId}`);
      
      return {
        documentId: data.documentId,
        signers: data.signers || []
      };
    } catch (error) {
      this.log(`Error creating document: ${error.message}`, true);
      return null;
    }
  }

  async getEmbeddedSigningLink(documentId, signerEmail) {
    this.log(`Getting embedded signing link for document ${documentId}...`);
    
    try {
      const response = await fetch(`${BASE_URL}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          documentId: documentId,
          signerEmail: signerEmail,
          signLinkValidTill: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
          redirectUrl: 'https://distinkt.co/agreement-completed'
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.log(`Failed to get embedded link: HTTP ${response.status}`, true);
        console.log('Error response:', errorText);
        return null;
      }

      const data = await response.json();
      this.log(`Embedded signing link generated successfully`);
      
      return {
        signLink: data.signLink,
        validTill: data.signLinkValidTill
      };
    } catch (error) {
      this.log(`Error getting embedded link: ${error.message}`, true);
      return null;
    }
  }

  async testCompleteWorkflow() {
    this.log('🚀 Starting BoldSign Template Workflow Test');
    
    // Step 1: Discover templates
    const templates = await this.discoverAvailableTemplates();
    
    if (templates.length === 0) {
      this.log('No templates found. You need to create templates in BoldSign dashboard first.', true);
      return;
    }

    // Step 2: Test with first available template
    const testTemplate = templates[0];
    const testSigner = {
      email: 'test@distinkt.co',
      name: 'Test Creator'
    };

    this.log(`Testing with template: "${testTemplate.templateName}"`);

    // Step 3: Create document from template
    const document = await this.createDocumentFromTemplate(
      testTemplate.templateId,
      testSigner.email,
      testSigner.name
    );

    if (!document) {
      this.log('Document creation failed - cannot continue', true);
      return;
    }

    // Step 4: Get embedded signing link
    const embeddedLink = await this.getEmbeddedSigningLink(
      document.documentId,
      testSigner.email
    );

    if (embeddedLink) {
      this.log('🎉 Complete workflow test successful!');
      console.log('\n📋 Test Results:');
      console.log(`  Document ID: ${document.documentId}`);
      console.log(`  Signing Link: ${embeddedLink.signLink.substring(0, 50)}...`);
      console.log(`  Valid Until: ${embeddedLink.validTill}`);
      
      console.log('\n🔧 Implementation Notes:');
      console.log('  1. Use the document creation endpoint to generate new agreements');
      console.log('  2. Use the embedded signing link in an iframe for seamless UX');
      console.log('  3. Set up webhooks to track signature completion');
    } else {
      this.log('Embedded signing link generation failed', true);
    }
  }
}

// Run the test
const tester = new BoldSignTemplateWorkflowTester();
tester.testCompleteWorkflow().catch(console.error);