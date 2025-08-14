import { apiRequest } from '@/lib/queryClient';

declare global {
  interface Window {
    OneSignal?: any;
  }
}

export interface OneSignalEvent {
  type: string;
  data: any;
  timestamp: Date;
  userId?: number;
  sessionId?: string;
}

export class OneSignalEventTracker {
  private static instance: OneSignalEventTracker;
  private events: OneSignalEvent[] = [];
  private isTracking = false;
  private batchSize = 10;
  private flushInterval = 30000; // 30 seconds

  static getInstance(): OneSignalEventTracker {
    if (!OneSignalEventTracker.instance) {
      OneSignalEventTracker.instance = new OneSignalEventTracker();
    }
    return OneSignalEventTracker.instance;
  }

  /**
   * Initialize event tracking
   */
  async initialize(): Promise<void> {
    if (this.isTracking) return;

    try {
      // Wait for OneSignal to be available
      await this.waitForOneSignal();
      
      // Setup all event listeners
      this.setupEventListeners();
      
      // Start batch processing
      this.startBatchProcessing();
      
      this.isTracking = true;
      console.log('🔍 OneSignal Event Tracker initialized');
    } catch (error) {
      console.error('Failed to initialize OneSignal Event Tracker:', error);
    }
  }

  /**
   * Setup comprehensive OneSignal event listeners
   */
  private setupEventListeners(): void {
    const OneSignal = window.OneSignal;
    
    if (!OneSignal) {
      console.warn('OneSignal not available for event tracking');
      return;
    }

    // Notification permission changes
    OneSignal.Notifications?.addEventListener('permissionChange', (granted: boolean) => {
      this.trackEvent('permission_change', { 
        granted,
        previousState: this.getStoredPermissionState(),
        timestamp: new Date()
      });
      this.storePermissionState(granted);
    });

    // Notification clicks
    OneSignal.Notifications?.addEventListener('click', (event: any) => {
      this.trackEvent('notification_click', {
        notificationId: event.notification?.notificationId,
        actionId: event.action?.actionId,
        url: event.url,
        data: event.notification?.additionalData,
        timestamp: new Date()
      });
    });

    // Notification display/show events
    OneSignal.Notifications?.addEventListener('foregroundWillDisplay', (event: any) => {
      this.trackEvent('notification_display', {
        notificationId: event.notification?.notificationId,
        title: event.notification?.title,
        body: event.notification?.body,
        timestamp: new Date()
      });
    });

    // Push subscription changes
    OneSignal.User?.PushSubscription?.addEventListener('change', (subscription: any) => {
      this.trackEvent('subscription_change', {
        playerId: subscription?.id,
        token: subscription?.token,
        optedIn: subscription?.optedIn,
        timestamp: new Date()
      });
    });

    // User session changes
    OneSignal.Session?.addEventListener('change', (session: any) => {
      this.trackEvent('session_change', {
        sessionId: session?.sessionId,
        duration: session?.duration,
        focusTime: session?.focusTime,
        timestamp: new Date()
      });
    });

    // OneSignal initialization complete
    OneSignal.on?.('ready', () => {
      this.trackEvent('onesignal_ready', {
        timestamp: new Date(),
        version: OneSignal.version,
        browser: this.getBrowserInfo()
      });
    });

    // Service worker installation
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.source === 'onesignal') {
          this.trackEvent('service_worker_message', {
            messageType: event.data.type,
            data: event.data.payload,
            timestamp: new Date()
          });
        }
      });
    }

    // User interaction tracking
    this.setupUserInteractionTracking();
  }

  /**
   * Setup user interaction tracking for engagement metrics
   */
  private setupUserInteractionTracking(): void {
    // Track page visibility changes
    document.addEventListener('visibilitychange', () => {
      this.trackEvent('page_visibility_change', {
        visible: !document.hidden,
        timestamp: new Date()
      });
    });

    // Track notification opt-in interactions
    const trackOptInInteraction = (action: string, context: string) => {
      this.trackEvent('opt_in_interaction', {
        action,
        context,
        timestamp: new Date()
      });
    };

    // Listen for common opt-in elements
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      
      // Check for notification-related buttons
      if (target.matches('[data-onesignal-click], .notification-prompt *, .push-prompt *')) {
        trackOptInInteraction('click', target.className || target.id || 'unknown');
      }
    });
  }

  /**
   * Track a custom event
   */
  trackEvent(type: string, data: any): void {
    const event: OneSignalEvent = {
      type,
      data,
      timestamp: new Date(),
      userId: this.getCurrentUserId(),
      sessionId: this.getSessionId()
    };

    this.events.push(event);
    
    // Immediate flush for critical events
    if (['notification_click', 'subscription_change'].includes(type)) {
      this.flushEvents();
    }
  }

  /**
   * Track notification performance metrics
   */
  async trackNotificationPerformance(notificationId: string): Promise<void> {
    try {
      const OneSignal = window.OneSignal;
      if (!OneSignal) return;

      // Get notification details if available
      const notification = await OneSignal.getNotification?.(notificationId);
      
      this.trackEvent('notification_performance', {
        notificationId,
        deliveryTime: notification?.deliveredAt,
        openTime: notification?.clickedAt,
        timeToOpen: notification?.clickedAt && notification?.deliveredAt 
          ? new Date(notification.clickedAt).getTime() - new Date(notification.deliveredAt).getTime()
          : null,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Failed to track notification performance:', error);
    }
  }

  /**
   * Track user engagement score
   */
  updateEngagementScore(score: number, factors: Record<string, any>): void {
    this.trackEvent('engagement_score_update', {
      score,
      factors,
      timestamp: new Date()
    });
  }

  /**
   * Start batch processing of events
   */
  private startBatchProcessing(): void {
    setInterval(() => {
      if (this.events.length > 0) {
        this.flushEvents();
      }
    }, this.flushInterval);

    // Also flush when batch size is reached
    const checkBatchSize = () => {
      if (this.events.length >= this.batchSize) {
        this.flushEvents();
      }
    };

    setInterval(checkBatchSize, 5000); // Check every 5 seconds
  }

  /**
   * Flush events to server
   */
  private async flushEvents(): Promise<void> {
    if (this.events.length === 0) return;

    const eventsToSend = [...this.events];
    this.events = [];

    try {
      await apiRequest('/api/onesignal/track-events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ events: eventsToSend })
      });

      console.log(`📊 Flushed ${eventsToSend.length} OneSignal events`);
    } catch (error) {
      console.error('Failed to flush OneSignal events:', error);
      // Re-add failed events to retry later
      this.events.unshift(...eventsToSend);
    }
  }

  /**
   * Wait for OneSignal to be available
   */
  private async waitForOneSignal(): Promise<void> {
    return new Promise((resolve, reject) => {
      let attempts = 0;
      const maxAttempts = 50; // 10 seconds max wait

      const checkOneSignal = () => {
        if (window.OneSignal) {
          resolve();
        } else if (attempts >= maxAttempts) {
          reject(new Error('OneSignal not available after timeout'));
        } else {
          attempts++;
          setTimeout(checkOneSignal, 200);
        }
      };

      checkOneSignal();
    });
  }

  /**
   * Helper methods
   */
  private getCurrentUserId(): number | undefined {
    // Try to get from auth context or local storage
    try {
      const authData = localStorage.getItem('auth');
      return authData ? JSON.parse(authData).user?.id : undefined;
    } catch {
      return undefined;
    }
  }

  private getSessionId(): string {
    // Generate or retrieve session ID
    let sessionId = sessionStorage.getItem('onesignal-session-id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('onesignal-session-id', sessionId);
    }
    return sessionId;
  }

  private getStoredPermissionState(): boolean | null {
    const stored = localStorage.getItem('onesignal-permission-state');
    return stored ? JSON.parse(stored) : null;
  }

  private storePermissionState(granted: boolean): void {
    localStorage.setItem('onesignal-permission-state', JSON.stringify(granted));
  }

  private getBrowserInfo(): Record<string, any> {
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine
    };
  }

  /**
   * Get current tracking status
   */
  getStatus(): { isTracking: boolean; eventCount: number; lastFlush: Date | null } {
    return {
      isTracking: this.isTracking,
      eventCount: this.events.length,
      lastFlush: null // Would track this in a real implementation
    };
  }

  /**
   * Stop tracking and flush remaining events
   */
  async stop(): Promise<void> {
    this.isTracking = false;
    await this.flushEvents();
    console.log('🛑 OneSignal Event Tracker stopped');
  }
}

// Export singleton instance
export const oneSignalEventTracker = OneSignalEventTracker.getInstance();