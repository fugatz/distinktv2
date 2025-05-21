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
   * Initiate logout process by redirecting to Replit Auth
   */
  const logout = () => {
    window.location.href = "/api/logout";
  };

  return {
    user: user || null,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  };
}