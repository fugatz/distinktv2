/**
 * Feature Flags Configuration
 * 
 * This file manages feature flags for the application,
 * allowing features to be toggled on/off easily.
 */

export const FeatureFlags = {
  // AI-powered matching system
  ENABLE_AI_MATCHING: true,
  
  // Music preference-based director matching
  ENABLE_MUSIC_MATCHING: false,
  
  // Automated compatibility scoring
  ENABLE_COMPATIBILITY_SCORING: true,
}

export default FeatureFlags;