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
   * Initialize OneSignal SDK using deferred pattern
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

      console.log('Initializing OneSignal using deferred pattern...');

      // Use OneSignal's deferred initialization pattern
      if (typeof window !== 'undefined') {
        (window as any).OneSignalDeferred = (window as any).OneSignalDeferred || [];
        
        // Push initialization function to deferred queue
        (window as any).OneSignalDeferred.push(async (OneSignal: any) => {
          try {
            console.log('OneSignal SDK loaded, initializing with App ID:', this.appId);
            
            await OneSignal.init({
              appId: this.appId,
              serviceWorkerParam: { scope: '/push/onesignal/' },
              serviceWorkerPath: 'OneSignalSDKWorker.js',
              allowLocalhostAsSecureOrigin: true,
            });
            
            console.log('OneSignal initialization successful');
            this.initialized = true;
            
            // Store OneSignal reference globally
            (window as any).OneSignal = OneSignal;
            
            // Setup user state listener
            this.setupUserStateListener();
            
            // Trigger custom event to notify components
            window.dispatchEvent(new CustomEvent('onesignal-initialized', { 
              detail: { initialized: true, service: this }
            }));
            
          } catch (error) {
            console.error('OneSignal init failed:', error);
            window.dispatchEvent(new CustomEvent('onesignal-failed', { 
              detail: { error: error }
            }));
          }
        });

        console.log('OneSignal deferred initialization queued');
        return true;
      }

      return false;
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
   * Wait for OneSignal SDK to be initialized
   */
  private async waitForOneSignal(maxAttempts = 20): Promise<void> {
    return new Promise((resolve, reject) => {
      let attempts = 0;
      
      const checkInitialization = () => {
        attempts++;
        
        // Check if OneSignal is available and initialized
        if (typeof window !== 'undefined' && (window as any).OneSignal && this.initialized) {
          console.log('OneSignal SDK fully initialized');
          resolve();
          return;
        }
        
        if (attempts >= maxAttempts) {
          console.error('OneSignal SDK initialization timeout');
          reject(new Error('OneSignal SDK initialization timeout'));
          return;
        }
        
        console.log(`Waiting for OneSignal initialization... attempt ${attempts}/${maxAttempts}`);
        setTimeout(checkInitialization, 500);
      };
      
      // Also listen for custom event
      const handleInit = () => {
        console.log('OneSignal initialization event received');
        window.removeEventListener('onesignal-initialized', handleInit);
        resolve();
      };
      
      window.addEventListener('onesignal-initialized', handleInit);
      checkInitialization();
    });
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