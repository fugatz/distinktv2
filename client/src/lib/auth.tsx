import { createContext, ReactNode, useContext, useState, useEffect } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User, InsertUser } from "@shared/schema";
import { getQueryFn, queryClient } from "./queryClient";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";

type NormalizedUser = {
  id: number;
  email: string;
  role: string;
  name: string | null;
  profileImageUrl: string | null;
  verified: boolean | null;
  status: string;
  createdAt: Date;
};

type AuthContextType = {
  user: NormalizedUser | null;
  isLoading: boolean;
  error: Error | null;
  isLoggedIn: boolean;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<{success: boolean, message: string, user: any, requiresVerification?: boolean}, Error, InsertUser>;
  changePasswordMutation: UseMutationResult<{message: string}, Error, ChangePasswordData>;
  login: (credentials: LoginData) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: InsertUser) => Promise<void>;
  changePassword: (data: ChangePasswordData) => Promise<void>;
};

type LoginData = {
  email: string;
  password: string;
};

type ChangePasswordData = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

// Create the context
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  
  // Query to get the current logged-in user using unified endpoint with cancellation
  const {
    data,
    error,
    isLoading: isUserLoading,
    refetch: refetchUser
  } = useQuery<{ user: NormalizedUser | null }, Error>({
    queryKey: ["/api/me"],
    queryFn: async ({ signal }) => {
      const response = await fetch('/api/me', { 
        credentials: 'include',
        cache: 'no-store', // HARDENED: Force fresh auth data
        signal,
        headers: {
          'Accept': 'application/json',
        }
      });
      
      if (response.status === 401) {
        // Not authenticated, return null user without error
        return { user: null };
      }
      
      if (!response.ok) {
        throw new Error(`Failed to fetch user data: ${response.status}`);
      }
      
      const result = await response.json();
      // /api/me returns { authenticated: boolean, user: User | null }
      if (result?.authenticated && result?.user) {
        return { user: result.user };
      } else {
        return { user: null };
      }
    },
    retry: (failureCount, error) => {
      // Don't retry on authentication errors (401), only on network errors
      if (error.message?.includes('401')) {
        return false;
      }
      // Retry up to 2 times on network errors
      return failureCount < 2;
    },
    retryDelay: 1000, // Wait 1 second between retries
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true, // FIXED: Refetch when connection is restored
    refetchInterval: false,
    networkMode: 'online', // FIXED: Only fetch when online to prevent network errors
  });

  const user = data?.user || null;

  // Login mutation
  const loginMutation = useMutation<User, Error, LoginData>({
    mutationFn: async (credentials) => {
      const response = await fetch(API_ROUTES.LOGIN, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Login failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Login successful, response data:", data);
      
      // HARDENED: Check consistent response contract - handle both old and new response formats
      const responseUser = (data as any).user || data;
      if (responseUser?.id) {
        const user = responseUser;
        
        // Set user data in cache with correct format for /api/me
        queryClient.setQueryData(["/api/me"], { authenticated: true, user });
        
        // Force a refetch after a short delay to ensure session persistence
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ["/api/me"] });
          // Also invalidate profile-related queries to ensure fresh data
          queryClient.invalidateQueries({ queryKey: ["/api/director/profile/current"] });
          queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
          queryClient.invalidateQueries({ queryKey: ["/api/photographer/profile"] });
          queryClient.invalidateQueries({ queryKey: ["/api/editor/profile/current"] });
        }, 100);
        
        toast({
          title: "Login successful",
          description: `Welcome back${user?.name ? `, ${user.name}` : ""}!`,
        });
      } else {
        throw new Error((data as any).message || "Login response missing required data");
      }
    },
    onError: (error) => {
      console.error("Login error:", error);
      let errorMessage = error.message || "Please check your credentials and try again.";
      
      // Handle specific verification error
      if (error.message?.includes("verify your email")) {
        errorMessage = "Please check your email and click the verification link before logging in.";
      }
      
      toast({
        title: "Login failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Registration mutation - updated for email verification flow
  const registerMutation = useMutation<{success: boolean, message: string, user: any, requiresVerification?: boolean}, Error, InsertUser>({
    mutationFn: async (userData) => {
      const response = await fetch(API_ROUTES.REGISTER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Registration failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Registration response:", data);
      
      if (data.requiresVerification) {
        // Email verification required - don't log user in yet
        toast({
          title: "Registration successful!",
          description: "Please check your email to verify your account before logging in.",
          duration: 8000,
        });
      } else {
        // Auto-login case (for social auth or if verification is disabled)
        queryClient.setQueryData(["/api/me"], { user: data.user });
        
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ["/api/me"] });
          queryClient.invalidateQueries({ queryKey: ["/api/director/profile/current"] });
          queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
          queryClient.invalidateQueries({ queryKey: ["/api/photographer/profile"] });
          queryClient.invalidateQueries({ queryKey: ["/api/editor/profile/current"] });
        }, 100);
        
        toast({
          title: "Registration successful",
          description: `Welcome to Distinkt.co, ${data.user.name}!`,
        });
      }
    },
    onError: (error) => {
      console.error("Registration error:", error);
      toast({
        title: "Registration failed",
        description: error.message || "Please try again with different information.",
        variant: "destructive",
      });
    },
  });

  // Logout mutation
  const logoutMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      const response = await fetch(API_ROUTES.LOGOUT, {
        method: "POST",
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Logout failed");
      }
    },
    onSuccess: () => {
      // Immediately clear auth state
      queryClient.setQueryData(["/api/me"], { user: null });
      // Clear all cached queries to prevent stale data
      queryClient.clear();
      // Navigate to home page immediately
      window.location.href = '/';
    },
    onError: (error) => {
      toast({
        title: "Logout failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  // Change password mutation
  const changePasswordMutation = useMutation<{message: string}, Error, ChangePasswordData>({
    mutationFn: async (data) => {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = "Password change failed";
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }
      
      return response.json();
    },
    onSuccess: (result) => {
      toast({
        title: "Password updated",
        description: result.message || "Your password has been successfully updated.",
      });
    },
    onError: (error) => {
      console.error("Password change error:", error);
      toast({
        title: "Password change failed",
        description: error.message || "Please check your current password and try again.",
        variant: "destructive",
      });
    },
  });

  // Convenience methods for components
  const login = async (credentials: LoginData) => {
    await loginMutation.mutateAsync(credentials);
  };

  const register = async (userData: InsertUser) => {
    await registerMutation.mutateAsync(userData);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const changePassword = async (data: ChangePasswordData) => {
    await changePasswordMutation.mutateAsync(data);
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isUserLoading,
        error,
        isLoggedIn: !!user,
        loginMutation,
        logoutMutation,
        registerMutation,
        changePasswordMutation,
        login,
        logout,
        register,
        changePassword
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook for accessing auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Export the context for type declarations
export { AuthContext };