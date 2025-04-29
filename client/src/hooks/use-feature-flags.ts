import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

/**
 * Hook to check if a feature flag is enabled
 * @param flagName - The name of the feature flag to check
 * @returns boolean - Whether the feature flag is enabled
 */
export function useFeatureFlag(flagName: string): boolean {
  const { data } = useQuery({
    queryKey: [`/api/feature-flags/${flagName}`],
    enabled: !!flagName,
  });

  // Default to false if the data is not available yet
  return data?.enabled ?? false;
}

/**
 * Hook to get all feature flags
 * @returns object - An object with all feature flags
 */
export function useFeatureFlags() {
  const { data } = useQuery({
    queryKey: ['/api/feature-flags'],
  });

  return data?.flags ?? {};
}