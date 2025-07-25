import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth';
import { oneSignalClient } from '@/lib/onesignal';

interface OneSignalState {
  initialized: boolean;
  userState: any;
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
 * Fixed OneSignal hook using functional state updates to prevent stale closures
 */
function useOneSignalFixed(): UseOneSignalReturn {
  const { user } = useAuth();
  const [state, setState] = useState<OneSignalState>({
    initialized: false,
    userState: null,
    loading: false,
    error: null
  });
  
  // Use refs to avoid stale closures in timeouts and event handlers
  const initializationRef = useRef({ 
    attempted: false, 
    inProgress: false,
    timeoutId: null as NodeJS.Timeout | null
  });

  /**
   * Initialize OneSignal using functional state updates
   */
  const initializeOneSignal = useCallback(async (): Promise<boolean> => {
    // Skip for admin users to prevent loops
    if (user?.role === 'admin') {
      console.log('OneSignal initialization skipped for admin users');
      return false;
    }

    // Use functional state update to check current state without stale closure
    let shouldProceed = false;
    setState(prev => {
      if (initializationRef.current.inProgress || prev.initialized) {
        return prev; // No state change needed
      }
      
      shouldProceed = true;
      initializationRef.current.inProgress = true;
      return { ...prev, loading: true, error: null };
    });

    if (!shouldProceed) {
      return initializationRef.current.attempted;
    }

    try {
      // Start OneSignal initialization
      const initStarted = await oneSignalClient.initialize();
      
      if (!initStarted) {
        throw new Error('OneSignal initialization failed to start');
      }

      // Setup event handlers with functional updates
      const handleInitialized = async (event: CustomEvent) => {
        console.log('OneSignal initialization completed');
        
        try {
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
          
          initializationRef.current.inProgress = false;
          
        } catch (error) {
          console.error('OneSignal post-init setup failed:', error);
          setState(prev => ({
            ...prev,
            initialized: true, // Still consider initialized even if user setup failed
            loading: false,
            error: error instanceof Error ? error.message : 'Post-initialization setup failed'
          }));
          
          initializationRef.current.inProgress = false;
        }
      };

      const handleFailed = (event: CustomEvent) => {
        const errorMessage = event.detail?.error?.message || 'OneSignal initialization failed';
        setState(prev => ({
          ...prev,
          loading: false,
          error: errorMessage
        }));
        
        initializationRef.current.inProgress = false;
      };

      // Set up event listeners
      window.addEventListener('onesignal-initialized', handleInitialized as EventListener);
      window.addEventListener('onesignal-failed', handleFailed as EventListener);

      // Cleanup function for timeout and listeners
      const cleanup = () => {
        window.removeEventListener('onesignal-initialized', handleInitialized as EventListener);
        window.removeEventListener('onesignal-failed', handleFailed as EventListener);
        if (initializationRef.current.timeoutId) {
          clearTimeout(initializationRef.current.timeoutId);
          initializationRef.current.timeoutId = null;
        }
      };

      // Set timeout using ref to avoid stale closure
      initializationRef.current.timeoutId = setTimeout(() => {
        if (initializationRef.current.inProgress) {
          console.warn('OneSignal initialization timeout');
          setState(prev => ({
            ...prev,
            loading: false,
            error: 'OneSignal initialization timeout'
          }));
          initializationRef.current.inProgress = false;
          cleanup();
        }
      }, 20000);

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'OneSignal initialization failed';
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      initializationRef.current.inProgress = false;
      return false;
    }
  }, [user?.id, user?.role, user?.email, user?.name]); // Include all user properties that are used

  /**
   * Add email subscription using functional state updates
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
  }, [user?.id, user?.name]);

  /**
   * Remove email subscription using functional state updates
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
   * Refresh user state from OneSignal using functional updates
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
   * Setup user state change listener with no dependencies to prevent loops
   */
  useEffect(() => {
    const handleUserStateChange = (event: CustomEvent) => {
      console.log('OneSignal user state changed:', event.detail);
      // Direct call without dependency on refreshUserState callback
      oneSignalClient.getUserState().then(userState => {
        setState(prev => ({ ...prev, userState }));
      }).catch(error => {
        console.error('Failed to refresh user state:', error);
      });
    };

    window.addEventListener('onesignal-user-changed', handleUserStateChange as EventListener);

    return () => {
      window.removeEventListener('onesignal-user-changed', handleUserStateChange as EventListener);
    };
  }, []); // Empty dependency array - completely stable

  /**
   * Auto-initialize DISABLED - using new React package implementation instead
   */
  useEffect(() => {
    console.log('⚠️ useOneSignalFixed is DEPRECATED - auto-initialization disabled');
    console.log('🔄 Use @/hooks/useOneSignal.ts instead for React package implementation');
    // Auto-initialization disabled to prevent conflicts with new implementation
  }, []);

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

export default useOneSignalFixed;