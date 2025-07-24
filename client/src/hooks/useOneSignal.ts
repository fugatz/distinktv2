import { useState, useEffect, useCallback } from 'react';
import { oneSignalClient } from '@/services/onesignal-client';
import { useAuth } from '@/lib/auth';

interface OneSignalState {
  initialized: boolean;
  userState: {
    onesignalId?: string;
    externalUserId?: string;
    emailSubscription?: boolean;
    pushSubscription?: boolean;
  } | null;
  loading: boolean;
  error: string | null;
}

interface UseOneSignalReturn extends OneSignalState {
  initializeOneSignal: () => Promise<boolean>;
  addEmailSubscription: (email: string) => Promise<boolean>;
  removeEmailSubscription: (email: string) => Promise<boolean>;
  requestPushPermission: () => Promise<boolean>;
  setUserTags: (tags: Record<string, string>) => Promise<boolean>;
  refreshUserState: () => Promise<void>;
}

/**
 * React hook for OneSignal integration
 * Implements checklist items: user state management, email subscription, error handling
 */
export function useOneSignal(): UseOneSignalReturn {
  const { user } = useAuth();
  const [state, setState] = useState<OneSignalState>({
    initialized: false,
    userState: null,
    loading: false,
    error: null
  });

  /**
   * Initialize OneSignal and login user
   */
  const initializeOneSignal = useCallback(async (): Promise<boolean> => {
    if (state.loading) return false;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Initialize OneSignal SDK
      const initialized = await oneSignalClient.initialize();
      
      if (!initialized) {
        throw new Error('OneSignal initialization failed');
      }

      // Login user if authenticated
      if (user?.id) {
        const loginSuccess = await oneSignalClient.loginUser(`user_${user.id}`);
        if (!loginSuccess) {
          console.warn('OneSignal user login failed, continuing without login');
        }

        // Set user tags for segmentation
        const userTags: Record<string, string> = {
          user_id: user.id.toString(),
          user_role: user.role || 'user',
          user_email: user.email || ''
        };

        if (user.name) {
          userTags.user_name = user.name;
        }

        await oneSignalClient.setUserTags(userTags);
      }

      // Get initial user state
      const userState = await oneSignalClient.getUserState();

      setState(prev => ({
        ...prev,
        initialized: true,
        userState,
        loading: false
      }));

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'OneSignal initialization failed';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      return false;
    }
  }, [user, state.loading]);

  /**
   * Add email subscription
   */
  const addEmailSubscription = useCallback(async (email: string): Promise<boolean> => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const success = await oneSignalClient.addEmail({
        email,
        externalUserId: user?.id ? `user_${user.id}` : undefined,
        name: user?.name || undefined
      });

      if (success) {
        // Refresh user state to reflect changes
        const userState = await oneSignalClient.getUserState();
        setState(prev => ({
          ...prev,
          userState,
          loading: false
        }));
      } else {
        throw new Error('Failed to add email subscription');
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add email subscription';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      return false;
    }
  }, [user]);

  /**
   * Remove email subscription
   */
  const removeEmailSubscription = useCallback(async (email: string): Promise<boolean> => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const success = await oneSignalClient.removeEmail(email);

      if (success) {
        // Refresh user state to reflect changes
        const userState = await oneSignalClient.getUserState();
        setState(prev => ({
          ...prev,
          userState,
          loading: false
        }));
      } else {
        throw new Error('Failed to remove email subscription');
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove email subscription';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      return false;
    }
  }, []);

  /**
   * Request push notification permission
   */
  const requestPushPermission = useCallback(async (): Promise<boolean> => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const success = await oneSignalClient.requestPushPermission();

      if (success) {
        // Refresh user state to reflect changes
        const userState = await oneSignalClient.getUserState();
        setState(prev => ({
          ...prev,
          userState,
          loading: false
        }));
      }

      return success;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to request push permission';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      return false;
    }
  }, []);

  /**
   * Set user tags for segmentation
   */
  const setUserTags = useCallback(async (tags: Record<string, string>): Promise<boolean> => {
    try {
      return await oneSignalClient.setUserTags(tags);
    } catch (error) {
      console.error('Failed to set user tags:', error);
      return false;
    }
  }, []);

  /**
   * Refresh user state from OneSignal
   */
  const refreshUserState = useCallback(async (): Promise<void> => {
    try {
      const userState = await oneSignalClient.getUserState();
      setState(prev => ({ ...prev, userState }));
    } catch (error) {
      console.error('Failed to refresh user state:', error);
    }
  }, []);

  /**
   * Setup user state change listener
   */
  useEffect(() => {
    const handleUserStateChange = (event: CustomEvent) => {
      console.log('OneSignal user state changed:', event.detail);
      refreshUserState();
    };

    window.addEventListener('onesignal-user-changed', handleUserStateChange as EventListener);

    return () => {
      window.removeEventListener('onesignal-user-changed', handleUserStateChange as EventListener);
    };
  }, [refreshUserState]);

  /**
   * Auto-initialize when user is available
   */
  useEffect(() => {
    if (user && !state.initialized && !state.loading) {
      initializeOneSignal();
    }
  }, [user, state.initialized, state.loading, initializeOneSignal]);

  return {
    ...state,
    initializeOneSignal,
    addEmailSubscription,
    removeEmailSubscription,
    requestPushPermission,
    setUserTags,
    refreshUserState
  };
}