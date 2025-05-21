import React, { createContext, useContext, ReactNode } from "react";
import { useQuery, useMutation, UseQueryResult } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Define user type - this should match what comes from your backend
interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  role?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// AuthProvider component
function AuthProviderComponent({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  
  // Fetch the current user
  const {
    data: user,
    error,
    isLoading,
    refetch,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/auth/user"],
    retry: false,
    // The request may 401 when not logged in and that's expected
    gcTime: 0, // Don't cache errors
  });
  
  // Login mutation - this will navigate to the Replit OpenID connect flow
  const login = () => {
    window.location.href = "/api/login";
  };
  
  // Logout mutation - this will clear the session
  const logout = () => {
    window.location.href = "/api/logout";
  };

  // Values provided to consumers
  const value = {
    user: user || null,
    isLoading,
    error: error || null,
    login,
    logout,
  };
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook for using auth context
function useAuthHook() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  
  return context;
}

// Exported values
export const AuthProvider = AuthProviderComponent;
export const useAuth = useAuthHook;