import React, { createContext, useContext, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";

// Define the User type based on Replit Auth user structure
interface User {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

// Auth context interface
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  login: () => void;
  logout: () => void;
}

// Create the auth context
const AuthContext = createContext<AuthContextType | null>(null);

// Auth provider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  // Get the current user's data
  const { 
    data: user, 
    isLoading, 
    error 
  } = useQuery({
    queryKey: [API_ROUTES.REPLIT_USER],
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Login mutation redirects to Replit's authentication page
  const login = () => {
    window.location.href = API_ROUTES.REPLIT_LOGIN;
  };

  // Logout mutation
  const logout = () => {
    window.location.href = API_ROUTES.REPLIT_LOGOUT;
  };

  // Provide the authentication context
  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for using auth context
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  
  return context;
}