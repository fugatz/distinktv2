import { Request, Response } from 'express';
import { musicMatchingService } from '../services/music-matching-service';
import { checkFeatureEnabled } from '../middleware/feature-flags';

/**
 * Controller for music-based matching functionality
 */
export const musicMatchingController = {
  /**
   * Calculate music compatibility between a director and a project
   */
  calculateCompatibility: async (req: Request, res: Response) => {
    try {
      const { directorId, projectId } = req.params;
      
      if (!directorId || !projectId) {
        return res.status(400).json({ 
          error: 'Missing parameters',
          message: 'Director ID and Project ID are required'
        });
      }
      
      const compatibilityScore = musicMatchingService.calculateMusicCompatibility(
        parseInt(directorId), 
        parseInt(projectId)
      );
      
      return res.status(200).json({
        directorId: parseInt(directorId),
        projectId: parseInt(projectId),
        musicCompatibilityScore: compatibilityScore
      });
    } catch (error) {
      console.error('Error calculating music compatibility:', error);
      return res.status(500).json({
        error: 'Internal server error',
        message: 'Failed to calculate music compatibility score'
      });
    }
  },
  
  /**
   * Find directors with similar music taste to a given project
   */
  findSimilarDirectors: async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const { limit } = req.query;
      
      if (!projectId) {
        return res.status(400).json({
          error: 'Missing parameters',
          message: 'Project ID is required'
        });
      }
      
      const similarDirectors = await musicMatchingService.findSimilarDirectors(
        parseInt(projectId),
        limit ? parseInt(limit as string) : 10
      );
      
      return res.status(200).json({
        projectId: parseInt(projectId),
        similarDirectors
      });
    } catch (error) {
      console.error('Error finding similar directors:', error);
      return res.status(500).json({
        error: 'Internal server error',
        message: 'Failed to find directors with similar music taste'
      });
    }
  }
};

export default musicMatchingController;