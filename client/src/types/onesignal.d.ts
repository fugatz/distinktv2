// OneSignal TypeScript declarations for window.OneSignal
declare global {
  interface Window {
    OneSignal?: {
      init: (config: any) => Promise<void>;
      login: (externalId: string) => Promise<void>;
      logout: () => Promise<void>;
      User: {
        addEmail: (email: string) => Promise<void>;
        removeEmail: (email: string) => Promise<void>;
        pushSubscription: {
          getIdAsync: () => Promise<string | null>;
          getTokenAsync: () => Promise<string | null>;
          getOptedInAsync: () => Promise<boolean>;
        };
      };
    };
    OneSignalDeferred?: any[];
  }
}

export {};