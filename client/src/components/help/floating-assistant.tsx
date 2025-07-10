import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ContextualHelp } from "@/components/ui/contextual-help";
import { useAuth } from "@/hooks/useAuth";

interface FloatingAssistantProps {
  enabled?: boolean;
  className?: string;
}

export function FloatingAssistant({ enabled = true, className }: FloatingAssistantProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const [contextData, setContextData] = useState<any>(null);
  const [currentContext, setCurrentContext] = useState<string>("general");

  useEffect(() => {
    // Determine context based on current route
    const getContextFromRoute = (path: string) => {
      if (path.includes('/client/profile')) {
        return {
          context: 'profile-editing',
          data: { userType: 'client', profileComplete: !!user }
        };
      }
      
      if (path.includes('/projects/create')) {
        return {
          context: 'project-creation',
          data: { userType: user?.role, isFirstProject: true }
        };
      }
      
      if (path.includes('/projects/') && path.includes('/edit')) {
        return {
          context: 'project-editing',
          data: { userType: user?.role }
        };
      }
      
      if (path.includes('/directors/') && path.includes('/profile')) {
        return {
          context: 'profile-editing',
          data: { userType: 'director', profileComplete: !!user }
        };
      }
      
      if (path.includes('/projects/') && path.includes('/matches')) {
        return {
          context: 'director-matching',
          data: { userType: user?.role }
        };
      }
      
      return {
        context: 'general',
        data: { userType: user?.role, currentPath: path }
      };
    };

    if (enabled && user) {
      const { context, data } = getContextFromRoute(location);
      setCurrentContext(context);
      setContextData(data);
    }
  }, [location, user, enabled]);

  if (!enabled || !user) {
    return null;
  }

  return (
    <ContextualHelp
      context={currentContext}
      data={contextData}
      variant="floating"
      className={className}
    />
  );
}