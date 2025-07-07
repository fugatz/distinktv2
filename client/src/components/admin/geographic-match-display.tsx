import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { MapPin, Plane, Wifi, DollarSign } from "lucide-react";

// Constants
const MAX_VISIBLE_REGIONS = 3;
const SCORE_THRESHOLDS = {
  HIGH: 80,
  MEDIUM: 60,
} as const;

// Enums for better type safety
const TRAVEL_WILLINGNESS = {
  INTERNATIONAL: "international",
  NATIONAL: "national",
  REGIONAL: "regional",
  LOCAL: "local",
} as const;

type TravelWillingness =
  (typeof TRAVEL_WILLINGNESS)[keyof typeof TRAVEL_WILLINGNESS];

// Simplified and consolidated interfaces
interface DirectorProfile {
  name?: string;
  location?: string;
  territories?: string[];
  availableRegions?: string[];
  travelWillingness?: TravelWillingness;
  remoteCapable?: boolean;
  travelDayRateMultiplier?: number;
  dayRate?: number;
}

interface MatchAreas {
  creative?: number;
  technical?: number;
  practical?: number;
  personal?: number;
}

interface Director {
  id: number;
  name?: string;
  director?: DirectorProfile;
  geographicProfile?: DirectorProfile; // Fallback for backward compatibility
  matchAreas?: MatchAreas;
  matchScore?: number;
  score?: number;
}

interface GeographicMatchDisplayProps {
  director: Director;
  projectLocation?: string;
}

interface MatchScoreBreakdownProps {
  matchScore?: number;
  score?: number;
  matchAreas?: MatchAreas;
}

// Helper functions moved outside components for better performance
const getTravelWillingnessStyle = (willingness: string) => {
  const styles = {
    [TRAVEL_WILLINGNESS.INTERNATIONAL]:
      "bg-green-100 text-green-800 border-green-200",
    [TRAVEL_WILLINGNESS.NATIONAL]: "bg-blue-100 text-blue-800 border-blue-200",
    [TRAVEL_WILLINGNESS.REGIONAL]:
      "bg-yellow-100 text-yellow-800 border-yellow-200",
    [TRAVEL_WILLINGNESS.LOCAL]: "bg-gray-100 text-gray-800 border-gray-200",
  };
  return (
    styles[willingness as TravelWillingness] || styles[TRAVEL_WILLINGNESS.LOCAL]
  );
};

const getScoreColor = (score: number) => {
  if (score >= SCORE_THRESHOLDS.HIGH) return "bg-green-500";
  if (score >= SCORE_THRESHOLDS.MEDIUM) return "bg-amber-500";
  return "bg-gray-400";
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const capitalizeFirst = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1);

export const GeographicMatchDisplay = React.memo<GeographicMatchDisplayProps>(
  ({ director, projectLocation }) => {
    // Consolidate director profile data with fallback support
    const profile = useMemo(() => {
      const primary = director.director;
      const fallback = director.geographicProfile;

      return {
        location: primary?.location || fallback?.location,
        territories: primary?.territories || fallback?.territories || [],
        availableRegions:
          primary?.availableRegions || fallback?.availableRegions || [],
        travelWillingness:
          primary?.travelWillingness ||
          fallback?.travelWillingness ||
          TRAVEL_WILLINGNESS.LOCAL,
        remoteCapable:
          primary?.remoteCapable || fallback?.remoteCapable || false,
        travelDayRateMultiplier:
          primary?.travelDayRateMultiplier ||
          fallback?.travelDayRateMultiplier ||
          1.0,
        dayRate: primary?.dayRate || fallback?.dayRate,
      };
    }, [director.director, director.geographicProfile]);

    const travelPremium = useMemo(() => {
      if (!profile.dayRate || profile.travelDayRateMultiplier <= 1) return null;
      return profile.dayRate * (profile.travelDayRateMultiplier - 1);
    }, [profile.dayRate, profile.travelDayRateMultiplier]);

    const visibleRegions = useMemo(() => {
      return profile.availableRegions.slice(0, MAX_VISIBLE_REGIONS);
    }, [profile.availableRegions]);

    const remainingRegionsCount =
      profile.availableRegions.length - MAX_VISIBLE_REGIONS;

    return (
      <div
        className="space-y-3"
        role="region"
        aria-label="Geographic match information"
      >
        {/* Base Location */}
        <div className="flex items-center gap-2 text-sm">
          <MapPin
            className="h-4 w-4 text-gray-500 flex-shrink-0"
            aria-hidden="true"
          />
          <span className="text-gray-700 font-medium">
            {profile.location || "Location not specified"}
          </span>
          {projectLocation && profile.location !== projectLocation && (
            <span className="text-xs text-gray-500">
              (Project: {projectLocation})
            </span>
          )}
        </div>

        {/* Travel Capabilities */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Plane
              className="h-4 w-4 text-gray-500 flex-shrink-0"
              aria-hidden="true"
            />
            <Badge
              variant="outline"
              className={getTravelWillingnessStyle(profile.travelWillingness)}
              aria-label={`Travel willingness: ${profile.travelWillingness}`}
            >
              {capitalizeFirst(profile.travelWillingness)} travel
            </Badge>
          </div>

          {profile.remoteCapable && (
            <Badge
              variant="outline"
              className="bg-purple-100 text-purple-800 border-purple-200"
              aria-label="Remote work capable"
            >
              <Wifi className="h-3 w-3 mr-1" aria-hidden="true" />
              Remote
            </Badge>
          )}
        </div>

        {/* Available Regions */}
        {profile.availableRegions.length > 0 && (
          <div className="space-y-1">
            <span className="text-xs text-gray-500 font-medium">
              Available Regions:
            </span>
            <div
              className="flex flex-wrap gap-1"
              role="list"
              aria-label="Available regions"
            >
              {visibleRegions.map((region, index) => (
                <Badge
                  key={`${region}-${index}`}
                  variant="secondary"
                  className="text-xs bg-gray-50 text-gray-700"
                  role="listitem"
                >
                  {region}
                </Badge>
              ))}
              {remainingRegionsCount > 0 && (
                <Badge
                  variant="secondary"
                  className="text-xs bg-gray-50 text-gray-700"
                  aria-label={`${remainingRegionsCount} additional regions available`}
                >
                  +{remainingRegionsCount} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Travel Cost Premium */}
        {travelPremium && (
          <div className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">
            <DollarSign className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
            <span>
              Travel premium: {formatCurrency(travelPremium)}/day
              {profile.travelDayRateMultiplier && (
                <span className="text-amber-600 ml-1">
                  ({profile.travelDayRateMultiplier}x rate)
                </span>
              )}
            </span>
          </div>
        )}
      </div>
    );
  },
);

GeographicMatchDisplay.displayName = "GeographicMatchDisplay";

export const MatchScoreBreakdown = React.memo<MatchScoreBreakdownProps>(
  ({ matchScore, score, matchAreas }) => {
    const overallScore = useMemo(() => {
      const calculatedScore = matchScore ?? score ?? 0;
      return Math.min(Math.max(calculatedScore, 0), 100); // Clamp between 0-100
    }, [matchScore, score]);

    const scoreColor = useMemo(
      () => getScoreColor(overallScore),
      [overallScore],
    );

    const matchAreaEntries = useMemo(() => {
      if (!matchAreas) return [];

      return Object.entries(matchAreas)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => ({
          label: capitalizeFirst(key),
          value: Math.min(Math.max(value || 0, 0), 100), // Clamp between 0-100
        }));
    }, [matchAreas]);

    return (
      <div
        className="space-y-3"
        role="region"
        aria-label="Match score breakdown"
      >
        {/* Overall Score */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-gray-700">Overall Match</span>
            <span className="font-semibold text-gray-900">{overallScore}%</span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${scoreColor}`}
              style={{ width: `${overallScore}%` }}
              role="progressbar"
              aria-valuenow={overallScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Overall match score: ${overallScore}%`}
            />
          </div>
        </div>

        {/* Detailed Breakdown */}
        {matchAreaEntries.length > 0 && (
          <div className="space-y-1">
            <span className="text-xs font-medium text-gray-500">
              Score Breakdown:
            </span>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {matchAreaEntries.map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-gray-600">{label}:</span>
                  <div className="flex items-center gap-1">
                    <div className="w-8 h-1 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getScoreColor(value)}`}
                        style={{ width: `${value}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-medium text-gray-800 w-8 text-right">
                      {value}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No data state */}
        {matchAreaEntries.length === 0 && (
          <div className="text-xs text-gray-500 italic">
            No detailed breakdown available
          </div>
        )}
      </div>
    );
  },
);

MatchScoreBreakdown.displayName = "MatchScoreBreakdown";
