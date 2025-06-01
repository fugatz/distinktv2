import { ContextualHelp } from "@/components/ui/contextual-help";

interface ProfileEditingHelperProps {
  profileData?: {
    name?: string;
    bio?: string;
    companyName?: string;
    website?: string;
    cellPhone?: string;
    businessPhone?: string;
    experience?: string;
    skills?: string[];
    portfolio?: any[];
  };
  variant?: "icon" | "inline" | "floating";
  className?: string;
}

export function ProfileEditingHelper({ 
  profileData, 
  variant = "icon",
  className 
}: ProfileEditingHelperProps) {
  return (
    <ContextualHelp
      context="profile-editing"
      data={profileData}
      variant={variant}
      position="right"
      className={className}
    />
  );
}

export function PortfolioUploadHelper({ 
  portfolioData,
  variant = "inline"
}: {
  portfolioData?: any;
  variant?: "icon" | "inline" | "floating";
}) {
  return (
    <ContextualHelp
      context="portfolio-upload"
      data={portfolioData}
      variant={variant}
      position="bottom"
    />
  );
}

export function DirectorMatchingHelper({ 
  matchingData,
  variant = "icon"
}: {
  matchingData?: {
    projectId?: number;
    matches?: any[];
    criteria?: any;
  };
  variant?: "icon" | "inline" | "floating";
}) {
  return (
    <ContextualHelp
      context="director-matching"
      data={matchingData}
      variant={variant}
      position="left"
    />
  );
}

export function CommunicationHelper({ 
  communicationData,
  variant = "icon"
}: {
  communicationData?: any;
  variant?: "icon" | "inline" | "floating";
}) {
  return (
    <ContextualHelp
      context="communication"
      data={communicationData}
      variant={variant}
      position="top"
    />
  );
}