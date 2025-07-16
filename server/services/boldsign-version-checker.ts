// Note: BoldSignApi is available in boldsign-embedded if needed

interface BoldSignDocument {
  documentId: string;
  messageTitle: string;
  status: string;
  createdDate: number; // Unix timestamp
  activityDate: number; // Unix timestamp
  activityBy: string;
  signerDetails: Array<{
    signerName: string;
    signerEmail: string;
    signerRole: string;
    status: string;
    order: number;
  }>;
}

interface DocumentProperties {
  documentId: string;
  messageTitle: string;
  documentDescription: string;
  createdDate: number; // Unix timestamp
  activityDate: number; // Unix timestamp
  status: string;
  signerDetails: Array<{
    signerName: string;
    signerEmail: string;
    signerRole: string;
    status: string;
  }>;
}

interface TemplateProperties {
  templateId: string;
  title: string;
  description: string;
  documentTitle: string;
  documentMessage: string;
  createdDate: number; // Unix timestamp
  createdBy: {
    emailAddress: string;
    name: string;
  };
}

export class BoldSignVersionChecker {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.BOLDSIGN_API_KEY || '';
    this.baseUrl = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
    
    if (!this.apiKey) {
      console.log('⚠️ BOLDSIGN_API_KEY not found - BoldSign version checking will be disabled');
    }
  }

  /**
   * Check if a user has signed the most recent version of a template
   * Following the BoldSign API documentation: https://developers.boldsign.com/documents/list-documents/
   */
  async hasSignedLatestVersion(
    userEmail: string,
    templateId: string
  ): Promise<{
    hasSignedLatest: boolean;
    lastSignedDate?: string;
    lastSignedDocumentId?: string;
    templateVersion?: string;
  }> {
    // Return false if API key is not available
    if (!this.apiKey) {
      console.log(`⚠️ BoldSign API key not available - skipping version check for ${userEmail}`);
      return { hasSignedLatest: false };
    }

    try {
      console.log(`🔍 Checking BoldSign version for ${userEmail} with template ${templateId}`);
      
      // Step 1: List all completed documents for this user
      // Using the BoldSign API as per documentation: https://developers.boldsign.com/documents/list-documents/
      const completedDocuments = await this.getCompletedDocuments(userEmail);
      console.log(`📄 Found ${completedDocuments.length} completed documents for ${userEmail}`);
      
      if (completedDocuments.length === 0) {
        console.log(`❌ No completed documents found for ${userEmail}`);
        return { hasSignedLatest: false };
      }

      // Step 2: Get the most recently signed document (sorted by activity date)
      const latestSignedDoc = completedDocuments
        .sort((a, b) => b.activityDate - a.activityDate)[0];

      console.log(`📋 Latest signed document: ${latestSignedDoc.documentId} (${new Date(latestSignedDoc.activityDate * 1000).toISOString()})`);

      // Step 3: Get template information to compare dates
      const templateInfo = await this.getTemplateInfo(templateId);
      if (!templateInfo) {
        console.log(`❌ Could not get template info for ${templateId}`);
        return { hasSignedLatest: false };
      }

      // Step 4: Compare document activity date with template creation date
      // Document signed after template was created = latest version
      const documentTimestamp = latestSignedDoc.activityDate; // Unix timestamp
      const templateTimestamp = templateInfo.createdDate; // Unix timestamp
      const isLatestVersion = documentTimestamp >= templateTimestamp;

      console.log(`📅 Document activity date: ${new Date(documentTimestamp * 1000).toISOString()}`);
      console.log(`📅 Template creation date: ${new Date(templateTimestamp * 1000).toISOString()}`);
      console.log(`✅ Is latest version: ${isLatestVersion}`);

      return {
        hasSignedLatest: isLatestVersion,
        lastSignedDate: new Date(latestSignedDoc.activityDate * 1000).toISOString(),
        lastSignedDocumentId: latestSignedDoc.documentId,
        templateVersion: templateInfo.documentMessage || templateInfo.description
      };
    } catch (error) {
      console.error('❌ Error checking BoldSign version:', error);
      return {
        hasSignedLatest: false
      };
    }
  }

  /**
   * Get all completed documents for a user
   */
  private async getCompletedDocuments(userEmail: string): Promise<BoldSignDocument[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/document/list?signers[]=${userEmail}&status=Completed`, {
        method: 'GET',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`BoldSign API error: ${response.status}`);
      }

      const data = await response.json();
      return data.result || [];
    } catch (error) {
      console.error('Error fetching completed documents:', error);
      return [];
    }
  }

  /**
   * Get document properties including version info
   */
  private async getDocumentProperties(documentId: string): Promise<DocumentProperties | null> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/document/properties?documentId=${documentId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`BoldSign API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching document properties:', error);
      return null;
    }
  }

  /**
   * Check if a document is the latest version of a template
   */
  private async isDocumentLatestVersion(documentId: string, templateId: string): Promise<boolean> {
    try {
      const documentProps = await this.getDocumentProperties(documentId);
      if (!documentProps) return false;

      // Get template information to compare versions
      const templateInfo = await this.getTemplateInfo(templateId);
      if (!templateInfo) return false;

      // Compare document creation/modification date with template last modified
      const documentDate = new Date(documentProps.modifiedDate);
      const templateDate = new Date(templateInfo.modifiedDate);

      // If document was created after template was last modified, it's likely the latest version
      return documentDate >= templateDate;
    } catch (error) {
      console.error('Error checking document version:', error);
      return false;
    }
  }

  /**
   * Get template information
   */
  private async getTemplateInfo(templateId: string): Promise<TemplateProperties | null> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/template/properties?templateId=${templateId}`, {
        method: 'GET',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`BoldSign API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching template info:', error);
      return null;
    }
  }

  /**
   * Get document version (if available in metadata)
   */
  private async getDocumentVersion(documentId: string): Promise<string | undefined> {
    try {
      const props = await this.getDocumentProperties(documentId);
      if (!props) return undefined;

      // Extract version from document name or metadata
      const versionMatch = props.documentName.match(/v(\d+\.\d+)/);
      return versionMatch ? versionMatch[1] : undefined;
    } catch (error) {
      console.error('Error getting document version:', error);
      return undefined;
    }
  }
}

export const boldSignVersionChecker = new BoldSignVersionChecker();