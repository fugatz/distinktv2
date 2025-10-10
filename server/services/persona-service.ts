import type { User } from "@shared/schema";

interface PersonaInquiryResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      status: string;
      'reference-id': string;
      'created-at': string;
      'session-token'?: string;
    };
    relationships?: {
      account?: {
        data?: {
          id: string;
          type: string;
        };
      };
    };
  };
}

interface PersonaWebhookPayload {
  data: {
    id: string;
    type: string;
    attributes: {
      status: string;
      'reference-id': string;
      'completed-at'?: string;
    };
    relationships?: {
      account?: {
        data?: {
          id: string;
          type: string;
        };
      };
    };
  };
}

export class PersonaService {
  private apiKey: string;
  private baseUrl: string;
  private environment: 'production' | 'sandbox';

  constructor() {
    this.apiKey = process.env.PERSONA_API_KEY || '';
    if (!this.apiKey) {
      console.warn('⚠️  [PERSONA] PERSONA_API_KEY not configured');
    }

    // Determine environment: explicit setting or auto-detect from API key
    const envSetting = process.env.PERSONA_ENVIRONMENT?.toLowerCase();
    
    if (envSetting === 'sandbox' || envSetting === 'production') {
      this.environment = envSetting;
    } else {
      // Auto-detect from API key prefix
      // Sandbox keys typically start with 'persona_sandbox_'
      // Production keys start with 'persona_production_' or just 'persona_'
      this.environment = this.apiKey.startsWith('persona_sandbox_') ? 'sandbox' : 'production';
    }

    // Set appropriate base URL
    this.baseUrl = this.environment === 'sandbox' 
      ? 'https://api.withpersona.com/api/v1' // Sandbox uses same URL but different API key
      : 'https://api.withpersona.com/api/v1';

    // Log environment for debugging
    console.log(`🔐 [PERSONA] Environment: ${this.environment.toUpperCase()}`);
    console.log(`🔐 [PERSONA] API URL: ${this.baseUrl}`);
    
    if (this.apiKey) {
      const keyPrefix = this.apiKey.substring(0, 20) + '...';
      console.log(`🔐 [PERSONA] API Key prefix: ${keyPrefix}`);
      
      // Warn if there's a mismatch
      if (this.environment === 'production' && this.apiKey.includes('sandbox')) {
        console.warn('⚠️  [PERSONA] WARNING: Production environment selected but API key appears to be sandbox!');
      }
      if (this.environment === 'sandbox' && !this.apiKey.includes('sandbox')) {
        console.warn('⚠️  [PERSONA] WARNING: Sandbox environment selected but API key appears to be production!');
      }
    }
  }

  /**
   * Create a new Persona inquiry for a user
   */
  async createInquiry(user: User): Promise<{ inquiryId: string; referenceId: string; accountId?: string }> {
    const templateId = process.env.PERSONA_TEMPLATE_ID;
    if (!templateId) {
      throw new Error('PERSONA_TEMPLATE_ID not configured');
    }

    // Use stable reference ID for account consolidation
    const referenceId = `user_${user.id}`;

    const response = await fetch(`${this.baseUrl}/inquiries`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Persona-Version': '2023-01-05'
      },
      body: JSON.stringify({
        data: {
          attributes: {
            'inquiry-template-id': templateId,
            'reference-id': referenceId,
            fields: {
              'name-first': user.name.split(' ')[0] || user.name,
              'name-last': user.name.split(' ').slice(1).join(' ') || '',
              'email-address': user.email
            }
          }
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [PERSONA] API Error (createInquiry):', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });
      
      // Try to parse error details
      let errorDetails = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        errorDetails = JSON.stringify(errorJson, null, 2);
      } catch (e) {
        // Keep as text if not JSON
      }
      
      throw new Error(`Failed to create Persona inquiry: ${response.status} - ${errorDetails}`);
    }

    const data: PersonaInquiryResponse = await response.json();
    
    return {
      inquiryId: data.data.id,
      referenceId: data.data.attributes['reference-id'],
      accountId: data.data.relationships?.account?.data?.id
    };
  }

  /**
   * Create a new Persona inquiry with session token (for modal flow)
   */
  async createInquiryWithSession(user: User): Promise<{ 
    inquiryId: string; 
    sessionToken: string; 
    referenceId: string; 
    accountId?: string;
  }> {
    const templateId = process.env.PERSONA_TEMPLATE_ID;
    if (!templateId) {
      throw new Error('PERSONA_TEMPLATE_ID not configured');
    }

    // Use stable reference ID for account consolidation
    const referenceId = `user_${user.id}`;

    const response = await fetch(`${this.baseUrl}/inquiries`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Persona-Version': '2023-01-05'
      },
      body: JSON.stringify({
        data: {
          attributes: {
            'inquiry-template-id': templateId,
            'reference-id': referenceId,
            fields: {
              'name-first': user.name?.split(' ')[0] || user.name || '',
              'name-last': user.name?.split(' ').slice(1).join(' ') || '',
              'email-address': user.email
            }
          }
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [PERSONA] API Error (createInquiryWithSession):', {
        status: response.status,
        statusText: response.statusText,
        url: `${this.baseUrl}/inquiries`,
        headers: {
          hasAuth: !!this.apiKey,
          apiKeyPrefix: this.apiKey.substring(0, 20) + '...'
        },
        body: errorText
      });
      
      // Try to parse error details
      let errorDetails = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        errorDetails = JSON.stringify(errorJson, null, 2);
      } catch (e) {
        // Keep as text if not JSON
      }
      
      throw new Error(`Failed to create Persona inquiry: ${response.status} - ${errorDetails}`);
    }

    const data: PersonaInquiryResponse = await response.json();
    const sessionToken = data.data.attributes['session-token'];
    
    if (!sessionToken) {
      throw new Error('No session token returned from Persona');
    }
    
    return {
      inquiryId: data.data.id,
      sessionToken,
      referenceId: data.data.attributes['reference-id'],
      accountId: data.data.relationships?.account?.data?.id
    };
  }

  /**
   * Get inquiry status from Persona
   */
  async getInquiryStatus(inquiryId: string): Promise<{
    status: string;
    referenceId: string;
    completedAt?: string;
  }> {
    const response = await fetch(`${this.baseUrl}/inquiries/${inquiryId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Persona-Version': '2023-01-05'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get inquiry status: ${response.statusText}`);
    }

    const data: PersonaInquiryResponse = await response.json();
    
    return {
      status: data.data.attributes.status,
      referenceId: data.data.attributes['reference-id'],
      completedAt: data.data.attributes['created-at']
    };
  }

  /**
   * Verify webhook signature (optional but recommended)
   */
  verifyWebhookSignature(signature: string, payload: string): boolean {
    // TODO: Implement webhook signature verification
    // For now, we'll just log and accept all webhooks in development
    console.log('Webhook signature verification not yet implemented');
    return true;
  }

  /**
   * Parse webhook payload and extract relevant data
   */
  parseWebhookPayload(payload: PersonaWebhookPayload): {
    inquiryId: string;
    status: string;
    referenceId: string;
    completedAt?: string;
    accountId?: string;
  } {
    return {
      inquiryId: payload.data.id,
      status: payload.data.attributes.status,
      referenceId: payload.data.attributes['reference-id'],
      completedAt: payload.data.attributes['completed-at'],
      accountId: payload.data.relationships?.account?.data?.id
    };
  }
}

export const personaService = new PersonaService();
