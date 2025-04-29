import { Request, Response } from "express";
import FeatureFlags from "../config/feature-flags";
import { isFeatureEnabled } from "../middleware/feature-flags";

export const getFeatureFlag = (req: Request, res: Response) => {
  const flagName = req.params.flag;
  
  // Convert kebab-case to SNAKE_CASE for feature flag lookups
  const formattedFlag = flagName
    .toUpperCase()
    .replace(/-/g, '_');
  
  // Check if the flag exists in our configuration
  if (formattedFlag in FeatureFlags) {
    const enabled = isFeatureEnabled(formattedFlag as keyof typeof FeatureFlags);
    return res.status(200).json({ flag: flagName, enabled });
  }
  
  // If the flag doesn't exist, return a 404
  return res.status(404).json({ 
    error: "Feature flag not found",
    message: `The feature flag '${flagName}' does not exist`
  });
};

export const getAllFeatureFlags = (_req: Request, res: Response) => {
  const flags = Object.entries(FeatureFlags).map(([key, value]) => ({
    flag: key.toLowerCase().replace(/_/g, '-'),
    enabled: value
  }));
  
  return res.status(200).json(flags);
};