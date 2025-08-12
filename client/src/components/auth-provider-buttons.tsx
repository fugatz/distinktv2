import { Button } from "@/components/ui/button";
import { FcGoogle } from "react-icons/fc";

interface AuthProviderButtonsProps {
  className?: string;
}

// TikTok Logo Component
function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      className={className}
      fill="currentColor"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-.88-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.04-.1z"/>
    </svg>
  );
}

export function AuthProviderButtons({ className }: AuthProviderButtonsProps) {
  const handleGoogleAuth = () => {
    window.location.href = "/auth/google";
  };
  
  const handleTikTokAuth = () => {
    window.location.href = "/api/auth/tiktok";
  };
  
  const handleReplitAuth = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className={`flex flex-col gap-2 ${className || ""}`}>
      <Button
        variant="outline"
        type="button"
        onClick={handleGoogleAuth}
        className="flex items-center justify-center gap-2"
      >
        <FcGoogle className="h-5 w-5" />
        <span>Continue with Google</span>
      </Button>
      
      <Button
        variant="outline"
        type="button"
        onClick={handleTikTokAuth}
        className="flex items-center justify-center gap-2 bg-black text-white hover:bg-gray-800"
      >
        <TikTokIcon className="h-5 w-5 text-white" />
        <span>Continue with TikTok</span>
      </Button>
    </div>
  );
}