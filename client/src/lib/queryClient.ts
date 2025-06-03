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
    // Create options object with correct method and credentials
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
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
    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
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
      staleTime: 30000, // 30 seconds to match session cache
      retry: false,
      gcTime: 1000 * 60 * 5, // Keep data in cache for 5 minutes
      networkMode: 'always',
    },
    mutations: {
      retry: false,
    },
  },
});
