import { useQuery } from '@tanstack/react-query';

interface FeatureFlag {
  key: string;
  enabled: boolean;
  description: string;
}

export function useFeatureFlags() {
  const { data, isLoading, error } = useQuery<{ flags: FeatureFlag[] }>({
    queryKey: ['/api/public/feature-flags'],
  });

  return {
    flags: data?.flags || [],
    isLoading,
    error,
  };
}

export function useFeatureFlag(flagKey: string): boolean {
  const { data, isLoading } = useQuery<{ enabled: boolean }>({
    queryKey: ['/api/public/feature-flags', flagKey],
    // If the feature flag endpoint returns a 404, consider the flag disabled
    retry: (failureCount, error: any) => {
      return !(error?.response?.status === 404) && failureCount < 3;
    },
  });

  // If we're still loading or there was an error, default to false
  if (isLoading || !data) {
    return false;
  }

  return data.enabled;
}