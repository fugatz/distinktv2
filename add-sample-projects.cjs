const { Client } = require('pg');

async function addSampleProjects() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Adding diverse sample projects for AI matching testing...\n');

    // Sample projects with varying budgets, locations, and creative needs
    const sampleProjects = [
      {
        clientId: 3, // Assuming existing client
        title: "Tesla Model Y Launch Campaign",
        description: "Premium electric vehicle campaign targeting affluent eco-conscious consumers",
        brief: "Create a sophisticated campaign showcasing the Tesla Model Y's luxury and sustainability credentials. Need cinematic storytelling that appeals to tech-savvy professionals aged 35-55.",
        budgetMin: 500000,
        budgetMax: 750000,
        projectType: ["Television Commercial", "Digital Content"],
        location: "San Francisco, CA",
        timing: "Q3 2025 launch",
        deliverables: "60s hero film, 30s cutdowns, social content suite",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Nike Women's Running Collection",
        description: "Empowering campaign for women's athletic wear targeting female runners",
        brief: "Authentic storytelling celebrating female athletes. Needs director with experience in sports content and female empowerment themes. Should feel real and inspiring.",
        budgetMin: 200000,
        budgetMax: 350000,
        projectType: ["Digital Content", "Social Media"],
        location: "New York, NY",
        timing: "Spring 2025",
        deliverables: "Hero content, social cuts, behind-the-scenes",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Coca-Cola Global Unity Campaign",
        description: "International campaign promoting connection and shared moments",
        brief: "Multi-cultural campaign shot across different countries. Need director comfortable with international productions and diverse casting. Warm, human storytelling.",
        budgetMin: 800000,
        budgetMax: 1200000,
        projectType: ["Television Commercial", "Digital Content"],
        location: "London, UK",
        timing: "Holiday 2025",
        deliverables: "Global TVC, regional adaptations, digital suite",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Local Austin Coffee Shop Promo",
        description: "Artisanal coffee brand campaign targeting local Austin community",
        brief: "Intimate, authentic campaign for local coffee roaster. Need director who understands Austin culture and can create warm, community-focused content on modest budget.",
        budgetMin: 25000,
        budgetMax: 45000,
        projectType: ["Digital Content", "Social Media"],
        location: "Austin, TX",
        timing: "Summer 2025",
        deliverables: "Digital hero, social content, in-store displays",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Samsung Galaxy AI Features",
        description: "Tech-focused campaign showcasing smartphone AI capabilities",
        brief: "Sleek, modern campaign demonstrating AI features. Need director with strong technical visual skills and experience with product demos. Clean, futuristic aesthetic.",
        budgetMin: 400000,
        budgetMax: 600000,
        projectType: ["Television Commercial", "Digital Content"],
        location: "Los Angeles, CA",
        timing: "Q4 2025",
        deliverables: "Product demo films, feature explainers, social content",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Airbnb European Adventure Series",
        description: "Travel campaign showcasing unique European destinations",
        brief: "Wanderlust-inspiring content featuring unique Airbnb properties across Europe. Need director comfortable with travel production and lifestyle content.",
        budgetMin: 300000,
        budgetMax: 500000,
        projectType: ["Digital Content", "Documentary"],
        location: "Barcelona, Spain",
        timing: "Spring 2025",
        deliverables: "Destination films, property showcases, travel guides",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Fashion Week Designer Spotlight",
        description: "High-fashion documentary following emerging designers",
        brief: "Intimate documentary-style content during NY Fashion Week. Need director with fashion industry experience and documentary storytelling skills.",
        budgetMin: 150000,
        budgetMax: 250000,
        projectType: ["Documentary", "Digital Content"],
        location: "New York, NY",
        timing: "Fall 2025",
        deliverables: "Designer profiles, behind-scenes content, runway footage",
        status: "matching"
      },
      {
        clientId: 3,
        title: "BMW Electric Vehicle Range",
        description: "Luxury automotive campaign for electric vehicle lineup",
        brief: "Premium campaign showcasing BMW's electric range. Need director with automotive experience and ability to create aspirational, sophisticated content.",
        budgetMin: 600000,
        budgetMax: 900000,
        projectType: ["Television Commercial"],
        location: "Munich, Germany",
        timing: "Q2 2025",
        deliverables: "TVC campaign, digital adaptations, product films",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Local Vancouver Brewery Launch",
        description: "Craft brewery brand launch targeting local beer enthusiasts",
        brief: "Authentic, community-focused campaign for new craft brewery. Need director who understands Canadian culture and craft beer scene.",
        budgetMin: 35000,
        budgetMax: 60000,
        projectType: ["Digital Content", "Social Media"],
        location: "Vancouver, Canada",
        timing: "Summer 2025",
        deliverables: "Brand launch content, social series, brewery tour",
        status: "matching"
      },
      {
        clientId: 3,
        title: "Japanese Tourism Board Campaign",
        description: "Cultural tourism campaign promoting authentic Japanese experiences",
        brief: "Culturally sensitive campaign showcasing traditional and modern Japan. Need director with understanding of Japanese culture and tourism content experience.",
        budgetMin: 450000,
        budgetMax: 650000,
        projectType: ["Documentary", "Digital Content"],
        location: "Tokyo, Japan",
        timing: "Spring 2025",
        deliverables: "Cultural documentaries, destination guides, experience showcases",
        status: "matching"
      }
    ];

    console.log('Creating sample projects:');
    
    for (const project of sampleProjects) {
      const deadline = new Date();
      deadline.setMonth(deadline.getMonth() + Math.floor(Math.random() * 6) + 3); // 3-9 months from now
      
      const result = await client.query(`
        INSERT INTO projects (
          client_id, title, description, brief, budget_min, budget_max, 
          project_type, location, timing, deliverables, deadline, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
        RETURNING id, title, budget_min, budget_max, location;
      `, [
        project.clientId,
        project.title,
        project.description,
        project.brief,
        project.budgetMin,
        project.budgetMax,
        `{${project.projectType.join(',')}}`,
        project.location,
        project.timing,
        project.deliverables,
        deadline,
        project.status
      ]);
      
      const created = result.rows[0];
      console.log(`✓ ${created.title}`);
      console.log(`  Location: ${created.location}`);
      console.log(`  Budget: $${created.budget_min.toLocaleString()} - $${created.budget_max.toLocaleString()}`);
      console.log(`  ID: ${created.id}\n`);
    }

    console.log(`\n✅ Created ${sampleProjects.length} diverse sample projects for testing`);
    console.log('\nProject Distribution:');
    console.log('• Budget Ranges: $25K-$45K (micro), $150K-$350K (mid), $400K-$900K (premium), $800K+ (enterprise)');
    console.log('• Locations: US (SF, NY, LA, Austin), International (London, Barcelona, Munich, Vancouver, Tokyo)');
    console.log('• Types: Automotive, Tech, Fashion, Travel, Food/Beverage, Sports, Cultural');
    console.log('• Creative Needs: Product demos, lifestyle, documentary, cultural sensitivity, technical skills');
    
    console.log('\n🎯 Ready for AI matching testing with geographic compatibility scoring!');

  } catch (error) {
    console.error('Error creating sample projects:', error.message);
  } finally {
    await client.end();
  }
}

addSampleProjects();