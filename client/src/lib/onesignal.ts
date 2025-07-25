import OneSignal from 'react-onesignal';

interface OneSignalConfig {
  appId: string;
  allowLocalhostAsSecureOrigin?: boolean;
  autoResubscribe?: boolean;
  serviceWorkerPath?: string;
}

class OneSignalService {
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  async init(config: OneSignalConfig): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this.performInit(config);
    return this.initPromise;
  }

  private async performInit(config: OneSignalConfig): Promise<void> {
    try {
      console.log('🔄 Initializing OneSignal with React package...');
      
      await OneSignal.init({
        appId: config.appId,
        allowLocalhostAsSecureOrigin: config.allowLocalhostAsSecureOrigin || true,
        autoResubscribe: config.autoResubscribe || false,
        serviceWorkerPath: config.serviceWorkerPath || '/OneSignalSDKWorker.js',
        // Additional configuration for better performance
        requiresUserPrivacyConsent: false,
        persistNotification: false,
      });

      this.initialized = true;
      console.log('✅ OneSignal initialized successfully with React package');
    } catch (error) {
      console.error('❌ OneSignal initialization failed:', error);
      throw new Error(`OneSignal initialization failed: ${error.message}`);
    }
  }

  async sendEmailNotification(emails: string[], subject: string, message: string): Promise<any> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      // Use our backend API for email sending since OneSignal React package doesn't directly handle email API
      const response = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          emails,
          subject,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ Email notification failed:', error);
      throw error;
    }
  }

  async promptForPushPermission(): Promise<void> {
    try {
      if (!this.initialized) {
        console.warn('OneSignal not initialized, skipping push prompt');
        return;
      }

      await OneSignal.Slidedown.promptPush();
      console.log('✅ Push permission prompt displayed');
    } catch (error) {
      console.error('❌ Push permission prompt failed:', error);
    }
  }

  async getSubscriptionStatus(): Promise<{
    isSubscribed: boolean;
    playerId?: string;
    pushToken?: string;
  }> {
    try {
      if (!this.initialized) {
        return { isSubscribed: false };
      }

      const permission = await OneSignal.Notifications.permission;
      const subscription = await OneSignal.User.PushSubscription.id;
      const pushToken = await OneSignal.User.PushSubscription.token;

      return {
        isSubscribed: permission === true,
        playerId: subscription || undefined,
        pushToken: pushToken || undefined,
      };
    } catch (error) {
      console.error('❌ Failed to get subscription status:', error);
      return { isSubscribed: false };
    }
  }

  async setExternalUserId(userId: string): Promise<void> {
    try {
      if (!this.initialized) {
        console.warn('OneSignal not initialized, skipping external user ID');
        return;
      }

      await OneSignal.login(userId);
      console.log(`✅ External user ID set: ${userId}`);
    } catch (error) {
      console.error('❌ Failed to set external user ID:', error);
    }
  }

  async logout(): Promise<void> {
    try {
      if (!this.initialized) {
        return;
      }

      await OneSignal.logout();
      console.log('✅ OneSignal user logged out');
    } catch (error) {
      console.error('❌ OneSignal logout failed:', error);
    }
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}

// Export singleton instance
export const oneSignalService = new OneSignalService();

// Initialize OneSignal with environment configuration
export const initializeOneSignal = async (): Promise<void> => {
  const appId = (import.meta as any).env?.VITE_ONESIGNAL_APP_ID;
  
  if (!appId) {
    console.warn('⚠️ OneSignal App ID not found in environment variables');
    return;
  }

  try {
    await oneSignalService.init({
      appId,
      allowLocalhostAsSecureOrigin: true,
      autoResubscribe: false,
    });
  } catch (error) {
    console.error('❌ Failed to initialize OneSignal:', error);
  }
};

export default oneSignalService;