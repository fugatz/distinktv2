import express from 'express';
import { isAuthenticated } from '../replitAuth';

const router = express.Router();

// Get current user
router.get('/me', isAuthenticated, async (req: any, res) => {
  try {
    if (!req.user?.claims?.sub) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    // Return the user data including claims
    return res.json({
      id: req.user.claims.sub,
      email: req.user.claims.email,
      firstName: req.user.claims.first_name,
      lastName: req.user.claims.last_name,
      profileImageUrl: req.user.claims.profile_image_url,
    });
  } catch (error) {
    console.error('Error fetching user data:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// User profile endpoint
router.get('/profile', isAuthenticated, async (req: any, res) => {
  try {
    // Get user ID from the authenticated session
    const userId = req.user?.claims?.sub;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    // Here you could fetch additional user profile data from your database
    // For now, we'll just return the basic user info
    return res.json({
      id: userId,
      email: req.user.claims.email,
      firstName: req.user.claims.first_name,
      lastName: req.user.claims.last_name,
      profileImageUrl: req.user.claims.profile_image_url,
      // Add more user profile data as needed
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;