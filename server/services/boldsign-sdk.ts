// BoldSign SDK implementation for creator agreements
import fetch from "node-fetch";

function createLogger(name: string) {
  const logger = console;
  return {
    info: (msg: string, data?: any) => logger.info(`[${name}] ${msg}`, data),
    error: (msg: string, data?: any) => logger.error(`[${name}] ${msg}`, data),
    warn: (msg: string, data?: any) => logger.warn(`[${name}] ${msg}`, data),
  };
}

const TEMPLATE_IDS = {
  TALENT:
    process.env.BOLDSIGN_TALENT_TEMPLATE_ID ||
    "f7755aff-c142-48df-b639-52fa01d5670d",
  CREATOR:
    process.env.BOLDSIGN_CREATOR_TEMPLATE_ID ||
    "d7e53a2e-659c-416b-80e9-ef6c7d7e97e3",
};

interface SigningLink {
  signerEmail: string;
  signerName: string;
  signerRole: string;
  signingUrl: string;
}

interface DocumentResponse {
  documentId: string;
  embeddedSigningUrl?: string;
  signers?: SigningLink[];
}

class BoldsignSDKService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.BOLDSIGN_API_KEY || "";
    this.baseUrl = process.env.BOLDSIGN_API_URL || "https://api.boldsign.com";

    if (!this.apiKey) {
      throw new Error("BoldSign API key not configured");
    }
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async createCreatorAgreement(creatorData: {
    name: string;
    email: string;
    socialHandles?: string;
  }): Promise<DocumentResponse> {
    const log = createLogger("BoldsignSDKService.createCreatorAgreement");
    const templateId = TEMPLATE_IDS.TALENT;

    log.info("Creating creator agreement", { templateId, email: creatorData.email });

    const payload = {
      templateId,
      title: "Creator Agreement",
      signers: [
        {
          role: "Talent",
          name: creatorData.name,
          emailAddress: creatorData.email,
        },
        {
          role: "Agency", 
          name: "Distinkt Admin",
          emailAddress: "admin@distinkt.co",
        },
      ],
    };

    log.info("BoldSign payload", payload);

    const response = await fetch(`${this.baseUrl}/v1/template/createdocument`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      log.error("BoldSign error", errorBody);
      
      // Return graceful fallback for non-fatal errors
      log.warn("BoldSign integration failed - returning fallback response");
      return {
        documentId: `placeholder-${Date.now()}`,
        embeddedSigningUrl: undefined,
        signers: []
      };
    }

    const data = (await response.json()) as any;
    log.info("BoldSign response", data);

    // Get embedded signing URL for the Talent role
    const embeddedResponse = await fetch(`${this.baseUrl}/v1/document/getEmbeddedSignLink`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        documentId: data.documentId,
        signerEmail: creatorData.email,
        signLinkValidTill: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        redirectUrl: `${process.env.FRONTEND_URL || 'http://localhost:5000'}/creator/agreement-complete`
      }),
    });

    let embeddedSigningUrl = undefined;
    if (embeddedResponse.ok) {
      const embeddedData = await embeddedResponse.json();
      embeddedSigningUrl = embeddedData.signLink;
      log.info("Got embedded signing URL", { embeddedSigningUrl });
    } else {
      log.warn("Failed to get embedded signing URL", await embeddedResponse.text());
    }

    return {
      documentId: data.documentId,
      embeddedSigningUrl,
      signers: [
        {
          signerEmail: creatorData.email,
          signerName: creatorData.name,
          signerRole: "Talent",
          signingUrl: embeddedSigningUrl || "",
        },
      ],
    };
  }

  async testConnection(): Promise<boolean> {
    const log = createLogger("BoldsignSDKService.testConnection");

    try {
      if (!this.isConfigured()) {
        log.error("BoldSign not configured");
        return false;
      }

      log.info("Testing BoldSign API connection");

      const response = await fetch(
        `${this.baseUrl}/v1/template/list?PageSize=1`,
        {
          method: "GET",
          headers: {
            "X-API-KEY": this.apiKey,
            "Content-Type": "application/json",
          },
        },
      );

      if (response.ok) {
        log.info("BoldSign connection test successful");
        return true;
      } else {
        log.error("BoldSign connection test failed", {
          status: response.status,
        });
        return false;
      }
    } catch (error: any) {
      log.error("BoldSign connection test failed", error);
      return false;
    }
  }
}

export const boldsignSDKService = new BoldsignSDKService();

export async function createCreatorAgreementSignature(creatorData: {
  name: string;
  email: string;
  socialHandles?: string;
}): Promise<DocumentResponse> {
  return boldsignSDKService.createCreatorAgreement(creatorData);
}

export function isBoldsignConfigured(): boolean {
  return boldsignSDKService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return boldsignSDKService.testConnection();
}
