import { config } from '../config';

interface CreateDocumentRequest {
  templateId: string;
  title: string;
  signers: Array<{
    role: string;
    name: string;
    emailAddress: string;
  }>;
}

interface SendDocumentRequest {
  documentId: string;
  signers: Array<{
    emailAddress: string;
    signerType: 'Embedded' | 'Remote';
    redirectUrl?: string;
  }>;
  isEmbeddedSigning: boolean;
  sendViewOption: 'Send';
}

interface CreateDocumentResponse {
  documentId: string;
}

interface SendDocumentResponse {
  signingLinks: Array<{
    signerEmail: string;
    signingUrl: string;
  }>;
}

export class BoldSignTemplateFlow {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = config.boldsign.apiKey;
    this.baseUrl = config.boldsign.apiUrl;
  }

  /**
   * Step 1: Create document from template
   */
  async createDocumentFromTemplate(
    templateId: string,
    userName: string,
    userEmail: string,
    title: string = 'Creator Agreement'
  ): Promise<CreateDocumentResponse> {
    const payload: CreateDocumentRequest = {
      templateId,
      title,
      signers: [
        {
          role: 'Creator',
          name: userName,
          emailAddress: userEmail
        },
        {
          role: 'Agency',
          name: 'Distinkt Admin',
          emailAddress: 'admin@distinkt.co'
        }
      ]
    };

    const response = await fetch(`${this.baseUrl}/v1/template/createdocument`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BoldSign create document failed: ${response.status} - ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Step 2: Send document with embedded signing for user, email for admin
   */
  async sendDocumentForSigning(
    documentId: string,
    userEmail: string,
    redirectUrl: string = 'https://distinkt.co/creator/dashboard'
  ): Promise<SendDocumentResponse> {
    const payload: SendDocumentRequest = {
      documentId,
      signers: [
        {
          emailAddress: userEmail,
          signerType: 'Embedded',
          redirectUrl
        },
        {
          emailAddress: 'admin@distinkt.co',
          signerType: 'Remote'
        }
      ],
      isEmbeddedSigning: true,
      sendViewOption: 'Send'
    };

    const response = await fetch(`${this.baseUrl}/v1/document/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BoldSign send document failed: ${response.status} - ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Complete flow: Create and send document in one call
   */
  async createAndSendAgreement(
    templateId: string,
    userName: string,
    userEmail: string,
    redirectUrl?: string
  ): Promise<{ documentId: string; embeddedSigningUrl: string }> {
    console.log(`Creating BoldSign agreement for ${userName} (${userEmail}) using template ${templateId}`);
    
    // Step 1: Create document from template
    const createResponse = await this.createDocumentFromTemplate(
      templateId,
      userName,
      userEmail
    );

    console.log(`Document created with ID: ${createResponse.documentId}`);

    // Step 2: Send document for signing
    const sendResponse = await this.sendDocumentForSigning(
      createResponse.documentId,
      userEmail,
      redirectUrl
    );

    // Find the embedded signing URL for the user
    const userSigningLink = sendResponse.signingLinks.find(
      link => link.signerEmail === userEmail
    );

    if (!userSigningLink) {
      throw new Error('No embedded signing URL found for user');
    }

    console.log(`Embedded signing URL generated for ${userEmail}`);

    return {
      documentId: createResponse.documentId,
      embeddedSigningUrl: userSigningLink.signingUrl
    };
  }
}

export const boldSignTemplateFlow = new BoldSignTemplateFlow();