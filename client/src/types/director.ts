// Types for director profile
export interface DirectorTag {
  id: number;
  name: string;
  category: string;
  type: string;
}

export interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  category: "features" | "commercials" | "music_videos" | "short_films" | "documentaries" | "press" | "other";
  thumbnailUrl: string;
  imageUrl?: string;
  videoUrl?: string;
  clientName?: string;
  year?: number;
  featured?: boolean;
  sortOrder?: number;
}

export interface Award {
  name: string;
  year: number;
}

export interface VisaDetail {
  country: string;
  type: string;
  expiration: string;
}

export interface DirectorProfile {
  id: number;
  userId: number;
  name: string;
  bio: string;
  extendedBio: string | null;
  pressContent: string | null;
  contactInfo: string | null;
  location: string;
  website?: string;
  profileImageUrl?: string;
  photoUrl?: string;
  availableForWork: boolean;
  experienceLevel: string;
  yearsExperience?: number;
  travelWillingness?: string;
  tags: DirectorTag[];
  reelUrl?: string;
  reelThumbnailUrl?: string;
  instagramUrl?: string;
  phoneNumber?: string;
  portfolio: PortfolioItem[];
  clients: string[];
  awards?: Award[];
  agreementAccepted?: boolean;
  agreementAcceptedDate?: Date | string | null;
  musicPreferences?: string[];
  visualReferences?: string[];
  // Citizenship and work authorization fields
  nationality?: string;
  territories?: string;
  passports?: string[];
  immigrationStatus?: string;
  visaDetails?: VisaDetail[];
  workRestrictions?: string;
}