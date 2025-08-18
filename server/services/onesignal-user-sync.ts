/**
 * OneSignal User Synchronization Service
 * 
 * Implements the recommended strategy:
 * - Keep Distinkt as source of truth
 * - Mirror only messaging-relevant attributes (role, country, city, language, opt-ins)
 * - Use Users API with external_id for proper user management
 * - Support segmentation via tags for marketing automation
 */

interface OneSignalUserData {
  external_id: string;
  properties?: {
    lang?: string;
  };
  subscriptions?: Array<{
    type: 'Email' | 'AndroidPush' | 'iOSPush' | 'ChromePush' | 'FirefoxPush' | 'SafariPush';
    token: string;
    enabled?: boolean;
  }>;
  tags?: Record<string, string>;
}

interface UserSyncData {
  userId: number;
  email: string;
  role: string;
  name?: string;
  country?: string;
  city?: string;
  language?: string;
  isActive?: boolean;
}

export class OneSignalUserSync {
  private appId: string;
  private restApiKey: string;
  private baseUrl = 'https://api.onesignal.com';

  constructor() {
    this.appId = process.env.ONESIGNAL_APP_ID || '';
    this.restApiKey = process.env.ONESIGNAL_REST_API_KEY || '';

    if (!this.appId || !this.restApiKey) {
      console.warn('⚠️  OneSignal not configured - user sync will be skipped');
    }
  }

  /**
   * Sync user to OneSignal when they register or update their profile
   */
  async syncUser(userData: UserSyncData): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.log('📧 OneSignal not configured, skipping user sync');
        return false;
      }

      console.log(`🔄 Syncing user to OneSignal: ${userData.email} (${userData.role})`);

      // Step 1: Create/Upsert User with email subscription
      const userResult = await this.createOrUpdateUser(userData);
      if (!userResult.success) {
        console.error('❌ Failed to create/update OneSignal user:', userResult.error);
        return false;
      }

      // Step 2: Update tags for segmentation
      const tagsResult = await this.updateUserTags(userData);
      if (!tagsResult.success) {
        console.error('❌ Failed to update OneSignal user tags:', tagsResult.error);
        // Continue - tags are for segmentation, not critical for core functionality
      }

      console.log(`✅ OneSignal user sync complete: ${userData.email}`);
      return true;

    } catch (error) {
      console.error('❌ OneSignal user sync failed:', error);
      return false;
    }
  }

  /**
   * Create or update user in OneSignal with email subscription
   */
  private async createOrUpdateUser(userData: UserSyncData): Promise<{ success: boolean; error?: string }> {
    try {
      const payload: OneSignalUserData = {
        external_id: userData.userId.toString(),
        properties: {
          lang: userData.language || 'en'
        },
        subscriptions: [{
          type: 'Email',
          token: userData.email,
          enabled: userData.isActive !== false
        }]
      };

      const response = await fetch(`${this.baseUrl}/apps/${this.appId}/users`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.restApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { 
          success: false, 
          error: `OneSignal API error: ${response.status} - ${errorText}` 
        };
      }

      const result = await response.json();
      console.log(`📧 OneSignal user created/updated: ${userData.email}`);
      
      return { success: true };

    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Update user tags for segmentation (role, location, status)
   */
  private async updateUserTags(userData: UserSyncData): Promise<{ success: boolean; error?: string }> {
    try {
      // Build tags based on strategy document recommendations
      const tags: Record<string, string> = {
        role: userData.role,
        is_talent: this.isTalentRole(userData.role) ? 'true' : 'false'
      };

      // Add location tags if available (normalized)
      if (userData.country) {
        tags.country = userData.country.toUpperCase(); // ISO-2 format
      }
      if (userData.city) {
        tags.city = userData.city.toLowerCase().replace(/\s+/g, '_'); // Normalized format
      }

      // Add role-specific segmentation
      if (this.isTalentRole(userData.role)) {
        tags.talent_type = userData.role;
      }

      const response = await fetch(`${this.baseUrl}/apps/${this.appId}/users/by/external_id/${userData.userId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.restApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tags })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { 
          success: false, 
          error: `OneSignal tags API error: ${response.status} - ${errorText}` 
        };
      }

      console.log(`🏷️  OneSignal user tags updated for: ${userData.email}`, tags);
      return { success: true };

    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Update user's email subscription status (opt-in/opt-out)
   */
  async updateEmailSubscription(userId: number, email: string, enabled: boolean): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        return false;
      }

      const payload = {
        subscriptions: [{
          type: 'Email',
          token: email,
          enabled: enabled
        }]
      };

      const response = await fetch(`${this.baseUrl}/apps/${this.appId}/users/by/external_id/${userId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.restApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`OneSignal subscription update failed: ${response.status} - ${errorText}`);
        return false;
      }

      console.log(`📧 OneSignal email subscription ${enabled ? 'enabled' : 'disabled'} for: ${email}`);
      return true;

    } catch (error) {
      console.error('OneSignal subscription update error:', error);
      return false;
    }
  }

  /**
   * Remove user from OneSignal (when user deletes account)
   */
  async removeUser(userId: number): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        return false;
      }

      const response = await fetch(`${this.baseUrl}/apps/${this.appId}/users/by/external_id/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.restApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`OneSignal user deletion failed: ${response.status} - ${errorText}`);
        return false;
      }

      console.log(`🗑️  OneSignal user removed: ${userId}`);
      return true;

    } catch (error) {
      console.error('OneSignal user deletion error:', error);
      return false;
    }
  }

  /**
   * Check if a role is considered "talent" for segmentation
   */
  private isTalentRole(role: string): boolean {
    return ['director', 'photographer', 'editor', 'creator'].includes(role.toLowerCase());
  }

  /**
   * Update user location tags when profile is updated
   */
  async updateUserLocation(userId: number, country?: string, city?: string): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        return false;
      }

      const tags: Record<string, string> = {};
      
      if (country) {
        tags.country = country.toUpperCase();
      }
      if (city) {
        tags.city = city.toLowerCase().replace(/\s+/g, '_');
      }

      if (Object.keys(tags).length === 0) {
        return true; // Nothing to update
      }

      const response = await fetch(`${this.baseUrl}/apps/${this.appId}/users/by/external_id/${userId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.restApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tags })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`OneSignal location update failed: ${response.status} - ${errorText}`);
        return false;
      }

      console.log(`🌍 OneSignal location updated for user ${userId}:`, tags);
      return true;

    } catch (error) {
      console.error('OneSignal location update error:', error);
      return false;
    }
  }
}

// Export singleton instance
export const oneSignalUserSync = new OneSignalUserSync();