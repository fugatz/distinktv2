/**
 * Lazy loader for Persona SDK
 * Only loads the ~100KB+ Persona script when identity verification is needed
 * Provides memoized Promise-based loading with error handling and cleanup
 */

declare global {
  interface Window {
    Persona?: {
      Client: new (config: any) => any;
    };
  }
}

const PERSONA_SDK_URL = 'https://cdn.withpersona.com/dist/persona-v5.1.2.js';
const SCRIPT_LOAD_TIMEOUT = 15000; // 15 seconds

let loadPromise: Promise<void> | null = null;
let scriptElement: HTMLScriptElement | null = null;

/**
 * Loads the Persona SDK script if not already loaded
 * Returns a memoized Promise that resolves when SDK is ready
 */
export async function loadPersonaSDK(): Promise<void> {
  // If already loaded, return immediately
  if (window.Persona?.Client) {
    return Promise.resolve();
  }

  // If loading in progress, return existing promise
  if (loadPromise) {
    return loadPromise;
  }

  // Create new loading promise
  loadPromise = new Promise((resolve, reject) => {
    // Check if script already exists in DOM (edge case)
    const existingScript = document.querySelector(`script[src="${PERSONA_SDK_URL}"]`);
    if (existingScript) {
      // Wait for it to load
      existingScript.addEventListener('load', () => {
        if (window.Persona?.Client) {
          resolve();
        } else {
          reject(new Error('Persona SDK loaded but Client not available'));
        }
      });
      existingScript.addEventListener('error', () => {
        reject(new Error('Persona SDK failed to load'));
      });
      return;
    }

    // Create script element
    scriptElement = document.createElement('script');
    scriptElement.src = PERSONA_SDK_URL;
    scriptElement.crossOrigin = 'anonymous';
    scriptElement.async = true;
    scriptElement.defer = true;

    // Set up timeout
    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error('Persona SDK load timeout'));
    }, SCRIPT_LOAD_TIMEOUT);

    // Handle successful load
    scriptElement.onload = () => {
      clearTimeout(timeoutId);
      if (window.Persona?.Client) {
        resolve();
      } else {
        cleanup();
        reject(new Error('Persona SDK loaded but Client not available'));
      }
    };

    // Handle load error
    scriptElement.onerror = () => {
      clearTimeout(timeoutId);
      cleanup();
      reject(new Error('Failed to load Persona SDK'));
    };

    // Inject script into DOM
    document.head.appendChild(scriptElement);
  });

  // Handle promise rejection by resetting state
  loadPromise.catch(() => {
    loadPromise = null;
  });

  return loadPromise;
}

/**
 * Cleanup function to remove script element
 * Useful for testing or if you need to force reload
 */
function cleanup() {
  if (scriptElement && scriptElement.parentNode) {
    scriptElement.parentNode.removeChild(scriptElement);
    scriptElement = null;
  }
}

/**
 * Check if Persona SDK is currently loaded
 */
export function isPersonaLoaded(): boolean {
  return !!(window.Persona?.Client);
}

/**
 * Unload Persona SDK (for testing or cleanup)
 * Note: This removes the script but doesn't unload already-executed code
 */
export function unloadPersonaSDK() {
  cleanup();
  loadPromise = null;
  // Note: Can't actually unload the SDK code from memory
  // This just removes the script tag and resets loading state
}
