import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ADMIN_API_ROUTES } from '@/lib/constants';

/**
 * Shared hook for pending projects count to prevent infinite loops
 * Single source of truth for all components needing this data
 */
export function usePendingProjectsCount() {
  const queryClient = useQueryClient();
  
  // Minimal debug logging only when needed
  // Removed excessive console logging that was causing performance issues

  return useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60 * 5, // 5 minutes - reasonable caching 
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 minutes
    refetchOnWindowFocus: false,
    refetchInterval: false, // No polling
    refetchOnMount: false, // No refetch on component mount
    refetchOnReconnect: false, // No refetch on reconnect
    retry: 1, // Limited retries
    enabled: true,
    // Re-enable structural sharing for better performance
    structuralSharing: true,
    // Default network mode
    networkMode: 'online',
  });
}