// Note: BoldSignApi is available in boldsign-embedded if needed

interface BoldSignDocument {
  documentId: string;
  documentName: string;
  status: string;
  createdDate: string;
  modifiedDate: string;
  completedDate?: string;
  signers: Array<{
    signerEmail: string;
    signerName: string;
    signerOrder: number;
    signedDate?: string;
  }>;
}

interface DocumentProperties {
  documentId: string;
  documentName: string;
  createdDate: string;
  modifiedDate: string;
  status: string;
  templateId?: string;
  signers: Array<{
    signerEmail: string;
    signerName: string;
    signedDate?: string;
  }>;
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

      // Step 2: Get the most recently signed document (sorted by completion date)
      const latestSignedDoc = completedDocuments
        .sort((a, b) => new Date(b.completedDate || b.modifiedDate).getTime() - 
                       new Date(a.completedDate || a.modifiedDate).getTime())[0];

      console.log(`📋 Latest signed document: ${latestSignedDoc.documentId} (${latestSignedDoc.completedDate || latestSignedDoc.modifiedDate})`);

      // Step 3: Get detailed properties for this document
      // Using Get Document Properties API as per your instructions
      const documentProps = await this.getDocumentProperties(latestSignedDoc.documentId);
      if (!documentProps) {
        console.log(`❌ Could not get document properties for ${latestSignedDoc.documentId}`);
        return { hasSignedLatest: false };
      }

      // Step 4: Check if document is the latest version by comparing timestamps
      // This follows your BoldSign documentation guidance
      const templateInfo = await this.getTemplateInfo(templateId);
      if (!templateInfo) {
        console.log(`❌ Could not get template info for ${templateId}`);
        return { hasSignedLatest: false };
      }

      // Step 5: Compare document date with template modification date
      const documentDate = new Date(documentProps.modifiedDate);
      const templateDate = new Date(templateInfo.modifiedDate);
      const isLatestVersion = documentDate >= templateDate;

      console.log(`📅 Document date: ${documentDate.toISOString()}`);
      console.log(`📅 Template date: ${templateDate.toISOString()}`);
      console.log(`✅ Is latest version: ${isLatestVersion}`);

      return {
        hasSignedLatest: isLatestVersion,
        lastSignedDate: latestSignedDoc.completedDate || latestSignedDoc.modifiedDate,
        lastSignedDocumentId: latestSignedDoc.documentId,
        templateVersion: await this.getDocumentVersion(latestSignedDoc.documentId)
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
  private async getCompletedDocuments(userEmail: string): Promise<DocumentProperties[]> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/document/list?signers[]=${userEmail}&status=Completed`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`BoldSign API error: ${response.status}`);
      }

      const data = await response.json();
      return data.documents || [];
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
  private async getTemplateInfo(templateId: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/template/properties?templateId=${templateId}`, {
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