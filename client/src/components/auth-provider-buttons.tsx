import { Button } from "@/components/ui/button";
import { FcGoogle } from "react-icons/fc";
import { SiApple } from "react-icons/si";

interface AuthProviderButtonsProps {
  className?: string;
}

export function AuthProviderButtons({ className }: AuthProviderButtonsProps) {
  const handleGoogleAuth = () => {
    window.location.href = "/auth/google";
  };

  const handleAppleAuth = () => {
    window.location.href = "/auth/apple";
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
        onClick={handleAppleAuth}
        className="flex items-center justify-center gap-2 bg-black text-white hover:bg-gray-800"
      >
        <SiApple className="h-5 w-5" />
        <span>Continue with Apple</span>
      </Button>
    </div>
  );
}