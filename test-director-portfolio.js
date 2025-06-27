import { dbWrapper } from './server/db-wrapper.js';
import { users, directorProfiles, portfolioItems } from './shared/schema.js';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

const db = dbWrapper.db;

export async function createTestDirector() {
  try {
    console.log('Creating test director...');
    
    // Create test user
    const hashedPassword = await bcrypt.hash('testpassword', 10);
    const [user] = await db.insert(users).values({
      email: 'testdirector@test.com',
      password: hashedPassword,
      role: 'director',
      name: 'Test Director',
      verified: true,
      status: 'active'
    }).returning();

    console.log('✅ Created user:', user.id);

    // Create director profile
    const [profile] = await db.insert(directorProfiles).values({
      userId: user.id,
      bio: 'Test director for portfolio testing',
      location: 'Los Angeles, CA',
      website: 'https://testdirector.com',
      availableForWork: true,
      experienceLevel: 'senior',
      dayRate: 5000,
      territories: ['US', 'Canada'],
      availableRegions: ['North America'],
      travelWillingness: 'international',
      remoteCapable: true
    }).returning();

    console.log('✅ Created director profile:', profile.id);

    // Create test portfolio items
    const portfolioData = [
      {
        directorId: profile.id,
        title: 'Premium Car Commercial',
        description: 'High-end automotive commercial showcasing luxury vehicle features',
        category: 'commercial',
        videoUrl: 'https://vimeo.com/123456789',
        thumbnailUrl: 'https://i.vimeocdn.com/video/123456789_640.jpg',
        clientName: 'Mercedes-Benz',
        year: 2024,
        displayOrder: 1,
        featured: true,
        isPublic: true,
        creativeIntent: 'Emphasize luxury and performance through cinematic storytelling',
        technicalApproach: 'Steadicam work with RED camera, natural lighting enhanced with LED panels',
        clientContext: 'Automotive industry, targeting affluent consumers aged 35-55',
        directorRole: 'Director only',
        budgetTier: 'High-End'
      },
      {
        directorId: profile.id,
        title: 'Tech Startup Brand Film',
        description: 'Inspiring brand story for emerging technology company',
        category: 'branded_content',
        videoUrl: 'https://vimeo.com/987654321',
        thumbnailUrl: 'https://i.vimeocdn.com/video/987654321_640.jpg',
        clientName: 'InnovateTech',
        year: 2024,
        displayOrder: 2,
        featured: false,
        isPublic: true,
        creativeIntent: 'Humanize technology through authentic storytelling and real user experiences',
        technicalApproach: 'Handheld camera work, natural lighting, documentary-style approach',
        clientContext: 'Technology sector, targeting investors and early adopters',
        directorRole: 'Director+DP',
        budgetTier: 'Mid-Range'
      },
      {
        directorId: profile.id,
        title: 'Fashion Campaign',
        description: 'Editorial fashion campaign with dynamic visual storytelling',
        category: 'fashion',
        videoUrl: 'https://vimeo.com/456789123',
        thumbnailUrl: 'https://i.vimeocdn.com/video/456789123_640.jpg',
        clientName: 'Vogue',
        year: 2023,
        displayOrder: 3,
        featured: true,
        isPublic: true,
        creativeIntent: 'Blend high fashion with urban environment to create striking contrast',
        technicalApproach: 'Multiple camera angles, creative lighting, slow-motion sequences',
        clientContext: 'Fashion industry, targeting style-conscious consumers',
        directorRole: 'Full Creative Lead',
        budgetTier: 'Premium'
      }
    ];

    const createdItems = [];
    for (const itemData of portfolioData) {
      const [item] = await db.insert(portfolioItems).values(itemData).returning();
      createdItems.push(item);
      console.log(`✅ Created portfolio item: ${item.title}`);
    }

    console.log('🎉 Test director and portfolio created successfully!');
    console.log(`User ID: ${user.id}, Director Profile ID: ${profile.id}`);
    console.log(`Created ${createdItems.length} portfolio items`);

    return { user, profile, portfolioItems: createdItems };
  } catch (error) {
    console.error('❌ Error creating test director:', error);
    throw error;
  }
}

export async function cleanupTestData() {
  try {
    console.log('Cleaning up test data...');
    
    // Clean up portfolio items first (due to foreign key constraints)
    const deletedItems = await db.delete(portfolioItems)
      .where(eq(portfolioItems.clientName, 'Mercedes-Benz'))
      .returning();
    
    await db.delete(portfolioItems)
      .where(eq(portfolioItems.clientName, 'InnovateTech'))
      .returning();
      
    await db.delete(portfolioItems)
      .where(eq(portfolioItems.clientName, 'Vogue'))
      .returning();

    // Clean up director profile
    const deletedProfiles = await db.delete(directorProfiles)
      .where(eq(directorProfiles.bio, 'Test director for portfolio testing'))
      .returning();

    // Clean up user
    const deletedUsers = await db.delete(users)
      .where(eq(users.email, 'testdirector@test.com'))
      .returning();

    console.log(`✅ Cleaned up ${deletedItems.length} portfolio items`);
    console.log(`✅ Cleaned up ${deletedProfiles.length} director profiles`);
    console.log(`✅ Cleaned up ${deletedUsers.length} users`);
    console.log('🧹 Cleanup completed successfully!');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  }
}

export async function testPortfolioSystem() {
  try {
    console.log('🚀 Starting portfolio system test...\n');
    
    // Create test data
    const testData = await createTestDirector();
    
    // Test querying the data
    console.log('\n📊 Testing data retrieval...');
    
    const userWithProfile = await db.select()
      .from(users)
      .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(eq(users.id, testData.user.id));
    
    console.log('✅ User with profile retrieved:', userWithProfile[0]);
    
    const profilePortfolio = await db.select()
      .from(portfolioItems)
      .where(eq(portfolioItems.directorId, testData.profile.id))
      .orderBy(portfolioItems.displayOrder);
    
    console.log(`✅ Portfolio items retrieved: ${profilePortfolio.length} items`);
    profilePortfolio.forEach(item => {
      console.log(`  - ${item.title} (${item.category}) - Featured: ${item.featured}`);
    });
    
    console.log('\n🎯 Test completed successfully!');
    console.log('Ready to test the portfolio system in the browser at:');
    console.log(`/director/${testData.profile.id}/portfolio`);
    
    return testData;
  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  }
}

// Run the test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testPortfolioSystem()
    .then(() => {
      console.log('\n✨ Test completed! You can now test the portfolio system.');
      console.log('Run cleanupTestData() when you\'re done testing.');
    })
    .catch(error => {
      console.error('Test failed:', error);
      process.exit(1);
    });
}