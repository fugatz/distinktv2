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
   * Initialize OneSignal service - DEPRECATED
   * This service is deprecated in favor of the React package implementation
   */
  async initialize(): Promise<boolean> {
    console.log('⚠️ OneSignal Client Service is DEPRECATED - skipping to prevent conflicts');
    console.log('🔄 Using React package implementation in @/lib/onesignal.ts instead');
    return false; // Return false to indicate this service should not be used
  }

  /**
   * Monitor for OneSignal script loading - DISABLED
   */
  private monitorOneSignalAvailability(): void {
    console.log('⚠️ OneSignal monitoring DISABLED - React package handles initialization');
    // Monitoring disabled to prevent conflicts with React package
  }

  /**
   * Direct initialization when OneSignal is available using proper push pattern
   */
  private initializeDirectly(OneSignal: any): void {
    try {
      if (this.initialized) return;
      
      console.log('Direct OneSignal initialization using push pattern with App ID:', this.appId);
      
      // Use OneSignal.push pattern for proper initialization
      OneSignal.push(() => {
        OneSignal.init({
          appId: this.appId,
          serviceWorkerParam: { scope: '/push/onesignal/' },
          serviceWorkerPath: 'OneSignalSDKWorker.js',
          allowLocalhostAsSecureOrigin: true,
        }).then(() => {
          console.log('Direct OneSignal initialization successful');
          this.initialized = true;
          
          // Store OneSignal reference globally
          (window as any).OneSignal = OneSignal;
          
          // Setup user state listener
          this.setupUserStateListener();
          
          // Trigger custom event to notify components
          window.dispatchEvent(new CustomEvent('onesignal-initialized', { 
            detail: { initialized: true, service: this }
          }));
          
        }).catch((error: any) => {
          console.error('Direct OneSignal init failed:', error);
          window.dispatchEvent(new CustomEvent('onesignal-failed', { 
            detail: { error: error }
          }));
        });
      });
      
    } catch (error) {
      console.error('Direct OneSignal initialization error:', error);
      window.dispatchEvent(new CustomEvent('onesignal-failed', { 
        detail: { error: error }
      }));
    }
  }

  /**
   * Load OneSignal SDK script dynamically - DEPRECATED
   */
  private async loadOneSignalScript(): Promise<void> {
    console.log('⚠️ OneSignal script loading DISABLED - React package handles initialization');
    return Promise.resolve(); // Don't load scripts, React package handles this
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