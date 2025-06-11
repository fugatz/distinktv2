const { Client } = require('pg');

async function createTestProjects() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Creating diverse test projects for AI matching...\n');

    // Insert projects one by one with proper formatting
    const projects = [
      {
        title: "Tesla Model Y Launch Campaign",
        description: "Premium electric vehicle campaign targeting affluent eco-conscious consumers",
        brief: "Create a sophisticated campaign showcasing the Tesla Model Y luxury and sustainability credentials. Need cinematic storytelling that appeals to tech-savvy professionals aged 35-55.",
        budgetMin: 500000,
        budgetMax: 750000,
        location: "San Francisco, CA",
        projectTypes: ['Television Commercial', 'Digital Content']
      },
      {
        title: "Nike Women's Running Collection",
        description: "Empowering campaign for women's athletic wear targeting female runners",
        brief: "Authentic storytelling celebrating female athletes. Needs director with experience in sports content and female empowerment themes. Should feel real and inspiring.",
        budgetMin: 200000,
        budgetMax: 350000,
        location: "New York, NY",
        projectTypes: ['Digital Content', 'Social Media']
      },
      {
        title: "Coca-Cola Global Unity Campaign",
        description: "International campaign promoting connection and shared moments",
        brief: "Multi-cultural campaign shot across different countries. Need director comfortable with international productions and diverse casting. Warm, human storytelling.",
        budgetMin: 800000,
        budgetMax: 1200000,
        location: "London, UK",
        projectTypes: ['Television Commercial', 'Digital Content']
      },
      {
        title: "Local Austin Coffee Shop Promo",
        description: "Artisanal coffee brand campaign targeting local Austin community",
        brief: "Intimate, authentic campaign for local coffee roaster. Need director who understands Austin culture and can create warm, community-focused content on modest budget.",
        budgetMin: 25000,
        budgetMax: 45000,
        location: "Austin, TX",
        projectTypes: ['Digital Content', 'Social Media']
      },
      {
        title: "Samsung Galaxy AI Features",
        description: "Tech-focused campaign showcasing smartphone AI capabilities",
        brief: "Sleek, modern campaign demonstrating AI features. Need director with strong technical visual skills and experience with product demos. Clean, futuristic aesthetic.",
        budgetMin: 400000,
        budgetMax: 600000,
        location: "Los Angeles, CA",
        projectTypes: ['Television Commercial', 'Digital Content']
      },
      {
        title: "Airbnb European Adventure Series",
        description: "Travel campaign showcasing unique European destinations",
        brief: "Wanderlust-inspiring content featuring unique Airbnb properties across Europe. Need director comfortable with travel production and lifestyle content.",
        budgetMin: 300000,
        budgetMax: 500000,
        location: "Barcelona, Spain",
        projectTypes: ['Digital Content', 'Documentary']
      },
      {
        title: "BMW Electric Vehicle Range",
        description: "Luxury automotive campaign for electric vehicle lineup",
        brief: "Premium campaign showcasing BMW electric range. Need director with automotive experience and ability to create aspirational, sophisticated content.",
        budgetMin: 600000,
        budgetMax: 900000,
        location: "Munich, Germany",
        projectTypes: ['Television Commercial']
      },
      {
        title: "Vancouver Craft Brewery Launch",
        description: "Craft brewery brand launch targeting local beer enthusiasts",
        brief: "Authentic, community-focused campaign for new craft brewery. Need director who understands Canadian culture and craft beer scene.",
        budgetMin: 35000,
        budgetMax: 60000,
        location: "Vancouver, Canada",
        projectTypes: ['Digital Content', 'Social Media']
      },
      {
        title: "Japanese Tourism Board Campaign",
        description: "Cultural tourism campaign promoting authentic Japanese experiences",
        brief: "Culturally sensitive campaign showcasing traditional and modern Japan. Need director with understanding of Japanese culture and tourism content experience.",
        budgetMin: 450000,
        budgetMax: 650000,
        location: "Tokyo, Japan",
        projectTypes: ['Documentary', 'Digital Content']
      }
    ];

    for (const project of projects) {
      const deadline = new Date();
      deadline.setMonth(deadline.getMonth() + Math.floor(Math.random() * 6) + 3);
      
      await client.query(`
        INSERT INTO projects (
          client_id, title, description, brief, budget_min, budget_max, 
          project_type, location, deadline, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
      `, [
        3,
        project.title,
        project.description,
        project.brief,
        project.budgetMin,
        project.budgetMax,
        project.projectTypes,
        project.location,
        deadline,
        'matching'
      ]);
      
      console.log(`✓ ${project.title}`);
      console.log(`  Location: ${project.location}`);
      console.log(`  Budget: $${project.budgetMin.toLocaleString()} - $${project.budgetMax.toLocaleString()}`);
    }

    console.log(`\n✅ Created ${projects.length} test projects`);
    console.log('\nProject Distribution:');
    console.log('• Budget Ranges: $25K-$60K (local), $200K-$500K (regional), $400K-$900K (premium), $800K+ (global)');
    console.log('• Locations: US Cities (SF, NY, LA, Austin), International (London, Barcelona, Munich, Vancouver, Tokyo)');
    console.log('• Creative Types: Automotive, Tech, Sports, Travel, Food/Beverage, Cultural, Fashion');
    console.log('\n🎯 Ready for comprehensive AI matching testing with geographic compatibility!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

createTestProjects();