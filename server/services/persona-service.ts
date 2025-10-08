import type { User } from "@shared/schema";

interface PersonaInquiryResponse {
  data: {
    id: string;
    type: string;
    attributes: {
      status: string;
      'reference-id': string;
      'created-at': string;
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
  };
}

export class PersonaService {
  private apiKey: string;
  private baseUrl = 'https://api.withpersona.com/api/v1';

  constructor() {
    this.apiKey = process.env.PERSONA_API_KEY || '';
    if (!this.apiKey) {
      console.warn('PERSONA_API_KEY not configured');
    }
  }

  /**
   * Create a new Persona inquiry for a user
   */
  async createInquiry(user: User): Promise<{ inquiryId: string; referenceId: string }> {
    const templateId = process.env.PERSONA_TEMPLATE_ID;
    if (!templateId) {
      throw new Error('PERSONA_TEMPLATE_ID not configured');
    }

    const referenceId = `user_${user.id}_${Date.now()}`;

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
      const error = await response.text();
      console.error('Persona API error:', error);
      throw new Error(`Failed to create Persona inquiry: ${response.statusText}`);
    }

    const data: PersonaInquiryResponse = await response.json();
    
    return {
      inquiryId: data.data.id,
      referenceId: data.data.attributes['reference-id']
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
  } {
    return {
      inquiryId: payload.data.id,
      status: payload.data.attributes.status,
      referenceId: payload.data.attributes['reference-id'],
      completedAt: payload.data.attributes['completed-at']
    };
  }
}

export const personaService = new PersonaService();
