/**
 * OneSignal Client SDK Integration
 * Handles frontend OneSignal initialization, user management, and email subscriptions
 */

interface OneSignalUser {
  onesignalId?: string;
  externalUserId?: string;
  emailSubscription?: boolean;
  pushSubscription?: boolean;
}

interface EmailSubscriptionOptions {
  email: string;
  externalUserId?: string;
  name?: string;
}

class OneSignalClientService {
  private initialized = false;
  private appId: string;

  constructor() {
    this.appId = (import.meta as any).env?.VITE_ONESIGNAL_APP_ID || '';
  }

  /**
   * Initialize OneSignal SDK (Step 3 from checklist)
   */
  async initialize(): Promise<boolean> {
    try {
      if (this.initialized) {
        console.log('OneSignal already initialized');
        return true;
      }

      if (!this.appId) {
        console.warn('OneSignal App ID not configured');
        return false;
      }

      // Wait for OneSignal SDK to be available (loaded via script tag)
      await this.waitForOneSignal();

      // Check if OneSignal is loaded
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        console.log('Initializing OneSignal with App ID:', this.appId);
        
        await (window as any).OneSignal.init({
          appId: this.appId,
          serviceWorkerParam: { scope: '/push/onesignal/' },
          serviceWorkerPath: 'OneSignalSDKWorker.js',
          allowLocalhostAsSecureOrigin: true,
        });

        // Enable debug logging (Debug Checklist item)
        await (window as any).OneSignal.Debug.setLogLevel(6);

        this.initialized = true;
        console.log('OneSignal initialized successfully');

        // Add user state observer (Step 7 from checklist)
        this.setupUserStateListener();

        return true;
      } else {
        console.error('OneSignal SDK not loaded after waiting');
        return false;
      }
    } catch (error) {
      console.error('OneSignal initialization failed:', error);
      return false;
    }
  }

  /**
   * Load OneSignal SDK script dynamically
   */
  private async loadOneSignalScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if script is already loaded
      const existingScript = document.querySelector('script[src*="OneSignalSDK.page.js"]');
      if (existingScript) {
        console.log('OneSignal script already exists in DOM');
        // Give it some time to execute
        setTimeout(() => resolve(), 1000);
        return;
      }

      console.log('Creating OneSignal script element...');
      const script = document.createElement('script');
      script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      script.async = false; // Load synchronously to ensure proper timing
      script.type = 'text/javascript';
      
      script.onload = () => {
        console.log('OneSignal script onload event fired');
        // Give SDK time to initialize
        setTimeout(() => {
          console.log('OneSignal available after script load:', !!(window as any).OneSignal);
          resolve();
        }, 500);
      };
      
      script.onerror = (error) => {
        console.error('Failed to load OneSignal script:', error);
        reject(new Error('Failed to load OneSignal script'));
      };

      console.log('Appending OneSignal script to head...');
      document.head.appendChild(script);
      console.log('Script appended, src:', script.src);
    });
  }

  /**
   * Wait for OneSignal SDK to be available
   */
  private async waitForOneSignal(maxAttempts = 10): Promise<void> {
    // First check if OneSignal is already available
    if (typeof window !== 'undefined' && (window as any).OneSignal) {
      console.log('OneSignal SDK already available');
      return;
    }

    // Wait for OneSignalDeferred to be processed
    for (let i = 0; i < maxAttempts; i++) {
      if (typeof window !== 'undefined' && (window as any).OneSignalDeferred) {
        console.log(`OneSignalDeferred found, waiting for initialization... attempt ${i + 1}/${maxAttempts}`);
        
        // Try to access OneSignal after deferred processing
        await new Promise(resolve => setTimeout(resolve, 500));
        
        if ((window as any).OneSignal) {
          console.log('OneSignal SDK is now available');
          return;
        }
      }
      
      console.log(`Waiting for OneSignal SDK... attempt ${i + 1}/${maxAttempts}`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.error('OneSignal SDK failed to become available after waiting');
    throw new Error('OneSignal SDK failed to become available');
  }

  /**
   * Setup user state observer (Step 7 from checklist)
   */
  private setupUserStateListener(): void {
    if (typeof window !== 'undefined' && (window as any).OneSignal) {
      (window as any).OneSignal.User.addEventListener('change', (event: any) => {
        console.log('OneSignal user state changed:', event);
        
        // Emit custom event for UI updates
        window.dispatchEvent(new CustomEvent('onesignal-user-changed', { detail: event }));
      });
    }
  }

  /**
   * Login user with external ID (Step 4 from checklist)
   */
  async loginUser(externalUserId: string): Promise<boolean> {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        await (window as any).OneSignal.login(externalUserId);
        console.log('OneSignal user logged in:', externalUserId);
        return true;
      }
      return false;
    } catch (error) {
      console.error('OneSignal user login failed:', error);
      return false;
    }
  }

  /**
   * Logout user
   */
  async logoutUser(): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        await (window as any).OneSignal.logout();
        console.log('OneSignal user logged out');
        return true;
      }
      return false;
    } catch (error) {
      console.error('OneSignal user logout failed:', error);
      return false;
    }
  }

  /**
   * Add email subscription (Step 5 from checklist)
   */
  async addEmail(options: EmailSubscriptionOptions): Promise<boolean> {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        // Login user first if external ID provided
        if (options.externalUserId) {
          await this.loginUser(options.externalUserId);
        }

        // Add email subscription
        await (window as any).OneSignal.User.addEmail(options.email);
        console.log('OneSignal email added successfully:', options.email);
        return true;
      }
      return false;
    } catch (error) {
      console.error('OneSignal add email failed:', error);
      return false;
    }
  }

  /**
   * Remove email subscription (Step 5 from checklist)
   */
  async removeEmail(email: string): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        await (window as any).OneSignal.User.removeEmail(email);
        console.log('OneSignal email removed successfully:', email);
        return true;
      }
      return false;
    } catch (error) {
      console.error('OneSignal remove email failed:', error);
      return false;
    }
  }

  /**
   * Get user subscription state
   */
  async getUserState(): Promise<OneSignalUser | null> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        const user = await (window as any).OneSignal.User.getUser();
        return {
          onesignalId: user?.onesignalId,
          externalUserId: user?.externalUserId,
          emailSubscription: user?.subscriptions?.email,
          pushSubscription: user?.subscriptions?.push
        };
      }
      return null;
    } catch (error) {
      console.error('OneSignal get user state failed:', error);
      return null;
    }
  }

  /**
   * Check if push notifications are supported
   */
  async isPushSupported(): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        return await (window as any).OneSignal.Notifications.isPushSupported();
      }
      return false;
    } catch (error) {
      console.error('OneSignal push support check failed:', error);
      return false;
    }
  }

  /**
   * Request push permission
   */
  async requestPushPermission(): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        const permission = await (window as any).OneSignal.Notifications.requestPermission();
        return permission;
      }
      return false;
    } catch (error) {
      console.error('OneSignal push permission request failed:', error);
      return false;
    }
  }

  /**
   * Set user tags for segmentation
   */
  async setUserTags(tags: Record<string, string>): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        await (window as any).OneSignal.User.addTags(tags);
        console.log('OneSignal user tags set:', tags);
        return true;
      }
      return false;
    } catch (error) {
      console.error('OneSignal set user tags failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const oneSignalClient = new OneSignalClientService();