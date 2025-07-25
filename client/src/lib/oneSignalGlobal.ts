// Global OneSignal state to prevent multiple initializations
let globalOneSignalInitialized = false;
let globalOneSignalPromise: Promise<void> | null = null;

export function setGlobalOneSignalInitialized(value: boolean) {
  globalOneSignalInitialized = value;
}

export function isGlobalOneSignalInitialized(): boolean {
  return globalOneSignalInitialized;
}

export function setGlobalOneSignalPromise(promise: Promise<void> | null) {
  globalOneSignalPromise = promise;
}

export function getGlobalOneSignalPromise(): Promise<void> | null {
  return globalOneSignalPromise;
}

export function resetGlobalOneSignalState() {
  globalOneSignalInitialized = false;
  globalOneSignalPromise = null;
}