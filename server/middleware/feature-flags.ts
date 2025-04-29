import { Request, Response, NextFunction } from 'express';
import FeatureFlags from '../config/feature-flags';

/**
 * Middleware to check if a feature is enabled
 * @param feature - The name of the feature to check
 * @returns A middleware function that will return 404 if the feature is disabled
 */
export const checkFeatureEnabled = (feature: keyof typeof FeatureFlags) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (FeatureFlags[feature]) {
      next();
    } else {
      res.status(404).json({
        error: 'Feature not available',
        message: 'This feature is currently not available.'
      });
    }
  };
};

/**
 * Utility function to check if a feature is enabled
 * @param feature - The name of the feature to check
 * @returns boolean indicating if the feature is enabled
 */
export const isFeatureEnabled = (feature: keyof typeof FeatureFlags): boolean => {
  return FeatureFlags[feature];
};

export default {
  checkFeatureEnabled,
  isFeatureEnabled
};