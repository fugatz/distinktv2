import React, { ReactNode } from 'react';
import { TeamProvider as TeamContextProvider } from '@/hooks/use-team';
import { useAuth } from '@/components/auth-provider';

interface TeamProviderProps {
  children: ReactNode;
}

// This wrapper provider automatically passes the client profile ID to the Team Provider
// If the user is not a client, it will still render the children but without team functionality
export const TeamProvider: React.FC<TeamProviderProps> = ({ children }) => {
  const { user } = useAuth();
  
  // If user is a client, pass their client profile ID to the team provider
  const clientProfileId = user?.role === 'client' ? user.clientProfileId : undefined;
  
  return (
    <TeamContextProvider clientProfileId={clientProfileId}>
      {children}
    </TeamContextProvider>
  );
};