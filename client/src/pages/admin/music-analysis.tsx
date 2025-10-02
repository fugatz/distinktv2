import { useEffect } from "react";
import { useLocation } from "wouter";

export default function AdminMusicAnalysis() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Preserve any query parameters when redirecting
    const params = new URLSearchParams(window.location.search);
    const queryString = params.toString();
    const redirectPath = queryString 
      ? `/admin/music-personality?${queryString}`
      : '/admin/music-personality';
    
    setLocation(redirectPath);
  }, [setLocation]);

  return null;
}
