import { DirectorProfile } from "@shared/schema";

// Define the different types of viewers
export type ProfileViewer = 
  | { type: 'self' }                   // The director viewing their own profile
  | { type: 'admin' }                  // An admin user
  | { type: 'matched-client' }         // A client who has been matched with this director
  | { type: 'public' };                // General public/unmatched clients

/**
 * Returns a filtered director profile based on the viewer's permission level
 * 
 * @param profile The complete director profile
 * @param viewer The type of user viewing the profile
 * @returns A filtered version of the profile with only the fields they should see
 */
export function getVisibleProfileData(profile: DirectorProfile, viewer: ProfileViewer): Partial<DirectorProfile> {
  // Start with a copy of the profile to avoid mutating the original
  const visibleProfile: Partial<DirectorProfile> = { ...profile };
  
  // Fields that should only be visible to the director themselves and admins
  const privateFields = [
    'dayRate',
    'phoneNumber',
    'gender',
    'passports',
    'immigrationStatus',
    'visaDetails',
    'workRestrictions',
    'nationality'
  ];
  
  // Fields that should be visible to matched clients and above
  const restrictedFields = [
    'website',
    'experienceLevel',
    'instagramUrl',
    'snapchatUrl',
    'contactInfo'
  ];
  
  // System/internal fields only visible to admins
  const adminFields = [
    'agreementAccepted',
    'agreementAcceptedDate',
    'agreementAcceptedByAdmin',
    'lastAgreementReminderSent'
  ];
  
  // Apply visibility rules based on viewer type
  if (viewer.type === 'public') {
    // Public viewers see the least information
    [...privateFields, ...restrictedFields, ...adminFields].forEach(field => {
      delete visibleProfile[field as keyof DirectorProfile];
    });
  } 
  else if (viewer.type === 'matched-client') {
    // Matched clients can see restricted fields but not private fields
    [...privateFields, ...adminFields].forEach(field => {
      delete visibleProfile[field as keyof DirectorProfile];
    });
  }
  else if (viewer.type === 'self') {
    // Directors can see everything except admin fields
    adminFields.forEach(field => {
      delete visibleProfile[field as keyof DirectorProfile];
    });
  }
  // Admin users can see everything, so no fields are removed
  
  return visibleProfile;
}

/**
 * Determines what type of viewer a user is in relation to a director profile
 */
export function determineViewerType(
  viewerId: number | undefined, 
  viewerRole: string | undefined,
  profileUserId: number,
  isMatched: boolean = false
): ProfileViewer {
  if (!viewerId) {
    return { type: 'public' };
  }
  
  if (viewerRole === 'admin') {
    return { type: 'admin' };
  }
  
  if (viewerId === profileUserId) {
    return { type: 'self' };
  }
  
  if (viewerRole === 'client' && isMatched) {
    return { type: 'matched-client' };
  }
  
  return { type: 'public' };
}