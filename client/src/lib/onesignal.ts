import OneSignal from 'react-onesignal';
import { 
  isGlobalOneSignalInitialized, 
  setGlobalOneSignalInitialized, 
  getGlobalOneSignalPromise, 
  setGlobalOneSignalPromise 
} from './oneSignalGlobal';
import { isCookieAllowed } from '@/components/CookieConsent';

interface OneSignalConfig {
  appId: string;
  allowLocalhostAsSecureOrigin?: boolean;
  autoResubscribe?: boolean;
  autoRegister?: boolean;
  serviceWorkerPath?: string;
  serviceWorkerUpdaterPath?: string;
  subdomainName?: string;
  requiresUserPrivacyConsent?: boolean;
  persistNotification?: boolean;
  notificationClickHandlerMatch?: 'exact' | 'origin';
  notificationClickHandlerAction?: 'focus' | 'navigate' | 'none';
  welcomeNotification?: {
    disable?: boolean;
    title?: string;
    message?: string;
    url?: string;
  };
  promptOptions?: {
    slidedown?: {
      enabled?: boolean;
      autoPrompt?: boolean;
      timeDelay?: number;
      pageViews?: number;
    };
    customlink?: {
      enabled?: boolean;
      style?: string;
      size?: string;
      color?: {
        button?: string;
        text?: string;
      };
      text?: {
        subscribe?: string;
        unsubscribe?: string;
        explanation?: string;
      };
    };
  };
}

class OneSignalService {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private isInitializing = false;

  async init(config: OneSignalConfig): Promise<void> {
    // Check cookie consent first
    if (!isCookieAllowed('marketing') && !isCookieAllowed('analytics')) {
      console.log('🍪 Cookie consent not given for marketing/analytics, skipping OneSignal initialization');
      return;
    }

    // Check global state first
    if (isGlobalOneSignalInitialized()) {
      console.log('🔄 OneSignal already initialized globally, skipping...');
      this.initialized = true;
      return;
    }

    // Check if initialization is in progress globally
    const existingPromise = getGlobalOneSignalPromise();
    if (existingPromise) {
      console.log('🔄 OneSignal initialization already in progress globally, waiting...');
      await existingPromise;
      this.initialized = true;
      return;
    }

    // Start initialization
    this.isInitializing = true;
    try {
      this.initPromise = this.performInit(config);
      setGlobalOneSignalPromise(this.initPromise);
      await this.initPromise;
      setGlobalOneSignalInitialized(true);
    } finally {
      this.isInitializing = false;
      setGlobalOneSignalPromise(null);
    }
  }

  private async performInit(config: OneSignalConfig): Promise<void> {
    try {
      console.log('🔄 Initializing OneSignal with React package...');
      console.log('🔍 OneSignal config:', { appId: config.appId?.substring(0, 8) + '...' });
      
      // Add timeout to prevent hanging initialization
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('OneSignal initialization timeout after 10 seconds')), 10000)
      );
      
      const initPromise = OneSignal.init({
        appId: config.appId,
        allowLocalhostAsSecureOrigin: config.allowLocalhostAsSecureOrigin ?? true,
        autoResubscribe: config.autoResubscribe ?? true,
        autoRegister: config.autoRegister ?? false,
        serviceWorkerPath: config.serviceWorkerPath || '/OneSignalSDKWorker.js',
        serviceWorkerUpdaterPath: config.serviceWorkerUpdaterPath || '/OneSignalSDKUpdaterWorker.js',
        subdomainName: config.subdomainName,
        requiresUserPrivacyConsent: config.requiresUserPrivacyConsent ?? false,
        persistNotification: config.persistNotification ?? true,
        notificationClickHandlerMatch: config.notificationClickHandlerMatch || 'exact',
        notificationClickHandlerAction: config.notificationClickHandlerAction || 'focus',
        welcomeNotification: {
          disable: false,
          title: 'Welcome to Distinkt.co!',
          message: 'Stay updated with new project opportunities and platform updates.',
          ...config.welcomeNotification,
        },
        promptOptions: {
          slidedown: {
            prompts: [{
              type: "push" as const,
              autoPrompt: config.promptOptions?.slidedown?.autoPrompt ?? false,
              delay: {
                timeDelay: config.promptOptions?.slidedown?.timeDelay ?? 20,
                pageViews: config.promptOptions?.slidedown?.pageViews ?? 1,
              },
              categories: []
            }]
          },
          customlink: {
            enabled: true,
            style: 'button',
            size: 'large',
            color: {
              button: '#6A8D8D', // Brand color
              text: '#FFFFFF',
            },
            text: {
              subscribe: 'Subscribe to Notifications',
              unsubscribe: 'Unsubscribe',
              explanation: 'Get notified about new projects and opportunities',
            },
            ...config.promptOptions?.customlink,
          },
        },
      });

      // Race the initialization against timeout
      await Promise.race([initPromise, timeoutPromise]);

      this.initialized = true;
      console.log('✅ OneSignal initialized successfully with React package');
    } catch (error: any) {
      // Handle MultipleInitialization error gracefully
      if (error?.reason === 'MultipleInitialization' || error?.message?.includes('MultipleInitialization')) {
        console.log('🔄 OneSignal already initialized elsewhere, marking as ready');
        this.initialized = true;
        setGlobalOneSignalInitialized(true);
        return; // Success - already initialized
      }
      
      // Handle timeout errors gracefully - mark as initialized anyway for admin functionality
      if (error?.message?.includes('timeout')) {
        console.warn('⚠️ OneSignal initialization timed out, but continuing for admin functionality');
        this.initialized = true; // Allow admin features to work
        setGlobalOneSignalInitialized(true);
        return;
      }
      
      console.error('❌ OneSignal initialization failed:', error);
      this.initialized = false;
      this.initPromise = null;
      setGlobalOneSignalInitialized(false);
      throw new Error(`OneSignal initialization failed: ${error?.message || error}`);
    }
  }

  private setupEventListeners(): void {
    try {
      // Notification click events
      OneSignal.Notifications.addEventListener('click', (event) => {
        console.log('🔔 Notification clicked:', event);
      });

      // Permission change events
      OneSignal.Notifications.addEventListener('permissionChange', (update) => {
        console.log('🔐 Notification permission changed:', update);
      });

      // Subscription change events  
      OneSignal.User.PushSubscription.addEventListener('change', (subscription) => {
        console.log('📱 Push subscription changed:', subscription);
      });
    } catch (error) {
      console.warn('⚠️ Could not set up event listeners:', error);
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
      // Check if OneSignal SDK is available
      if (typeof OneSignal === 'undefined') {
        console.warn('OneSignal SDK not available, skipping push prompt');
        return;
      }

      // Try to initialize if not already done
      if (!this.initialized) {
        console.log('🔧 OneSignal not initialized, attempting initialization...');
        try {
          await this.init({
            appId: (import.meta as any).env.VITE_ONESIGNAL_APP_ID,
          });
        } catch (initError) {
          console.warn('⚠️ OneSignal initialization failed, trying prompt anyway:', initError);
        }
      }

      console.log('🔔 Attempting to show push permission prompt...');
      
      // Try multiple approaches for push prompt
      try {
        if (OneSignal.Slidedown && OneSignal.Slidedown.promptPush) {
          await OneSignal.Slidedown.promptPush();
          console.log('✅ Push permission prompt displayed via Slidedown');
        } else if (OneSignal.showSlidedownPrompt) {
          await OneSignal.showSlidedownPrompt();
          console.log('✅ Push permission prompt displayed via showSlidedownPrompt');
        } else if (OneSignal.requestPermission) {
          await OneSignal.requestPermission();
          console.log('✅ Push permission requested via requestPermission');
        } else {
          console.warn('⚠️ No push prompt method available');
        }
      } catch (promptError) {
        console.error('❌ Push permission prompt failed:', promptError);
        
        // Fallback: try browser native permission API
        if ('Notification' in window && Notification.permission === 'default') {
          console.log('🔧 Trying browser native permission request...');
          const permission = await Notification.requestPermission();
          console.log('✅ Browser permission result:', permission);
        }
      }
    } catch (error) {
      console.error('❌ Push permission prompt completely failed:', error);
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

      // Try OneSignal.login for user identification
      await OneSignal.login(userId);
      console.log(`✅ External user ID set: ${userId}`);
      
      // Also try setting external user ID directly if login doesn't work
      if (OneSignal.User && OneSignal.User.setExternalUserId) {
        await OneSignal.User.setExternalUserId(userId);
        console.log(`✅ Alternative external user ID set: ${userId}`);
      }
    } catch (error) {
      console.error('❌ Failed to set external user ID:', error);
      // Don't throw error, continue with tag operations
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

  // Advanced Features

  async addTags(tags: Record<string, string>): Promise<void> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      await OneSignal.User.addTags(tags);
      console.log('✅ OneSignal tags added:', tags);
    } catch (error) {
      console.error('❌ Failed to add OneSignal tags:', error);
      throw error;
    }
  }

  async removeTags(tagKeys: string[]): Promise<void> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      await OneSignal.User.removeTags(tagKeys);
      console.log('✅ OneSignal tags removed:', tagKeys);
    } catch (error) {
      console.error('❌ Failed to remove OneSignal tags:', error);
      throw error;
    }
  }

  async getTags(): Promise<Record<string, string>> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      console.log('🔍 Attempting to get OneSignal tags...');
      const tags = await OneSignal.User.getTags();
      console.log('✅ OneSignal tags retrieved:', tags);
      return tags || {};
    } catch (error) {
      console.error('❌ Failed to get OneSignal tags:', error);
      // Return empty object but don't throw to prevent UI issues
      return {};
    }
  }

  async setConsentRequired(required: boolean): Promise<void> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      OneSignal.setConsentRequired(required);
      console.log(`✅ OneSignal consent required set to: ${required}`);
    } catch (error) {
      console.error('❌ Failed to set consent required:', error);
      throw error;
    }
  }

  async setConsentGiven(given: boolean): Promise<void> {
    try {
      if (!this.initialized) {
        throw new Error('OneSignal not initialized');
      }

      OneSignal.setConsentGiven(given);
      console.log(`✅ OneSignal consent given set to: ${given}`);
    } catch (error) {
      console.error('❌ Failed to set consent given:', error);
      throw error;
    }
  }



  async isPushNotificationsSupported(): Promise<boolean> {
    try {
      return await OneSignal.Notifications.isPushSupported();
    } catch (error) {
      console.error('❌ Failed to check push support:', error);
      return false;
    }
  }

  async isPushNotificationsEnabled(): Promise<boolean> {
    try {
      const permission = await OneSignal.Notifications.permission;
      return permission === true;
    } catch (error) {
      console.error('❌ Failed to check push enabled:', error);
      return false;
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