import { useQuery } from "@tanstack/react-query";
import { ReplitUser } from "@shared/schema";

interface UseAuthReturn {
  user: ReplitUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}

/**
 * Hook for accessing authentication state and operations
 */
export function useAuth(): UseAuthReturn {
  // Query to fetch the authenticated user from the server
  const { data: user, isLoading, error } = useQuery<ReplitUser>({
    queryKey: ["/api/auth/me"],
    retry: false,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  /**
   * Initiate login process by redirecting to Replit Auth
   */
  const login = () => {
    window.location.href = "/api/login";
  };

  /**
   * Initiate logout process using proper API call
   */
  const logout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Logout failed');
      }
      
      // Navigate to home page
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: force redirect to clear session
      window.location.href = '/api/auth/logout';
    }
  };

  return {
    user: user || null,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  };
}