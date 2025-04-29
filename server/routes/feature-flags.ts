import { Router } from 'express';

// Define feature flags with default values
const featureFlags: Record<string, boolean> = {
  'ENABLE_SPOTIFY_INTEGRATION': true,  // Set to true to enable Spotify integration
  'ENABLE_MUSIC_MATCHING': true,      // Set to true to enable music matching
  'ENABLE_AI_RECOMMENDATIONS': false,  // Future feature
};

const router = Router();

// Get all feature flags
router.get('/', (req, res) => {
  const flags = Object.entries(featureFlags).map(([key, enabled]) => ({
    key,
    enabled,
    description: getFeatureFlagDescription(key),
  }));
  
  res.json({ flags });
});

// Get a specific feature flag
router.get('/:flagKey', (req, res) => {
  const { flagKey } = req.params;
  
  if (flagKey in featureFlags) {
    res.json({
      key: flagKey,
      enabled: featureFlags[flagKey],
      description: getFeatureFlagDescription(flagKey),
    });
  } else {
    res.status(404).json({ error: 'Feature flag not found' });
  }
});

// Helper function to get feature flag descriptions
function getFeatureFlagDescription(key: string): string {
  const descriptions: Record<string, string> = {
    'ENABLE_SPOTIFY_INTEGRATION': 'Enables Spotify integration for director music preferences',
    'ENABLE_MUSIC_MATCHING': 'Enables music matching between directors and projects',
    'ENABLE_AI_RECOMMENDATIONS': 'Enables AI-powered director recommendations',
  };
  
  return descriptions[key] || 'No description available';
}

export default router;