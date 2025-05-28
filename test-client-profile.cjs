const { storage } = require('./server/storage.ts');

async function checkClientProfile() {
  try {
    console.log('Checking client profile for user 26...');
    const profile = await storage.getClientProfileByUserId(26);
    console.log('Client profile found:', profile);
    
    if (profile) {
      console.log('Getting projects for client profile ID:', profile.id);
      const projects = await storage.getClientProjects(profile.id);
      console.log('Projects found:', projects.length);
      if (projects.length > 0) {
        console.log('First project:', projects[0]);
      }
    } else {
      console.log('No client profile found for user 26');
      
      // Check what client profiles exist
      console.log('Checking all client profiles...');
      // This would require adding a method to get all client profiles
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkClientProfile();