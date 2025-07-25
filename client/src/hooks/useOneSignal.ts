import { useState, useEffect, useCallback } from 'react';
import { oneSignalService } from '@/lib/onesignal';

interface UseOneSignalReturn {
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  subscriptionStatus: {
    isSubscribed: boolean;
    playerId?: string;
    pushToken?: string;
  } | null;
  sendEmail: (emails: string[], subject: string, message: string) => Promise<any>;
  promptPushPermission: () => Promise<void>;
  refreshSubscriptionStatus: () => Promise<void>;
  setExternalUserId: (userId: string) => Promise<void>;
  logout: () => Promise<void>;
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

    const initOneSignal = async () => {
      try {
        setError(null);
        setIsLoading(true);

        const appId = (import.meta as any).env?.VITE_ONESIGNAL_APP_ID;
        if (!appId) {
          throw new Error('OneSignal App ID not configured');
        }

        await oneSignalService.init({
          appId,
          allowLocalhostAsSecureOrigin: true,
          autoResubscribe: false,
        });

        setIsInitialized(true);
        
        // Get initial subscription status
        const status = await oneSignalService.getSubscriptionStatus();
        setSubscriptionStatus(status);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        console.error('OneSignal initialization failed:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initOneSignal();
  }, [autoInit]);

  const sendEmail = useCallback(async (emails: string[], subject: string, message: string) => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    return await oneSignalService.sendEmailNotification(emails, subject, message);
  }, [isInitialized]);

  const promptPushPermission = useCallback(async () => {
    if (!isInitialized) {
      throw new Error('OneSignal not initialized');
    }
    await oneSignalService.promptForPushPermission();
    // Refresh subscription status after prompting
    const status = await oneSignalService.getSubscriptionStatus();
    setSubscriptionStatus(status);
  }, [isInitialized]);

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

  return {
    isInitialized,
    isLoading,
    error,
    subscriptionStatus,
    sendEmail,
    promptPushPermission,
    refreshSubscriptionStatus,
    setExternalUserId,
    logout,
  };
}

export default useOneSignal;