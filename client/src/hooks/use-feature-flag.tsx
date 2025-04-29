import { useEffect, useState } from "react";

/**
 * Hook to check if a feature flag is enabled
 * @param featureFlag The feature flag to check
 * @returns An object with isEnabled (boolean), isLoading (boolean), and error (Error | null)
 */
export function useFeatureFlag(featureFlag: string) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function checkFeatureFlag() {
      try {
        const response = await fetch(`/api/feature-flags/${featureFlag}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch feature flag: ${featureFlag}`);
        }
        const data = await response.json();
        setIsEnabled(data.enabled);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
        // Default to disabled if there's an error
        setIsEnabled(false);
      } finally {
        setIsLoading(false);
      }
    }

    checkFeatureFlag();
  }, [featureFlag]);

  return { isEnabled, isLoading, error };
}