import { Request, Response } from 'express';

// Define feature flags with default values
const featureFlags: Record<string, boolean> = {
  'ENABLE_SPOTIFY_INTEGRATION': true,  // Set to true to enable Spotify integration
  'ENABLE_MUSIC_MATCHING': true,      // Set to true to enable music matching
  'ENABLE_AI_RECOMMENDATIONS': false,  // Future feature
  'music-matching': true,             // Client-side key for music matching
  'spotify-integration': true,        // Client-side key for Spotify integration
};

// Get all feature flags
export const getAllFeatureFlags = async (req: Request, res: Response) => {
  try {
    const flags = Object.entries(featureFlags).map(([key, enabled]) => ({
      key,
      enabled,
      description: getFeatureFlagDescription(key),
    }));
    
    return res.json({ flags });
  } catch (error) {
    console.error('Error getting all feature flags:', error);
    return res.status(500).json({
      error: 'Failed to retrieve feature flags',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Get a specific feature flag
export const getFeatureFlag = async (req: Request, res: Response) => {
  try {
    const { flag } = req.params;
    
    if (flag in featureFlags) {
      return res.json({
        key: flag,
        enabled: featureFlags[flag],
        description: getFeatureFlagDescription(flag),
      });
    } else {
      return res.status(404).json({ error: 'Feature flag not found' });
    }
  } catch (error) {
    console.error(`Error getting feature flag ${req.params.flag}:`, error);
    return res.status(500).json({
      error: `Failed to retrieve feature flag ${req.params.flag}`,
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Helper function to get feature flag descriptions
function getFeatureFlagDescription(key: string): string {
  const descriptions: Record<string, string> = {
    'ENABLE_SPOTIFY_INTEGRATION': 'Enables Spotify integration for director music preferences',
    'ENABLE_MUSIC_MATCHING': 'Enables music matching between directors and projects',
    'ENABLE_AI_RECOMMENDATIONS': 'Enables AI-powered director recommendations',
    'music-matching': 'Enables music matching between directors and projects',
    'spotify-integration': 'Enables Spotify integration for director music preferences',
  };
  
  return descriptions[key] || 'No description available';
}