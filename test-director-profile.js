// Simple test to verify director profile lookup
import { storage } from './server/storage.js';

async function testDirectorProfile() {
  try {
    console.log('Testing director profile lookup for user ID 24...');
    
    // Test getDirectorProfileByUserId
    const directorProfile = await storage.getDirectorProfileByUserId(24);
    console.log('Director profile result:', directorProfile);
    
    if (directorProfile) {
      console.log('Director profile ID:', directorProfile.id);
      
      // Test getting portfolio items with this director ID
      const portfolioItems = await storage.getDirectorPortfolioItems(directorProfile.id);
      console.log('Portfolio items count:', portfolioItems.length);
      console.log('First portfolio item:', portfolioItems[0]?.title);
    } else {
      console.log('No director profile found for user ID 24');
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

testDirectorProfile();