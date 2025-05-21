import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

export type User = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
};

/**
 * Hook for accessing authentication state and operations
 */
export function useAuth() {
  const { 
    data: user,
    isLoading, 
    error,
    refetch 
  } = useQuery<User | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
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

  /**
   * Refresh the user data
   */
  const refreshUser = async () => {
    await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
  };

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
  };
}