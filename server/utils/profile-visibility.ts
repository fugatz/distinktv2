/**
 * Utility functions to control profile data visibility based on viewer role
 */
import { DirectorProfile, User } from '@shared/schema';

// Create a simplified User type for the filter function
type SimpleUser = {
  id: number;
  role: string;
};

type ViewerType = 'public' | 'self' | 'admin' | 'client';

// Fields visible to the public (e.g., homepage, director showcase)
const PUBLIC_FIELDS = [
  'id',
  'bio',
  'location',
  'website',
  'experienceLevel',
  'reelUrl',
  'reelThumbnailUrl',
  'photoUrl',
  'gender',
  'nationality',
  'instagramUrl',
  'portfolioUrls',
  'extendedBio',
  'pressContent'
];

// Fields visible to clients (all public fields + project-relevant info)
const CLIENT_FIELDS = [
  ...PUBLIC_FIELDS,
  'availableForWork',
  'territories' 
];

// Extra fields only visible to the director themselves and admins
const PRIVATE_FIELDS = [
  'userId',
  'dayRate',
  'passports',
  'phoneNumber',
  'snapchatUrl',
  'immigrationStatus',
  'agreementAccepted',
  'agreementAcceptedDate',
  'agreementAcceptedByAdmin',
  'lastAgreementReminderSent',
  'spotifyUsername',
  'allowPlaylistAnalysis',
  'contactInfo',
  'visaDetails',
  'workRestrictions',
  // Location preference fields
  'locationStrategy',
  'preferredCountries',
  'excludedCountries',
  'homeBaseCountry',
  'homeBaseCity',
  'homeBaseLat',
  'homeBaseLng',
  'maxTravelDistance',
  'remoteWorkAvailable',
  'locationNotes'
];

// All fields
const ALL_FIELDS = [...PUBLIC_FIELDS, ...CLIENT_FIELDS, ...PRIVATE_FIELDS];

/**
 * Determines the viewer type based on the current user and the profile being viewed
 */
function determineViewerType(currentUser: SimpleUser | null, directorProfile: DirectorProfile): ViewerType {
  if (!currentUser) {
    return 'public';
  }
  
  if (currentUser.role === 'admin') {
    return 'admin';
  }
  
  if (currentUser.id === directorProfile.userId) {
    return 'self';
  }
  
  if (currentUser.role === 'client') {
    return 'client';
  }
  
  return 'public';
}

/**
 * Filters a director profile based on the viewer type
 * Returns only the fields that should be visible to that type of viewer
 */
export function filterDirectorProfileForViewer(
  directorProfile: DirectorProfile,
  currentUser: SimpleUser | null
): Partial<DirectorProfile> {
  const viewerType = determineViewerType(currentUser, directorProfile);
  
  // Create a new object with only the allowed fields
  const filteredProfile: Partial<DirectorProfile> = {};
  
  // Determine which fields should be visible
  let visibleFields: string[];
  
  switch (viewerType) {
    case 'self':
    case 'admin':
      // Director themselves and admins can see everything
      visibleFields = ALL_FIELDS;
      break;
    case 'client':
      // Clients can see public fields + some additional fields
      visibleFields = CLIENT_FIELDS;
      break;
    case 'public':
    default:
      // Public viewers only see basic info
      visibleFields = PUBLIC_FIELDS;
      break;
  }
  
  // Copy only the visible fields to the filtered profile
  for (const field of visibleFields) {
    if (field in directorProfile) {
      // Type-safe way to copy properties
      switch (field) {
        case 'id': filteredProfile.id = directorProfile.id; break;
        case 'userId': filteredProfile.userId = directorProfile.userId; break;
        case 'bio': filteredProfile.bio = directorProfile.bio; break;
        case 'location': filteredProfile.location = directorProfile.location; break;
        case 'website': filteredProfile.website = directorProfile.website; break;
        case 'availableForWork': filteredProfile.availableForWork = directorProfile.availableForWork; break;
        case 'experienceLevel': filteredProfile.experienceLevel = directorProfile.experienceLevel; break;
        case 'portfolioUrls': filteredProfile.portfolioUrls = directorProfile.portfolioUrls; break;
        case 'reelUrl': filteredProfile.reelUrl = directorProfile.reelUrl; break;
        case 'reelThumbnailUrl': filteredProfile.reelThumbnailUrl = directorProfile.reelThumbnailUrl; break;
        case 'photoUrl': filteredProfile.photoUrl = directorProfile.photoUrl; break;
        case 'gender': filteredProfile.gender = directorProfile.gender; break;
        case 'nationality': filteredProfile.nationality = directorProfile.nationality; break;
        case 'territories': filteredProfile.territories = directorProfile.territories; break;
        case 'dayRate': filteredProfile.dayRate = directorProfile.dayRate; break;
        case 'passports': filteredProfile.passports = directorProfile.passports; break;
        case 'instagramUrl': filteredProfile.instagramUrl = directorProfile.instagramUrl; break;
        case 'snapchatUrl': filteredProfile.snapchatUrl = directorProfile.snapchatUrl; break;
        case 'phoneNumber': filteredProfile.phoneNumber = directorProfile.phoneNumber; break;
        case 'immigrationStatus': filteredProfile.immigrationStatus = directorProfile.immigrationStatus; break;
        case 'agreementAccepted': filteredProfile.agreementAccepted = directorProfile.agreementAccepted; break;
        case 'agreementAcceptedDate': filteredProfile.agreementAcceptedDate = directorProfile.agreementAcceptedDate; break;
        case 'agreementAcceptedByAdmin': filteredProfile.agreementAcceptedByAdmin = directorProfile.agreementAcceptedByAdmin; break;
        case 'lastAgreementReminderSent': filteredProfile.lastAgreementReminderSent = directorProfile.lastAgreementReminderSent; break;
        case 'spotifyUsername': filteredProfile.spotifyUsername = directorProfile.spotifyUsername; break;
        case 'allowPlaylistAnalysis': filteredProfile.allowPlaylistAnalysis = directorProfile.allowPlaylistAnalysis; break;
        case 'pressContent': filteredProfile.pressContent = directorProfile.pressContent; break;
        case 'extendedBio': filteredProfile.extendedBio = directorProfile.extendedBio; break;
        case 'contactInfo': filteredProfile.contactInfo = directorProfile.contactInfo; break;
        case 'visaDetails': filteredProfile.visaDetails = directorProfile.visaDetails; break;
        case 'workRestrictions': filteredProfile.workRestrictions = directorProfile.workRestrictions; break;
        // Location preference fields
        case 'locationStrategy': filteredProfile.locationStrategy = directorProfile.locationStrategy; break;
        case 'preferredCountries': filteredProfile.preferredCountries = directorProfile.preferredCountries; break;
        case 'excludedCountries': filteredProfile.excludedCountries = directorProfile.excludedCountries; break;
        case 'homeBaseCountry': filteredProfile.homeBaseCountry = directorProfile.homeBaseCountry; break;
        case 'homeBaseCity': filteredProfile.homeBaseCity = directorProfile.homeBaseCity; break;
        case 'homeBaseLat': filteredProfile.homeBaseLat = directorProfile.homeBaseLat; break;
        case 'homeBaseLng': filteredProfile.homeBaseLng = directorProfile.homeBaseLng; break;
        case 'maxTravelDistance': filteredProfile.maxTravelDistance = directorProfile.maxTravelDistance; break;
        case 'remoteWorkAvailable': filteredProfile.remoteWorkAvailable = directorProfile.remoteWorkAvailable; break;
        case 'locationNotes': filteredProfile.locationNotes = directorProfile.locationNotes; break;
      }
    }
  }
  
  return filteredProfile;
}