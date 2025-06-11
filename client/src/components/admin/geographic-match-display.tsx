import React from 'react';
import { Badge } from '@/components/ui/badge';
import { MapPin, Plane, Wifi, DollarSign } from 'lucide-react';

interface GeographicProfile {
  baseLocation?: string;
  territories?: string[];
  availableRegions?: string[];
  travelWillingness?: string;
  remoteCapable?: boolean;
  travelDayRateMultiplier?: number;
}

interface MatchAreas {
  creative?: number;
  technical?: number;
  practical?: number;
  personal?: number;
}

interface GeographicMatchDisplayProps {
  director: {
    id: number;
    name?: string;
    director?: {
      name?: string;
      location?: string;
      territories?: string[];
      availableRegions?: string[];
      travelWillingness?: string;
      remoteCapable?: boolean;
      travelDayRateMultiplier?: number;
      dayRate?: number;
    };
    geographicProfile?: GeographicProfile;
    matchAreas?: MatchAreas;
    matchScore?: number;
    score?: number;
  };
  projectLocation?: string;
}

export function GeographicMatchDisplay({ director, projectLocation }: GeographicMatchDisplayProps) {
  const geoProfile = director.geographicProfile || director.director;
  const baseLocation = geoProfile?.baseLocation || director.director?.location;
  const territories = geoProfile?.territories || [];
  const availableRegions = geoProfile?.availableRegions || [];
  const travelWillingness = geoProfile?.travelWillingness || 'local';
  const remoteCapable = geoProfile?.remoteCapable || false;
  const travelMultiplier = geoProfile?.travelDayRateMultiplier || 1.0;
  const dayRate = director.director?.dayRate;

  const getTravelWillingnessColor = (willingness: string) => {
    switch (willingness) {
      case 'international': return 'bg-green-100 text-green-800';
      case 'national': return 'bg-blue-100 text-blue-800';
      case 'regional': return 'bg-yellow-100 text-yellow-800';
      case 'local': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateTravelCost = () => {
    if (!dayRate || travelMultiplier <= 1) return null;
    return dayRate * (travelMultiplier - 1);
  };

  const travelCost = calculateTravelCost();

  return (
    <div className="space-y-2">
      {/* Base Location */}
      <div className="flex items-center gap-1 text-sm">
        <MapPin className="h-3 w-3 text-gray-500" />
        <span className="text-gray-600">{baseLocation || 'Location not set'}</span>
      </div>

      {/* Travel Willingness */}
      <div className="flex items-center gap-2">
        <Plane className="h-3 w-3 text-gray-500" />
        <Badge variant="outline" className={getTravelWillingnessColor(travelWillingness)}>
          {travelWillingness.charAt(0).toUpperCase() + travelWillingness.slice(1)} travel
        </Badge>
        {remoteCapable && (
          <Badge variant="outline" className="bg-purple-100 text-purple-800">
            <Wifi className="h-3 w-3 mr-1" />
            Remote
          </Badge>
        )}
      </div>

      {/* Available Regions */}
      {availableRegions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {availableRegions.slice(0, 3).map((region, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {region}
            </Badge>
          ))}
          {availableRegions.length > 3 && (
            <Badge variant="secondary" className="text-xs">
              +{availableRegions.length - 3} more
            </Badge>
          )}
        </div>
      )}

      {/* Travel Cost Premium */}
      {travelCost && (
        <div className="flex items-center gap-1 text-xs text-amber-600">
          <DollarSign className="h-3 w-3" />
          <span>+${travelCost.toLocaleString()}/day travel premium</span>
        </div>
      )}
    </div>
  );
}

interface MatchScoreBreakdownProps {
  matchScore?: number;
  score?: number;
  matchAreas?: MatchAreas;
}

export function MatchScoreBreakdown({ matchScore, score, matchAreas }: MatchScoreBreakdownProps) {
  const overallScore = matchScore || score || 0;

  return (
    <div className="space-y-2">
      {/* Overall Score */}
      <div className="flex items-center gap-2">
        <div className="w-[60px] h-2 bg-gray-200 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full ${
              overallScore > 80 
                ? "bg-green-500" 
                : overallScore > 60 
                ? "bg-amber-500" 
                : "bg-gray-400"
            }`}
            style={{ width: `${overallScore}%` }}
          />
        </div>
        <span className="text-sm font-medium">{overallScore}%</span>
      </div>

      {/* Detailed Breakdown */}
      {matchAreas && (
        <div className="grid grid-cols-2 gap-1 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-500">Creative:</span>
            <span className="font-medium">{matchAreas.creative || 0}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Technical:</span>
            <span className="font-medium">{matchAreas.technical || 0}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Practical:</span>
            <span className="font-medium">{matchAreas.practical || 0}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Personal:</span>
            <span className="font-medium">{matchAreas.personal || 0}%</span>
          </div>
        </div>
      )}
    </div>
  );
}