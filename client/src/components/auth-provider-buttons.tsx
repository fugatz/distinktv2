import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FcGoogle } from "react-icons/fc";
import { SiApple } from "react-icons/si";
import type { AuthProvider, ProviderConfig } from "@/types/auth";

interface AuthProviderButtonsProps {
  className?: string;
  role?: 'client' | 'director' | 'photographer' | 'editor' | 'creator';
  onAuthStart?: (provider: AuthProvider) => void;
  onAuthError?: (provider: AuthProvider, error: Error) => void;
}

// Provider configuration - easy to add new providers
const AUTH_PROVIDERS: ProviderConfig[] = [
  {
    id: 'google',
    name: 'Continue with Google',
    icon: FcGoogle,
    redirectUrl: '/auth/google',
  },
  // Ready to add Apple Sign In:
  // {
  //   id: 'apple',
  //   name: 'Continue with Apple',
  //   icon: SiApple,
  //   redirectUrl: '/auth/apple',
  //   iconColor: 'text-black',
  // },
];

export function AuthProviderButtons({ 
  className,
  role,
  onAuthStart,
  onAuthError 
}: AuthProviderButtonsProps) {
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const handleAuth = async (provider: ProviderConfig) => {
    try {
      setLoadingProvider(provider.id);
      onAuthStart?.(provider.id);
      
      // Build redirect URL with role parameter if provided
      const redirectUrl = role 
        ? `${provider.redirectUrl}?role=${role}`
        : provider.redirectUrl;
      
      window.location.href = redirectUrl;
    } catch (error) {
      setLoadingProvider(null);
      onAuthError?.(provider.id, error as Error);
      console.error(`${provider.name} auth error:`, error);
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${className || ""}`}>
      {AUTH_PROVIDERS.map((provider) => {
        const Icon = provider.icon;
        const isLoading = loadingProvider === provider.id;
        
        return (
          <Button
            key={provider.id}
            variant="outline"
            type="button"
            onClick={() => handleAuth(provider)}
            disabled={loadingProvider !== null}
            className={`flex items-center justify-center gap-2 relative ${isLoading ? 'opacity-70 cursor-wait' : ''}`}
            data-testid={`button-auth-${provider.id}`}
          >
            {isLoading ? (
              <div 
                className="h-5 w-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" 
                data-testid={`spinner-auth-${provider.id}`}
              />
            ) : (
              <Icon className={`h-5 w-5 ${provider.iconColor || ''}`} />
            )}
            <span>{provider.name}</span>
          </Button>
        );
      })}
    </div>
  );
}
