import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { PerformanceMonitor } from "./performance";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest<T = any>(
  method: string,
  url: string,
  data?: any
): Promise<T> {
  return PerformanceMonitor.measureAsync(`API ${method} ${url}`, async () => {
    // Create headers object
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    // Safari workaround: add session token for Replit environments
    if (navigator.userAgent.includes('Safari')) {
      const sessionToken = localStorage.getItem('safari-session-token');
      if (sessionToken) {
        headers['X-Session-Token'] = sessionToken;
      }
    }
    
    // Create options object with correct method and credentials
    const options: RequestInit = {
      method,
      headers,
      credentials: "include",
    };
    
    // Add body for non-GET requests if data is provided
    if (method !== 'GET' && data !== undefined) {
      options.body = JSON.stringify(data);
    }
    
    try {
      const res = await fetch(url, options);
    
      // Check if response is OK
      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        let errorMessage = res.statusText;
        
        // Parse error message based on content type
      try {
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
        } else {
          // For HTML or text responses, extract a simpler error message
          const text = await res.text();
          // Avoid showing HTML in error messages
          if (text.includes('<!DOCTYPE') || text.includes('<html')) {
            errorMessage = `Server returned HTML instead of JSON (Status: ${res.status})`;
          } else {
            errorMessage = text || errorMessage;
          }
        }
      } catch (parseError) {
        console.error('Error parsing error response:', parseError);
      }
      
      throw new Error(`${res.status}: ${errorMessage}`);
    }
    
      // For successful responses, handle empty responses correctly
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await res.json();
      } else {
        // If response isn't JSON, return empty object as fallback
        console.warn('Response is not JSON:', url);
        return {} as T;
      }
    } catch (error) {
      console.error('API request error:', error);
      throw error;
    }
  });
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    
    // Create headers object for Safari workaround
    const headers: Record<string, string> = {};
    
    // Safari workaround: add session token for Replit environments
    if (navigator.userAgent.includes('Safari')) {
      const sessionToken = localStorage.getItem('safari-session-token');
      if (sessionToken) {
        headers['X-Session-Token'] = sessionToken;
      }
    }
    
    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
      headers,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      refetchOnMount: false, // Prevent refetch on component mount if cache exists
      refetchOnReconnect: false, // Prevent refetch on network reconnect
      staleTime: 1000 * 60 * 10, // 10 minutes - much longer stale time
      retry: false,
      gcTime: 1000 * 60 * 10, // Keep data in cache for 10 minutes
      networkMode: 'always',
    },
    mutations: {
      retry: false,
    },
  },
});
