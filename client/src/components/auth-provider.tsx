import React, { createContext, ReactNode, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { ReplitUser } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: ReplitUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  
  // Query to fetch the authenticated user from the server
  const { data: user, isLoading, error } = useQuery<ReplitUser>({
    queryKey: ["/api/auth/me"],
    retry: false,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  /**
   * Redirect to Replit Auth login
   */
  const login = () => {
    window.location.href = "/api/login";
  };

  /**
   * Redirect to Replit Auth logout
   */
  const logout = () => {
    window.location.href = "/api/logout";
  };

  // If there's an error fetching the user, show a toast
  React.useEffect(() => {
    if (error) {
      toast({
        title: "Authentication Error",
        description: "There was a problem verifying your authentication. Please try logging in again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}