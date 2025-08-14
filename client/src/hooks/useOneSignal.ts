import { useState, useEffect, useCallback } from 'react';
import { oneSignalService } from '@/lib/onesignal';
import { isGlobalOneSignalInitialized } from '@/lib/oneSignalGlobal';
import { oneSignalEventTracker } from '@/services/oneSignalEventTracker';

interface UseOneSignalReturn {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  subscriptionStatus: {
    isSubscribed: boolean;
    playerId?: string;
    pushToken?: string;
  } | null;
  
  // Core functionality
  sendEmail: (emails: string[], subject: string, message: string) => Promise<any>;
  promptPushPermission: () => Promise<void>;
  refreshSubscriptionStatus: () => Promise<void>;
  setExternalUserId: (userId: string) => Promise<void>;
  logout: () => Promise<void>;
  
  // Advanced features from React package
  addTags: (tags: Record<string, string>) => Promise<void>;
  removeTags: (tagKeys: string[]) => Promise<void>;
  getTags: () => Promise<Record<string, string>>;
  setConsentRequired: (required: boolean) => Promise<void>;
  setConsentGiven: (given: boolean) => Promise<void>;
  isPushNotificationsSupported: () => Promise<boolean>;
  isPushNotificationsEnabled: () => Promise<boolean>;
}

export function useOneSignal(autoInit: boolean = true): UseOneSignalReturn {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(autoInit);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<{
    isSubscribed: boolean;
    playerId?: string;
    pushToken?: string;
  } | null>(null);

  // Initialize OneSignal on hook mount
  useEffect(() => {
    if (!autoInit) return;

    let isMounted = true; // Prevent state updates if component unmounts

    const initOneSignal = async () => {
      try {
        if (!isMounted) return;
        
        // Check if already initialized globally
        if (isGlobalOneSignalInitialized()) {
          console.log('🔄 OneSignal already initialized globally, using existing instance');
          setIsInitialized(true);
          setIsLoading(false);
          // Get initial subscription status
          const status = await oneSignalService.getSubscriptionStatus();
          if (isMounted) {
            setSubscriptionStatus(status);
          }
          return;
        }
        
        setError(null);
        setIsLoading(true);

        const appId = (import.meta as any).env.VITE_ONESIGNAL_APP_ID;
        console.log('🔍 OneSignal App ID check:', appId ? 'Found' : 'Missing');
        if (!appId) {
          throw new Error('OneSignal App ID not configured in environment variables');
        }

        await oneSignalService.init({
          appId,
          allowLocalhostAsSecureOrigin: true,
          autoResubscribe: false,
        });

        if (!isMounted) return;
        
        setIsInitialized(true);
        
        // Initialize event tracking after successful OneSignal init
        try {
          await oneSignalEventTracker.initialize();
          console.log('🎯 OneSignal event tracking initialized successfully');
        } catch (trackingError) {
          console.warn('⚠️ OneSignal event tracking failed to initialize:', trackingError);
        }
        
        // Get initial subscription status
        const status = await oneSignalService.getSubscriptionStatus();
        if (isMounted) {
          setSubscriptionStatus(status);
        }
      } catch (err) {
        if (!isMounted) return;
        
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        
        // Handle timeout gracefully for admin users
        if (errorMessage.includes('timeout')) {
          console.warn('⚠️ OneSignal timeout - continuing with limited functionality');
          setIsInitialized(true); // Allow admin interface to work
          setError('OneSignal timeout - some features may be limited');
        } else {
          setError(errorMessage);
          console.error('OneSignal initialization failed:', err);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initOneSignal();

    // Cleanup function to prevent state updates after unmount
    return () => {
      isMounted = false;
    };
  }, [autoInit]);

  const sendEmail = useCallback(async (emails: string[], subject: string, message: string) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.sendEmailNotification(emails, subject, message);
  }, [isInitialized]);

  const promptPushPermission = useCallback(async () => {
    try {
      setError(null); // Clear any previous errors
      console.log('🔔 Starting push permission prompt from hook...');
      
      await oneSignalService.promptForPushPermission();
      
      // Refresh subscription status after prompt
      console.log('🔄 Refreshing subscription status after prompt...');
      const status = await oneSignalService.getSubscriptionStatus();
      setSubscriptionStatus(status);
      
      console.log('✅ Push permission prompt completed');
    } catch (error) {
      console.error('❌ Failed to prompt for push permission:', error);
      setError(error instanceof Error ? error.message : 'Push permission prompt failed');
    }
  }, []);

  const refreshSubscriptionStatus = useCallback(async () => {
    if (!isInitialized) return;
    
    try {
      const status = await oneSignalService.getSubscriptionStatus();
      setSubscriptionStatus(status);
    } catch (err) {
      console.error('Failed to refresh subscription status:', err);
    }
  }, [isInitialized]);

  const setExternalUserId = useCallback(async (userId: string) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    await oneSignalService.setExternalUserId(userId);
  }, [isInitialized]);

  const logout = useCallback(async () => {
    if (!isInitialized) return;
    
    await oneSignalService.logout();
    setSubscriptionStatus({ isSubscribed: false });
  }, [isInitialized]);

  // Advanced features
  const addTags = useCallback(async (tags: Record<string, string>) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.addTags(tags);
  }, [isInitialized]);

  const removeTags = useCallback(async (tagKeys: string[]) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.removeTags(tagKeys);
  }, [isInitialized]);

  const getTags = useCallback(async () => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.getTags();
  }, [isInitialized]);

  const setConsentRequired = useCallback(async (required: boolean) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.setConsentRequired(required);
  }, [isInitialized]);

  const setConsentGiven = useCallback(async (given: boolean) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.setConsentGiven(given);
  }, [isInitialized]);

  const isPushNotificationsSupported = useCallback(async () => {
    if (!isInitialized) return false;
    return await oneSignalService.isPushNotificationsSupported();
  }, [isInitialized]);

  const isPushNotificationsEnabled = useCallback(async () => {
    if (!isInitialized) return false;
    return await oneSignalService.isPushNotificationsEnabled();
  }, [isInitialized]);

  return {
    isInitialized,
    isLoading,
    error,
    subscriptionStatus,
    
    // Core functionality
    sendEmail,
    promptPushPermission,
    refreshSubscriptionStatus,
    setExternalUserId,
    logout,
    
    // Advanced features
    addTags,
    removeTags,
    getTags,
    setConsentRequired,
    setConsentGiven,
    isPushNotificationsSupported,
    isPushNotificationsEnabled,
  };
}

export default useOneSignal;