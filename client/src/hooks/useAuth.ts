import { useQuery } from "@tanstack/react-query";
import { ReplitUser } from "@shared/schema";

export function useAuth() {
  const { 
    data: user,
    isLoading,
    error,
    refetch
  } = useQuery<ReplitUser | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  return {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    refetch
  };
}