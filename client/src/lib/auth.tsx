import { createContext, ReactNode, useContext, useState, useEffect } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User, InsertUser } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "./queryClient";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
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

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  
  const {
    data: user,
    error,
    isLoading: isUserLoading,
    refetch: refetchUser
  } = useQuery<User | null, Error>({
    queryKey: ["/api/auth/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  });

  useEffect(() => {
    // When authentication query is done, remove initial loading state
    if (!isUserLoading) {
      setIsInitialLoading(false);
    }
  }, [isUserLoading]);

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      return apiRequest<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials)
      });
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      toast({
        title: "Login successful",
        description: `Welcome back, ${user.name}!`,
      });
    },
    onError: (error: Error) => {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: InsertUser) => {
      return apiRequest<User>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(userData)
      });
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      toast({
        title: "Registration successful",
        description: `Welcome to Distinkt.co, ${user.name}!`,
      });
    },
    onError: (error: Error) => {
      console.error("Registration error:", error);
      toast({
        title: "Registration failed",
        description: error.message || "Please try again with different information.",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("/api/auth/logout", {
        method: "POST"
      });
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      toast({
        title: "Logged out successfully",
        description: "You have been logged out of your account.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  // Convenience methods for components that don't want to use mutations directly
  const login = async (credentials: LoginData) => {
    await loginMutation.mutateAsync(credentials);
  };

  const register = async (userData: InsertUser) => {
    await registerMutation.mutateAsync(userData);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  // Auto-login is disabled to allow normal login with different accounts
  // If you need to auto-login for development, uncomment the code below
  /*
  useEffect(() => {
    const autoLogin = async () => {
      if (!user && !isUserLoading && !loginMutation.isPending) {
        try {
          // Check if we have a mock admin
          await login({
            email: "admin@distinkt.co",
            password: "admin123"
          });
        } catch (error) {
          console.log("Auto-login failed, please login manually");
        }
      }
    };

    autoLogin();
  }, [user, isUserLoading]);
  */

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isInitialLoading || isUserLoading,
        error,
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

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}