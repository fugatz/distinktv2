import { storage } from '../storage';
import { BoldSignVersionChecker } from './boldsign-version-checker';

export type TalentRole = 'director' | 'creator' | 'photographer' | 'editor';

interface AgreementVersionStatus {
  hasCurrentVersion: boolean;
  currentVersion: string;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
  boldSignStatus?: {
    hasSignedLatest: boolean;
    lastSignedDate?: string;
    lastSignedDocumentId?: string;
    templateVersion?: string;
  };
}

export class AgreementVersionChecker {
  private boldSignChecker: BoldSignVersionChecker;

  constructor() {
    this.boldSignChecker = new BoldSignVersionChecker();
  }

  /**
   * Get template ID for a specific role
   */
  private getTemplateId(role: TalentRole): string | null {
    const templateMap = {
      'director': process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      'photographer': process.env.BOLDSIGN_PHOTOGRAPHER_TEMPLATE_ID || process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      'editor': process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      'creator': process.env.BOLDSIGN_CREATOR_TEMPLATE_ID
    };
    
    return templateMap[role] || null;
  }

  /**
   * Get the latest agreement version from system settings
   */
  private async getLatestAgreementVersion(role: TalentRole): Promise<string> {
    try {
      const systemSettings = await storage.getSystemSettings();
      const versionKey = `${role}AgreementVersion`;
      const versionSetting = systemSettings?.find(setting => setting.key === versionKey);
      
      let version = versionSetting?.value || "1.0";
      
      // Clean up any extra quotes from JSON parsing
      if (typeof version === 'string') {
        version = version.replace(/^""|""$/g, '').replace(/^"|"$/g, '');
      }
      
      return version;
    } catch (error) {
      console.error(`Error getting agreement version for ${role}:`, error);
      return "1.0";
    }
  }

  /**
   * Get profile by role and profile ID
   */
  private async getProfileByRole(role: TalentRole, profileId: number): Promise<any> {
    switch (role) {
      case 'director':
        return await storage.getDirectorProfile(profileId);
      case 'creator':
        return await storage.getCreatorProfile(profileId);
      case 'photographer':
        return await storage.getPhotographerProfile(profileId);
      case 'editor':
        return await storage.getEditorProfile(profileId);
      default:
        throw new Error(`Unsupported role: ${role}`);
    }
  }

  /**
   * Check agreement version status for any talent role
   */
  async checkAgreementVersionStatus(
    role: TalentRole, 
    profileId: number
  ): Promise<AgreementVersionStatus> {
    try {
      // Get the profile for this role
      const profile = await this.getProfileByRole(role, profileId);
      
      if (!profile) {
        throw new Error(`${role} profile not found`);
      }
      
      // Get the latest agreement version from system settings
      const latestVersion = await this.getLatestAgreementVersion(role);
      
      // Get user email for BoldSign check
      const user = await storage.getUserById(profile.userId);
      
      // Check if user has signed the latest version via BoldSign API
      let boldSignStatus;
      let hasSignedLatestBoldSignVersion = false;
      
      try {
        const templateId = this.getTemplateId(role);
        
        if (user?.email && templateId) {
          boldSignStatus = await this.boldSignChecker.hasSignedLatestVersion(
            user.email,
            templateId
          );
          hasSignedLatestBoldSignVersion = boldSignStatus.hasSignedLatest;
        }
      } catch (boldSignError) {
        console.log(`BoldSign version check unavailable for ${role}, using local version tracking:`, boldSignError);
      }
      
      // Use BoldSign check if available, otherwise fall back to local version comparison
      const hasCurrentVersion = hasSignedLatestBoldSignVersion || 
                                (profile.agreementVersion === latestVersion);
      
      return {
        hasCurrentVersion,
        currentVersion: profile.agreementVersion || "1.0",
        latestVersion,
        hasAcceptedAgreement: profile.agreementAccepted || false,
        needsToAcceptNewVersion: profile.agreementAccepted && !hasCurrentVersion,
        boldSignStatus
      };
    } catch (error) {
      console.error(`Error checking agreement status for ${role}:`, error);
      throw error;
    }
  }

  /**
   * Update agreement version after successful signing
   */
  async updateAgreementVersionAfterSigning(
    role: TalentRole,
    profileId: number,
    signedVersion?: string
  ): Promise<void> {
    try {
      const profile = await this.getProfileByRole(role, profileId);
      if (!profile) {
        throw new Error(`${role} profile not found`);
      }

      // Get the latest version if not provided
      const versionToUpdate = signedVersion || await this.getLatestAgreementVersion(role);
      
      // Update the profile with the signed version
      const updateData = {
        agreementVersion: versionToUpdate,
        agreementAccepted: true,
        agreementAcceptedDate: new Date()
      };

      switch (role) {
        case 'director':
          await storage.updateDirectorProfile(profileId, updateData);
          break;
        case 'creator':
          await storage.updateCreatorProfile(profileId, updateData);
          break;
        case 'photographer':
          await storage.updatePhotographerProfile(profileId, updateData);
          break;
        case 'editor':
          await storage.updateEditorProfile(profileId, updateData);
          break;
      }
      
      console.log(`✅ Updated ${role} agreement version to ${versionToUpdate} for profile ${profileId}`);
    } catch (error) {
      console.error(`Error updating agreement version for ${role}:`, error);
      throw error;
    }
  }
}

export const agreementVersionChecker = new AgreementVersionChecker();