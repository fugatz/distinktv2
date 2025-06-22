import { storage } from "../storage";
import bcrypt from "bcrypt";

/**
 * Seed script to populate the database with initial data
 * Run with: npx tsx server/scripts/seed-data.ts
 */
async function seedData() {
  console.log("Starting database seeding...");

  // Check if admin user exists
  const adminExists = await storage.getUserByEmail("admin@distinkt.co");
  if (!adminExists) {
    console.log("Creating admin user...");
    await storage.createUser({
      name: "Admin User",
      email: "admin@distinkt.co",
      password: bcrypt.hashSync("admin123", 10),
      role: "admin",
      profileImageUrl: null,
    });
  }

  // Create some director users
  const directors = [
    {
      name: "Sofia Garcia",
      email: "sofia@example.com",
      password: bcrypt.hashSync("password123", 10),
      role: "director",
      profileImageUrl: "https://randomuser.me/api/portraits/women/12.jpg",
    },
    {
      name: "David Kim",
      email: "david@example.com",
      password: bcrypt.hashSync("password123", 10),
      role: "director",
      profileImageUrl: "https://randomuser.me/api/portraits/men/32.jpg",
    },
    {
      name: "Aisha Johnson",
      email: "aisha@example.com",
      password: bcrypt.hashSync("password123", 10),
      role: "director",
      profileImageUrl: "https://randomuser.me/api/portraits/women/45.jpg",
    },
  ];

  for (const director of directors) {
    const exists = await storage.getUserByEmail(director.email);
    if (!exists) {
      console.log(`Creating director user: ${director.name}`);
      const user = await storage.createUser(director);

      // Create director profile
      await storage.createDirectorProfile({
        userId: user.id,
        bio: `Award-winning director specializing in commercial and narrative storytelling.`,
        location: ["Los Angeles", "New York", "London"][Math.floor(Math.random() * 3)],
        website: `https://${director.name.toLowerCase().replace(/\s/g, "")}.com`,
        availableForWork: true,
        experienceLevel: ["Junior", "Mid-level", "Senior", "Expert"][Math.floor(Math.random() * 4)],
        portfolioUrls: null,
        reelUrl: null,
      });
    }
  }

  // Create some client users
  const clients = [
    {
      name: "Global Brand Co",
      email: "contact@globalbrand.com",
      password: bcrypt.hashSync("password123", 10),
      role: "client",
      profileImageUrl: null,
    },
    {
      name: "Tech Innovate Inc",
      email: "projects@techinnovate.com",
      password: bcrypt.hashSync("password123", 10),
      role: "client",
      profileImageUrl: null,
    },
    {
      name: "Fashion Forward",
      email: "creative@fashionforward.com",
      password: bcrypt.hashSync("password123", 10),
      role: "client",
      profileImageUrl: null,
    },
  ];

  for (const client of clients) {
    const exists = await storage.getUserByEmail(client.email);
    if (!exists) {
      console.log(`Creating client user: ${client.name}`);
      const user = await storage.createUser(client);

      // Create client profile
      await storage.createClientProfile({
        userId: user.id,
        companyName: client.name,
        website: `https://${client.name.toLowerCase().replace(/\s/g, "")}.com`,
        industry: ["Technology", "Fashion", "Food & Beverage", "Entertainment"][Math.floor(Math.random() * 4)],
        companySize: ["1-10", "11-50", "51-200", "201-500", "500+"][Math.floor(Math.random() * 5)],
      });
    }
  }

  // Create some tags
  const tagCategories = ["Style", "Industry", "Experience", "Location", "Award"];
  const tagTypes = ["Self", "Curated"];

  const tagsByCategory = {
    Style: ["Cinematic", "Documentary", "Commercial", "Narrative", "Abstract", "Music Video", "Experimental"],
    Industry: ["Technology", "Fashion", "Food & Beverage", "Entertainment", "Automotive", "Healthcare", "Finance"],
    Experience: ["Junior", "Mid-level", "Senior", "Expert"],
    Location: ["Los Angeles", "New York", "London", "Berlin", "Tokyo", "Sydney", "Toronto"],
    Award: ["Cannes Lion", "D&AD", "One Show", "Clio", "BAFTA", "Emmy", "Sundance"],
  };

  // Get all existing tags first to avoid duplicates
  const existingTags = await storage.getTags();

  for (const category of tagCategories) {
    for (const type of tagTypes) {
      for (const name of tagsByCategory[category]) {
        // Check if tag already exists with this exact name, category, and type
        const exists = existingTags.some(t => 
          t.name === name && 
          t.category === category && 
          t.type === type
        );

        if (!exists) {
          // Additional check by unique constraint (name only)
          const existsByName = existingTags.some(t => t.name === name);
          
          if (!existsByName) {
            console.log(`Creating tag: ${name} (${category}, ${type})`);
            try {
              const newTag = await storage.createTag({
                name,
                category,
                type,
              });
              
              // Add to our local cache of existing tags
              existingTags.push(newTag);
            } catch (error) {
              console.log(`Error creating tag ${name}: ${error.message}`);
            }
          } else {
            console.log(`Skipping tag: ${name} (name already exists)`);
          }
        } else {
          console.log(`Skipping tag: ${name} (already exists with same category and type)`);
        }
      }
    }
  }

  // Get all directors
  const directorUsers = await storage.getAllUsers().then(users => 
    users.filter(user => user.role === "director")
  );

  // Get all client IDs
  const clientUsers = await storage.getAllUsers().then(users => 
    users.filter(user => user.role === "client")
  );

  // Add tags to directors
  const allTags = await storage.getTags();
  
  for (const director of directorUsers) {
    const directorProfile = await storage.getDirectorProfileByUserId(director.id);
    if (directorProfile) {
      // Get random style tags
      const styleTags = allTags
        .filter(tag => tag.category === "Style")
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
        
      // Get random industry tags
      const industryTags = allTags
        .filter(tag => tag.category === "Industry")
        .sort(() => 0.5 - Math.random())
        .slice(0, 2);
        
      // Add tags to director
      for (const tag of [...styleTags, ...industryTags]) {
        const existingTag = await storage.getDirectorTags(directorProfile.id)
          .then(tags => tags.find(t => t.id === tag.id));
          
        if (!existingTag) {
          console.log(`Adding tag ${tag.name} to director ${director.name}`);
          await storage.addDirectorTag(directorProfile.id, tag.id);
        }
      }
    }
  }

  // Create some projects
  const projectStatuses = ["draft", "matching", "shortlisting", "selection", "completed", "cancelled"];
  const projectTitles = [
    "Summer Campaign Video",
    "Product Launch Announcement",
    "Brand Refresh Commercial",
    "Holiday Season Promotion",
    "Annual Report Documentary",
    "Social Media Content Series",
    "Corporate Event Coverage",
    "Training Video Production",
    "Recruitment Campaign",
    "Customer Testimonials Series",
  ];
  
  // Get client profiles
  const clientProfiles = [];
  for (const clientUser of clientUsers) {
    const profile = await storage.getClientProfileByUserId(clientUser.id);
    if (profile) {
      clientProfiles.push(profile);
    }
  }
  
  if (clientProfiles.length === 0) {
    console.log("No client profiles found, skipping project creation.");
  } else {
    // Create 10 projects with different statuses
    for (let i = 0; i < 10; i++) {
      const title = projectTitles[i];
      const randomClientProfile = clientProfiles[Math.floor(Math.random() * clientProfiles.length)];
      
      // Check if project already exists
      const existingProjects = await storage.getAllProjects();
      const exists = existingProjects.find(p => p.title === title);
      
      if (!exists) {
        console.log(`Creating project: ${title}`);
        
        // Create project with random properties
        const randomBudgetMin = [15000, 20000, 30000, 50000, null][Math.floor(Math.random() * 5)];
        const randomBudgetMax = randomBudgetMin ? 
          [randomBudgetMin * 1.5, randomBudgetMin * 2, randomBudgetMin * 2.5, null][Math.floor(Math.random() * 4)] :
          [50000, 75000, 100000, null][Math.floor(Math.random() * 4)];
        
        const status = projectStatuses[Math.floor(Math.random() * projectStatuses.length)];
        
        const deadlineMonths = Math.floor(Math.random() * 5) + 1;
        const deadline = new Date();
        deadline.setMonth(deadline.getMonth() + deadlineMonths);
        
        try {
          await storage.createProject({
            title,
            clientId: randomClientProfile.id, // Use client profile ID
            description: `This project requires a director to create a compelling ${title.toLowerCase()} that showcases our brand values and connects with our target audience.`,
            status,
            budgetMin: randomBudgetMin,
            budgetMax: randomBudgetMax,
            projectType: ["Commercial", "Documentary", "Social Media", "Corporate"][Math.floor(Math.random() * 4)],
            deadline: Math.random() > 0.2 ? deadline : null,
          });
        } catch (error) {
          console.error(`Error creating project ${title}:`, error.message);
        }
      }
    }
  }

  // Add tags to projects
  const allProjects = await storage.getAllProjects();
  
  for (const project of allProjects) {
    // Get random style tags
    const styleTags = allTags
      .filter(tag => tag.category === "Style")
      .sort(() => 0.5 - Math.random())
      .slice(0, 2);
      
    // Get random industry tags
    const industryTags = allTags
      .filter(tag => tag.category === "Industry")
      .sort(() => 0.5 - Math.random())
      .slice(0, 1);
      
    // Add tags to project
    for (const tag of [...styleTags, ...industryTags]) {
      const existingTags = await storage.getProjectTags(project.id);
      const exists = existingTags.find(t => t.id === tag.id);
      
      if (!exists) {
        console.log(`Adding tag ${tag.name} to project ${project.title}`);
        await storage.addProjectTag(project.id, tag.id);
      }
    }
  }

  // Add some directors to shortlists for projects that are in matching or shortlisting status
  const matchingProjects = allProjects.filter(p => 
    p.status === "matching" || p.status === "shortlisting" || p.status === "selection"
  );
  
  for (const project of matchingProjects) {
    // Get up to 5 random directors for this project
    const randomDirectors = directorUsers
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 5) + 3);
      
    for (const director of randomDirectors) {
      const directorProfile = await storage.getDirectorProfileByUserId(director.id);
      
      if (directorProfile) {
        const existingInShortlist = await storage.getShortlistItem(project.id, directorProfile.id);
        
        if (!existingInShortlist) {
          console.log(`Adding director ${director.name} to shortlist for project ${project.title}`);
          
          const matchScore = Math.floor(Math.random() * 40) + 60; // Random score between 60-100
          const selected = project.status === "selection" && Math.random() > 0.7; // Randomly select some directors for projects in selection phase
          
          await storage.addToShortlist({
            projectId: project.id,
            directorId: directorProfile.id,
            matchScore,
            selected,
          });
        }
      }
    }
  }

  console.log("Seeding completed successfully!");
}

// Run the seeding function
seedData()
  .then(() => {
    console.log("All done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error during seeding:", error);
    process.exit(1);
  });