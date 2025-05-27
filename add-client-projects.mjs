import { storage } from './server/storage.js';

async function addClientProjects() {
  try {
    // Get the client profile for user ID 26 (clientg@gmail.com)
    const clientProfile = await storage.getClientProfileByUserId(26);
    
    if (!clientProfile) {
      console.log('Client profile not found for user 26');
      return;
    }
    
    console.log('Found client profile:', clientProfile.id);
    
    // Sample projects to create
    const projectsData = [
      {
        title: "Summer Fashion Campaign",
        description: "High-energy commercial for summer clothing line featuring dynamic outdoor scenes",
        status: "matching",
        budgetMin: 50000,
        budgetMax: 75000,
        deadline: new Date('2025-07-15'),
        clientId: clientProfile.id,
        shortlistCount: 3,
        messageCount: 2
      },
      {
        title: "Tech Product Launch",
        description: "Sleek product demo video for new smartphone launch",
        status: "shortlisting",
        budgetMin: 80000,
        budgetMax: 120000,
        deadline: new Date('2025-06-30'),
        clientId: clientProfile.id,
        shortlistCount: 5,
        messageCount: 4
      },
      {
        title: "Corporate Brand Film",
        description: "Documentary-style brand story showcasing company values",
        status: "completed",
        budgetMin: 100000,
        budgetMax: 150000,
        deadline: new Date('2025-05-01'),
        clientId: clientProfile.id,
        shortlistCount: 2,
        messageCount: 8
      },
      {
        title: "Holiday Retail Campaign",
        description: "Festive commercial series for holiday shopping season",
        status: "selection",
        budgetMin: 60000,
        budgetMax: 90000,
        deadline: new Date('2025-08-15'),
        clientId: clientProfile.id,
        shortlistCount: 4,
        messageCount: 3
      },
      {
        title: "Social Media Content Series",
        description: "Six-part video series for social media marketing",
        status: "matching",
        budgetMin: 30000,
        budgetMax: 45000,
        deadline: new Date('2025-06-01'),
        clientId: clientProfile.id,
        shortlistCount: 2,
        messageCount: 1
      },
      {
        title: "Annual Report Video",
        description: "Professional corporate video for annual shareholder meeting",
        status: "completed",
        budgetMin: 40000,
        budgetMax: 60000,
        deadline: new Date('2025-04-15'),
        clientId: clientProfile.id,
        shortlistCount: 1,
        messageCount: 5
      },
      {
        title: "Product Demo Series",
        description: "Educational video series demonstrating product features",
        status: "completed",
        budgetMin: 35000,
        budgetMax: 50000,
        deadline: new Date('2025-03-30'),
        clientId: clientProfile.id,
        shortlistCount: 3,
        messageCount: 6
      },
      {
        title: "Customer Testimonial Campaign",
        description: "Authentic customer stories and testimonials",
        status: "pending_review",
        budgetMin: 25000,
        budgetMax: 40000,
        deadline: new Date('2025-07-01'),
        clientId: clientProfile.id,
        shortlistCount: 2,
        messageCount: 2
      }
    ];
    
    // Check existing projects first
    const existingProjects = await storage.getClientProjects(clientProfile.id);
    console.log('Existing projects:', existingProjects.length);
    
    // Create new projects
    for (const projectData of projectsData) {
      const exists = existingProjects.find(p => p.title === projectData.title);
      if (!exists) {
        console.log('Creating project:', projectData.title);
        await storage.createProject(projectData);
      } else {
        console.log('Project already exists:', projectData.title);
      }
    }
    
    // Verify final count
    const finalProjects = await storage.getClientProjects(clientProfile.id);
    console.log('Total projects for client:', finalProjects.length);
    
  } catch (error) {
    console.error('Error adding client projects:', error);
  }
}

addClientProjects();