import { useEffect } from 'react';

export const useSessionDebug = () => {
  useEffect(() => {
    // Only run in development environment
    if (process.env.NODE_ENV !== 'development') {
      return;
    }

    fetch('/api/debug-session', {
      credentials: 'include'
    })
      .then(res => res.json())
      .then(data => {
        console.log("🔍 Session Debug:", data);
        
        // Additional helpful debug info
        if (!data.hasSession) {
          console.warn("⚠️ No session found - check cookie configuration");
        }
        if (!data.sessionUserId) {
          console.warn("⚠️ Session exists but no userId - check authentication flow");
        }
        if (!data.headers.cookie) {
          console.warn("⚠️ No cookies sent with request - check CORS credentials");
        }
      })
      .catch(err => console.error("Session debug failed", err));
  }, []);
};