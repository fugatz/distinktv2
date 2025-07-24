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

interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  loginWithReplit: () => void;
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
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' });
        if (!response.ok) {
          if (response.status === 401) {
            // Not authenticated, try the traditional auth endpoint
            const traditionalResponse = await fetch('/api/user', { credentials: 'include' });
            if (traditionalResponse.ok) {
              return traditionalResponse.json();
            }
            return null;
          }
          throw new Error('Failed to fetch user data');
        }
        return response.json();
      } catch (error) {
        console.error('Error fetching user:', error);
        return null;
      }
    },
    retry: false,
    // The request may 401 when not logged in and that's expected
    gcTime: 0, // Don't cache errors
  });
  
  // Regular password login
  const login = async (credentials: LoginCredentials) => {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }
    
    // Get the user data from the response
    const userData = await response.json();
    
    // Safari workaround: store session token for Replit environments
    if (userData.sessionToken && navigator.userAgent.includes('Safari')) {
      localStorage.setItem('safari-session-token', userData.sessionToken);
      console.log('🍎 Safari: Stored session token for cookie workaround');
    }
    
    // Refresh user data after successful login
    await refetch();
    
    // Return the user data for additional processing
    return userData;
  };
  
  // Replit OpenID connect flow
  const loginWithReplit = () => {
    window.location.href = "/api/login";
  };
  
  // Logout mutation - this will clear the session
  const logout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Logout failed');
      }
      
      // Clear user data from React Query cache
      await refetch();
      
      // Navigate to home page
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: force redirect to clear session
      window.location.href = '/api/auth/logout';
    }
  };

  // Values provided to consumers
  const value = {
    user: user || null,
    isLoading,
    error: error || null,
    login,
    loginWithReplit,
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