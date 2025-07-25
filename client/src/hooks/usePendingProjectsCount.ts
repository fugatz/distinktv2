import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ADMIN_API_ROUTES } from '@/lib/constants';

/**
 * Shared hook for pending projects count to prevent infinite loops
 * Single source of truth for all components needing this data
 */
export function usePendingProjectsCount() {
  const queryClient = useQueryClient();
  
  // Enhanced debug logging for cache inspection
  if (process.env.NODE_ENV === 'development') {
    const allQueries = queryClient.getQueryCache().getAll();
    const pendingCountQueries = allQueries.filter(query => 
      query.queryKey[0] === ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT
    );
    
    console.log('🔍 React Query Cache Debug:', {
      totalQueries: allQueries.length,
      pendingCountQueries: pendingCountQueries.length,
      allQueryKeys: allQueries.map(q => q.queryKey),
      pendingCountDetails: pendingCountQueries.map(q => ({
        key: q.queryKey,
        state: q.state.status,
        dataUpdatedAt: q.state.dataUpdatedAt,
        observers: q.getObserversCount(),
        isFetching: q.state.isFetching,
        fetchStatus: q.state.fetchStatus
      }))
    });
    
    if (pendingCountQueries.length > 1) {
      console.warn(`⚠️ Multiple pending count queries detected: ${pendingCountQueries.length}`);
    }
  }

  return useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60 * 10, // 10 minutes - very long caching to prevent loops
    gcTime: 1000 * 60 * 15, // Keep in cache for 15 minutes
    refetchOnWindowFocus: false,
    refetchInterval: false, // Explicitly disable polling
    refetchOnMount: 'always', // Always fetch on mount but only once per cache period
    refetchOnReconnect: false, // Prevent refetch on reconnect
    retry: 1, // Limited retries to prevent loops
    enabled: true,
    // Disable structural sharing to prevent re-renders
    structuralSharing: false,
    // Network mode control
    networkMode: 'online',
  });
}