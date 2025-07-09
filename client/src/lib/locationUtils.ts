// Location calculation and validation utilities

export interface LocationPoint {
  lat: number;
  lng: number;
}

export type LocationStrategy = "anywhere" | "inclusive" | "exclusive" | "home_base_only";

/**
 * Calculate distance between two geographic points using Haversine formula
 * @returns Distance in kilometers
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Check if talent can work in a specific location based on their strategy
 */
export function canTalentWorkInLocation(
  talentStrategy: LocationStrategy,
  projectCountry: string,
  talentPreferredCountries: string[],
  talentExcludedCountries: string[],
  talentHomeLat?: number,
  talentHomeLng?: number,
  talentMaxDistance?: number,
  projectLat?: number,
  projectLng?: number,
  remoteWorkAvailable?: boolean
): boolean {
  // If remote work is available and project allows remote, always true
  if (remoteWorkAvailable && projectCountry === "REMOTE") {
    return true;
  }

  switch (talentStrategy) {
    case "anywhere":
      return true;
      
    case "inclusive":
      return talentPreferredCountries.includes(projectCountry);
      
    case "exclusive":
      return !talentExcludedCountries.includes(projectCountry);
      
    case "home_base_only":
      if (!talentHomeLat || !talentHomeLng || !projectLat || !projectLng) {
        return false; // Can't calculate without coordinates
      }
      const distance = calculateDistance(talentHomeLat, talentHomeLng, projectLat, projectLng);
      return distance <= (talentMaxDistance || 0);
      
    default:
      return false;
  }
}

/**
 * Calculate location compatibility score (0-1) for AI matching
 */
export function calculateLocationCompatibility(
  talentStrategy: LocationStrategy,
  projectCountry: string,
  talentPreferredCountries: string[],
  talentExcludedCountries: string[],
  talentHomeLat?: number,
  talentHomeLng?: number,
  talentMaxDistance?: number,
  projectLat?: number,
  projectLng?: number,
  remoteWorkAvailable?: boolean,
  projectAllowsRemote?: boolean
): number {
  // Perfect match if both support remote
  if (remoteWorkAvailable && projectAllowsRemote) {
    return 1.0;
  }

  // Check if talent can work in location at all
  const canWork = canTalentWorkInLocation(
    talentStrategy,
    projectCountry,
    talentPreferredCountries,
    talentExcludedCountries,
    talentHomeLat,
    talentHomeLng,
    talentMaxDistance,
    projectLat,
    projectLng,
    remoteWorkAvailable
  );

  if (!canWork) {
    return 0;
  }

  // Calculate score based on strategy
  switch (talentStrategy) {
    case "anywhere":
      return 0.8; // Good but not perfect (travel required)
      
    case "inclusive":
      // Higher score if it's in their preferred list
      const preferredIndex = talentPreferredCountries.indexOf(projectCountry);
      if (preferredIndex === 0) return 1.0; // First choice
      if (preferredIndex > 0) return 0.9; // Other preferred
      return 0;
      
    case "exclusive":
      return 0.7; // Allowed but not necessarily preferred
      
    case "home_base_only":
      if (!talentHomeLat || !talentHomeLng || !projectLat || !projectLng || !talentMaxDistance) {
        return 0;
      }
      // Score based on distance (closer = higher score)
      const distance = calculateDistance(talentHomeLat, talentHomeLng, projectLat, projectLng);
      const ratio = 1 - (distance / talentMaxDistance);
      return Math.max(0, Math.min(1, ratio));
      
    default:
      return 0;
  }
}

/**
 * Validate location strategy data consistency
 */
export function validateLocationStrategy(
  strategy: LocationStrategy,
  preferredCountries: string[],
  excludedCountries: string[],
  homeBaseCity?: string,
  maxTravelDistance?: number
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Home base is always required
  if (!homeBaseCity) {
    errors.push("Home base city is required for all talent");
  }

  switch (strategy) {
    case "anywhere":
      // No additional validation needed
      break;
      
    case "inclusive":
      if (preferredCountries.length === 0) {
        errors.push("At least one preferred country must be selected for inclusive strategy");
      }
      break;
      
    case "exclusive":
      // Excluded countries can be empty (means everywhere is ok)
      break;
      
    case "home_base_only":
      if (!maxTravelDistance || maxTravelDistance <= 0) {
        errors.push("Maximum travel distance must be specified for home-base-only strategy");
      }
      break;
  }

  // Check for conflicts
  const overlap = preferredCountries.filter(c => excludedCountries.includes(c));
  if (overlap.length > 0) {
    errors.push(`Countries cannot be both preferred and excluded: ${overlap.join(", ")}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Get human-readable description of location strategy
 */
export function getLocationStrategyDescription(
  strategy: LocationStrategy,
  preferredCountries: string[],
  excludedCountries: string[],
  homeBaseCity?: string,
  maxTravelDistance?: number,
  remoteWorkAvailable?: boolean
): string {
  let description = "";

  switch (strategy) {
    case "anywhere":
      description = "Available to work anywhere in the world";
      break;
      
    case "inclusive":
      description = `Available to work in: ${preferredCountries.join(", ")}`;
      break;
      
    case "exclusive":
      if (excludedCountries.length === 0) {
        description = "Available to work anywhere";
      } else {
        description = `Available worldwide except: ${excludedCountries.join(", ")}`;
      }
      break;
      
    case "home_base_only":
      description = `Available within ${maxTravelDistance}km of ${homeBaseCity}`;
      break;
  }

  if (remoteWorkAvailable) {
    description += " (Remote work available)";
  }

  return description;
}