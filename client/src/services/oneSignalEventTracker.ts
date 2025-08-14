import { apiRequest } from '@/lib/queryClient';

// Simplified OneSignal type declaration to avoid conflicts
interface SimpleOneSignal {
  on?: (event: string, callback: (data?: any) => void) => void;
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
      // Wait for OneSignal to be available (with timeout)
      await this.waitForOneSignal();
      
      // Setup all event listeners
      this.setupEventListeners();
      
      // Start batch processing
      this.startBatchProcessing();
      
      this.isTracking = true;
      console.log('🎯 OneSignal Event Tracker initialized');
    } catch (error) {
      console.warn('OneSignal Event Tracker initialization failed (will continue without tracking):', error);
      // Don't throw - allow app to continue without tracking
    }
  }

  /**
   * Wait for OneSignal to be available with timeout
   */
  private async waitForOneSignal(timeout = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const checkOneSignal = () => {
        const oneSignal = (window as any).OneSignal as SimpleOneSignal;
        if (oneSignal && typeof oneSignal.on === 'function') {
          resolve();
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          reject(new Error('OneSignal not available within timeout'));
          return;
        }
        
        setTimeout(checkOneSignal, 100);
      };
      
      checkOneSignal();
    });
  }

  /**
   * Setup comprehensive OneSignal event listeners
   */
  private setupEventListeners(): void {
    const oneSignal = (window as any).OneSignal as SimpleOneSignal;
    if (!oneSignal || !oneSignal.on) return;

    try {
      // Notification events
      oneSignal.on('notificationDisplay', (event: any) => {
        this.trackEvent('notification_displayed', event);
      });

      oneSignal.on('notificationClick', (event: any) => {
        this.trackEvent('notification_clicked', event);
        this.updateEngagementScore(5); // Click = 5 points
      });

      oneSignal.on('notificationDismiss', (event: any) => {
        this.trackEvent('notification_dismissed', event);
      });

      // Permission events
      oneSignal.on('permissionPromptDisplay', () => {
        this.trackEvent('permission_prompt_displayed', {});
      });

      oneSignal.on('notificationPermissionChange', (permissionChange: any) => {
        this.trackEvent('permission_changed', { 
          from: permissionChange.from, 
          to: permissionChange.to 
        });
        
        if (permissionChange.to === 'granted') {
          this.updateEngagementScore(10); // Permission grant = 10 points
        }
      });

      // Subscription events
      oneSignal.on('subscriptionChange', (isSubscribed: boolean) => {
        this.trackEvent('subscription_changed', { isSubscribed });
        
        if (isSubscribed) {
          this.updateEngagementScore(15); // Subscription = 15 points
        }
      });

      console.log('🎯 OneSignal event listeners registered');
    } catch (error) {
      console.warn('Error setting up OneSignal event listeners:', error);
    }
  }

  /**
   * Track an event
   */
  private trackEvent(type: string, data: any): void {
    const event: OneSignalEvent = {
      type,
      data,
      timestamp: new Date(),
      sessionId: this.getSessionId()
    };

    this.events.push(event);
    console.log(`🎯 Tracked OneSignal event: ${type}`, data);

    // Flush if batch is full
    if (this.events.length >= this.batchSize) {
      this.flushEvents();
    }
  }

  /**
   * Update user engagement score
   */
  private async updateEngagementScore(points: number): Promise<void> {
    try {
      await apiRequest('/api/onesignal/analytics/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points })
      });
    } catch (error) {
      console.warn('Failed to update engagement score:', error);
    }
  }

  /**
   * Start batch processing timer
   */
  private startBatchProcessing(): void {
    setInterval(() => {
      if (this.events.length > 0) {
        this.flushEvents();
      }
    }, this.flushInterval);
  }

  /**
   * Flush events to server
   */
  private async flushEvents(): Promise<void> {
    if (this.events.length === 0) return;

    const eventsToFlush = [...this.events];
    this.events = [];

    try {
      await apiRequest('/api/onesignal/analytics/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: eventsToFlush })
      });
      
      console.log(`🎯 Flushed ${eventsToFlush.length} OneSignal events`);
    } catch (error) {
      console.warn('Failed to flush OneSignal events:', error);
      // Re-add events back to queue for retry
      this.events.unshift(...eventsToFlush);
    }
  }

  /**
   * Get session ID (simplified)
   */
  private getSessionId(): string {
    let sessionId = sessionStorage.getItem('onesignal_session_id');
    if (!sessionId) {
      sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
      sessionStorage.setItem('onesignal_session_id', sessionId);
    }
    return sessionId;
  }

  /**
   * Manual event tracking for custom events
   */
  public trackCustomEvent(type: string, data: any = {}): void {
    this.trackEvent(type, data);
  }

  /**
   * Get tracking status
   */
  public isTrackingActive(): boolean {
    return this.isTracking;
  }

  /**
   * Force flush events
   */
  public async flush(): Promise<void> {
    await this.flushEvents();
  }
}

// Export singleton instance
export const oneSignalEventTracker = OneSignalEventTracker.getInstance();