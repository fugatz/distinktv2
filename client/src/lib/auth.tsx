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
  registerMutation: UseMutationResult<User, Error, InsertUser>;
  login: (credentials: LoginData) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: InsertUser) => Promise<void>;
};

type LoginData = {
  email: string;
  password: string;
};

// Create the context
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  // Query to get the current logged-in user using unified endpoint
  const {
    data,
    error,
    isLoading: isUserLoading,
    refetch: refetchUser
  } = useQuery<{ user: NormalizedUser | null }, Error>({
    queryKey: ["/api/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchInterval: false, // Disable automatic refetching
    networkMode: 'always', // Always make request even if offline
  });

  const user = data?.user || null;

  // Remove loading state once user query completes
  useEffect(() => {
    if (!isUserLoading) {
      // Add a small delay to prevent flash
      const timer = setTimeout(() => {
        setIsInitialLoading(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isUserLoading]);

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
    onSuccess: (user) => {
      // Invalidate the unified auth query to refetch user data
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      // Preload common queries to reduce loading times
      queryClient.invalidateQueries({ queryKey: ["/api/directors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/director/projects"] });
      
      toast({
        title: "Login successful",
        description: `Welcome back, ${user.name}!`,
      });
    },
    onError: (error) => {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive",
      });
    },
  });

  // Registration mutation
  const registerMutation = useMutation<User, Error, InsertUser>({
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
        const errorText = await response.text();
        throw new Error(errorText || "Registration failed");
      }
      
      return response.json();
    },
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      toast({
        title: "Registration successful",
        description: `Welcome to Distinkt.co, ${user.name}!`,
      });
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

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isInitialLoading || isUserLoading,
        error,
        isLoggedIn: !!user,
        loginMutation,
        logoutMutation,
        registerMutation,
        login,
        logout,
        register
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