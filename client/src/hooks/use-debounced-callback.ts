import { useCallback, useEffect, useRef } from 'react';

/**
 * A custom hook that creates a debounced version of a callback function.
 * This is useful for scenarios where you want to delay the execution of a function
 * until after a certain amount of time has passed since it was last invoked.
 * 
 * @param callback The function to debounce
 * @param delay The delay in milliseconds
 * @returns A debounced version of the callback
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 300
): (...args: Parameters<T>) => void {
  // Use a ref to store the current callback to avoid triggering the effect when the callback changes
  const callbackRef = useRef(callback);
  
  // Update the ref when the callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);
  
  // Create a ref for the timeout
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Create and return the debounced callback
  return useCallback(
    (...args: Parameters<T>) => {
      // Clear the previous timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    },
    [delay]
  );
}