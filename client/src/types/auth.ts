import type { ComponentType } from "react";

export type AuthProvider = 'google' | 'apple';

export interface ProviderConfig {
  id: AuthProvider;
  name: string;
  icon: ComponentType<{ className?: string }>;
  redirectUrl: string;
  iconColor?: string;
}
