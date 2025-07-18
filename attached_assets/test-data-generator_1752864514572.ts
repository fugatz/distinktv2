import { db } from './db';
import { 
  createTestUser, 
  createTestClientProfile, 
  createTestTalentProfile, 
  createTestProject,
  createTestMatch,
  createTestAvailabilityCheck,
  cleanupTestData
} from './test-helpers';
import { UserRole } from './schema';

// Test data generation interface
interface TestDataSet {
  client: {
    id: number;
    email: string;
    role: UserRole;
    authToken: string;
  };
  admin: {
    id: number;
    email: string;
    role: UserRole;
    authToken: string;
  };
  talent: {
    id: number;
    userId: number;
    role: string;
    dayRate: number;
    tier?: string;
  }[];
  project: {
    id: number;
    title: string;
    clientId: number;
    status: string;
    createdAt: Date;
  };
  ids: number[];
}

// Generate comprehensive test data for integration tests
export async function generateTestData(): Promise<TestDataSet> {
  const ids: number[] = [];
  
  console.log('🏗️ Generating test data...');
  
  // Create admin user
  const admin = await createTestUser('admin@test.com', 'admin');
  ids.push(admin.id);
  
  // Create client user
  const client = await createTestUser('client@test.com', 'client');
  ids.push(client.id);
  
  // Create client profile
  const clientProfileId = await createTestClientProfile(client.id);
  ids.push(clientProfileId);
  
  // Create talent users and profiles
  const talentUsers = [];
  const talentProfiles = [];
  
  // Create directors
  for (let i = 0; i < 3; i++) {
    const user = await createTestUser(`director${i + 1}@test.com`, 'talent');
    ids.push(user.id);
    talentUsers.push(user);
    
    const profileId = await createTestTalentProfile(user.id, 'director', {
      dayRate: 1200 + (i * 200),
      experienceLevel: i === 0 ? 'senior' : i === 1 ? 'mid' : 'junior',
      territories: ['US', 'CA', 'UK'],
      availableRegions: ['North America', 'Europe'],
      reelUrl: `https://example.com/reel-director-${i + 1}`,
      portfolioUrls: [
        `https://example.com/portfolio-director-${i + 1}-1`,
        `https://example.com/portfolio-director-${i + 1}-2`
      ]
    });
    ids.push(profileId);
    
    talentProfiles.push({
      id: profileId,
      userId: user.id,
      role: 'director',
      dayRate: 1200 + (i * 200),
      tier: i === 0 ? 'gold' : i === 1 ? 'silver' : 'bronze'
    });
  }
  
  // Create photographers
  for (let i = 0; i < 3; i++) {
    const user = await createTestUser(`photographer${i + 1}@test.com`, 'talent');
    ids.push(user.id);
    talentUsers.push(user);
    
    const profileId = await createTestTalentProfile(user.id, 'photographer', {
      dayRate: 800 + (i * 150),
      experienceLevel: i === 0 ? 'senior' : i === 1 ? 'mid' : 'junior',
      specialties: ['commercial', 'lifestyle', 'product'],
      equipment: ['Canon R5', 'Sony A7R IV', 'Sigma 24-70mm', 'Profoto B1X'],
      studioAccess: i < 2,
      portfolioUrls: [
        `https://example.com/portfolio-photographer-${i + 1}-1`,
        `https://example.com/portfolio-photographer-${i + 1}-2`
      ]
    });
    ids.push(profileId);
    
    talentProfiles.push({
      id: profileId,
      userId: user.id,
      role: 'photographer',
      dayRate: 800 + (i * 150),
      tier: i === 0 ? 'gold' : i === 1 ? 'silver' : 'bronze'
    });
  }
  
  // Create editors
  for (let i = 0; i < 3; i++) {
    const user = await createTestUser(`editor${i + 1}@test.com`, 'talent');
    ids.push(user.id);
    talentUsers.push(user);
    
    const profileId = await createTestTalentProfile(user.id, 'editor', {
      dayRate: 600 + (i * 100),
      experienceLevel: i === 0 ? 'senior' : i === 1 ? 'mid' : 'junior',
      software: ['Avid Media Composer', 'Adobe Premiere Pro', 'Final Cut Pro', 'DaVinci Resolve'],
      specialties: ['commercial', 'narrative', 'documentary'],
      turnaroundTime: i === 0 ? 'fast' : i === 1 ? 'standard' : 'flexible',
      portfolioUrls: [
        `https://example.com/portfolio-editor-${i + 1}-1`,
        `https://example.com/portfolio-editor-${i + 1}-2`
      ]
    });
    ids.push(profileId);
    
    talentProfiles.push({
      id: profileId,
      userId: user.id,
      role: 'editor',
      dayRate: 600 + (i * 100),
      tier: i === 0 ? 'gold' : i === 1 ? 'silver' : 'bronze'
    });
  }
  
  // Create creators
  for (let i = 0; i < 3; i++) {
    const user = await createTestUser(`creator${i + 1}@test.com`, 'talent');
    ids.push(user.id);
    talentUsers.push(user);
    
    const profileId = await createTestTalentProfile(user.id, 'creator', {
      dayRate: 400 + (i * 100),
      experienceLevel: i === 0 ? 'senior' : i === 1 ? 'mid' : 'junior',
      platforms: ['instagram', 'tiktok', 'youtube', 'twitter'],
      totalFollowers: 50000 + (i * 25000),
      avgEngagementRate: 4.5 + (i * 0.5),
      contentTypes: ['lifestyle', 'tech', 'fashion', 'travel'],
      portfolioUrls: [
        `https://example.com/portfolio-creator-${i + 1}-1`,
        `https://example.com/portfolio-creator-${i + 1}-2`
      ]
    });
    ids.push(profileId);
    
    talentProfiles.push({
      id: profileId,
      userId: user.id,
      role: 'creator',
      dayRate: 400 + (i * 100),
      tier: i === 0 ? 'gold' : i === 1 ? 'silver' : 'bronze'
    });
  }
  
  // Create test project
  const project = await createTestProject(clientProfileId, {
    title: 'Integration Test Project - AI Talent Matching',
    description: 'A comprehensive test project for validating the complete talent matching workflow',
    brief: 'Create compelling video content that showcases innovation in technology',
    background: 'We are launching a new product and need creative talent to bring our vision to life',
    businessChallenge: 'Stand out in a competitive market with authentic, engaging content',
    campaignObjectives: 'Increase brand awareness, drive engagement, and generate leads',
    targetAudience: 'Tech-savvy professionals aged 25-45',
    keyInsights: 'Authenticity and innovation resonate with our audience',
    campaignProposition: 'Technology that empowers human creativity',
    toneAndManner: 'Professional yet approachable, innovative, inspiring',
    creativeDirection: 'Modern, clean aesthetic with dynamic storytelling',
    deliverables: [
      '60-second hero video',
      '30-second social media cut',
      '15-second teaser',
      'Behind-the-scenes content',
      'Still photography assets'
    ],
    timing: 'Pre-production: 1 week, Production: 2 weeks, Post-production: 2 weeks',
    budget: 200000,
    currency: 'USD',
    location: 'San Francisco, CA',
    shootDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 3 weeks from now
    rolesNeeded: ['director', 'photographer', 'editor', 'creator'],
    status: 'active',
    category: 'commercial'
  });
  ids.push(project.id);
  
  console.log('✅ Test data generated successfully');
  console.log(`📊 Created: ${talentProfiles.length} talent profiles, 1 client, 1 admin, 1 project`);
  
  return {
    client,
    admin,
    talent: talentProfiles,
    project,
    ids
  };
}

// Generate seed data for specific test scenarios
export async function generateScenarioData(scenario: 'happy-path' | 'error-handling' | 'performance'): Promise<TestDataSet> {
  switch (scenario) {
    case 'happy-path':
      return generateHappyPathData();
    case 'error-handling':
      return generateErrorHandlingData();
    case 'performance':
      return generatePerformanceData();
    default:
      return generateTestData();
  }
}

// Generate data optimized for happy path testing
async function generateHappyPathData(): Promise<TestDataSet> {
  const baseData = await generateTestData();
  
  // Add additional high-quality talent for successful matches
  const extraTalent = [];
  
  // Add premium directors
  for (let i = 0; i < 2; i++) {
    const user = await createTestUser(`premium-director${i + 1}@test.com`, 'talent');
    baseData.ids.push(user.id);
    
    const profileId = await createTestTalentProfile(user.id, 'director', {
      dayRate: 2000 + (i * 300),
      experienceLevel: 'senior',
      territories: ['US', 'CA', 'UK', 'AU'],
      availableRegions: ['Global'],
      reelUrl: `https://example.com/premium-reel-${i + 1}`,
      portfolioUrls: [
        `https://example.com/premium-portfolio-${i + 1}-1`,
        `https://example.com/premium-portfolio-${i + 1}-2`,
        `https://example.com/premium-portfolio-${i + 1}-3`
      ],
      agreementAccepted: true,
      agreementAcceptedDate: new Date()
    });
    baseData.ids.push(profileId);
    
    extraTalent.push({
      id: profileId,
      userId: user.id,
      role: 'director',
      dayRate: 2000 + (i * 300),
      tier: 'gold'
    });
  }
  
  baseData.talent = [...baseData.talent, ...extraTalent];
  
  return baseData;
}

// Generate data for error handling testing
async function generateErrorHandlingData(): Promise<TestDataSet> {
  const baseData = await generateTestData();
  
  // Add talent with incomplete profiles
  const incompleteUser = await createTestUser('incomplete@test.com', 'talent');
  baseData.ids.push(incompleteUser.id);
  
  const incompleteProfileId = await createTestTalentProfile(incompleteUser.id, 'director', {
    dayRate: null, // Missing required field
    experienceLevel: null,
    agreementAccepted: false // Not accepted agreement
  });
  baseData.ids.push(incompleteProfileId);
  
  baseData.talent.push({
    id: incompleteProfileId,
    userId: incompleteUser.id,
    role: 'director',
    dayRate: 0,
    tier: 'unranked'
  });
  
  return baseData;
}

// Generate data for performance testing
async function generatePerformanceData(): Promise<TestDataSet> {
  const baseData = await generateTestData();
  
  // Add many talent profiles for performance testing
  const performanceTalent = [];
  
  for (let i = 0; i < 50; i++) {
    const role = ['director', 'photographer', 'editor', 'creator'][i % 4] as 'director' | 'photographer' | 'editor' | 'creator';
    const user = await createTestUser(`perf-${role}${i + 1}@test.com`, 'talent');
    baseData.ids.push(user.id);
    
    const profileId = await createTestTalentProfile(user.id, role, {
      dayRate: 500 + (i * 50),
      experienceLevel: ['junior', 'mid', 'senior'][i % 3],
      agreementAccepted: true,
      agreementAcceptedDate: new Date()
    });
    baseData.ids.push(profileId);
    
    performanceTalent.push({
      id: profileId,
      userId: user.id,
      role,
      dayRate: 500 + (i * 50),
      tier: ['bronze', 'silver', 'gold'][i % 3]
    });
  }
  
  baseData.talent = [...baseData.talent, ...performanceTalent];
  
  return baseData;
}

// Generate matches for existing project and talent
export async function generateTestMatches(projectId: number, talentIds: number[]): Promise<number[]> {
  const matchIds = [];
  
  for (let i = 0; i < talentIds.length; i++) {
    const talentId = talentIds[i];
    const role = ['director', 'photographer', 'editor', 'creator'][i % 4] as UserRole;
    
    const matchId = await createTestMatch(projectId, talentId, role, {
      matchScore: 0.6 + (Math.random() * 0.4), // 0.6 to 1.0
      matchReason: `AI-generated match for ${role}`,
      tier: ['bronze', 'silver', 'gold'][Math.floor(Math.random() * 3)],
      confidence: 0.7 + (Math.random() * 0.3),
      status: 'pending',
      adminResponse: 'pending'
    });
    
    matchIds.push(matchId);
  }
  
  return matchIds;
}

// Generate availability checks for project
export async function generateTestAvailabilityChecks(projectId: number, userIds: number[]): Promise<number[]> {
  const checkIds = [];
  
  for (const userId of userIds) {
    const checkId = await createTestAvailabilityCheck(projectId, userId, {
      message: 'Are you available for this exciting project opportunity?',
      responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
      status: 'pending'
    });
    
    checkIds.push(checkId);
  }
  
  return checkIds;
}

// Generate realistic project variations
export async function generateProjectVariations(clientProfileId: number): Promise<any[]> {
  const variations = [
    {
      title: 'Brand Campaign - Luxury Fashion',
      category: 'fashion',
      budget: 500000,
      rolesNeeded: ['director', 'photographer'],
      location: 'Paris, France',
      description: 'High-end fashion campaign for luxury brand launch'
    },
    {
      title: 'Product Launch - Tech Startup',
      category: 'technology',
      budget: 150000,
      rolesNeeded: ['director', 'editor', 'creator'],
      location: 'Austin, TX',
      description: 'Dynamic product launch video for innovative startup'
    },
    {
      title: 'Documentary - Environmental Impact',
      category: 'documentary',
      budget: 75000,
      rolesNeeded: ['director', 'editor'],
      location: 'Various locations',
      description: 'Documentary exploring environmental sustainability'
    },
    {
      title: 'Social Media Campaign - Food & Beverage',
      category: 'food',
      budget: 100000,
      rolesNeeded: ['photographer', 'creator'],
      location: 'Los Angeles, CA',
      description: 'Social-first content for food brand awareness'
    }
  ];
  
  const projects = [];
  
  for (const variation of variations) {
    const project = await createTestProject(clientProfileId, variation);
    projects.push(project);
  }
  
  return projects;
}

// Generate test data with specific workflow states
export async function generateWorkflowStateData(state: string): Promise<TestDataSet> {
  const baseData = await generateTestData();
  
  // Generate matches and advance to specific state
  const matchIds = await generateTestMatches(
    baseData.project.id, 
    baseData.talent.slice(0, 5).map(t => t.userId)
  );
  
  if (state === 'availability_check') {
    await generateTestAvailabilityChecks(
      baseData.project.id,
      baseData.talent.slice(0, 3).map(t => t.userId)
    );
  }
  
  return baseData;
}

// Validate generated test data
export async function validateTestData(data: TestDataSet): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = [];
  
  // Validate client
  if (!data.client.id || !data.client.email || !data.client.authToken) {
    errors.push('Invalid client data');
  }
  
  // Validate admin
  if (!data.admin.id || !data.admin.email || !data.admin.authToken) {
    errors.push('Invalid admin data');
  }
  
  // Validate talent
  if (!data.talent || data.talent.length === 0) {
    errors.push('No talent data generated');
  }
  
  for (const talent of data.talent) {
    if (!talent.id || !talent.userId || !talent.role || !talent.dayRate) {
      errors.push(`Invalid talent data for ${talent.role}`);
    }
  }
  
  // Validate project
  if (!data.project.id || !data.project.title || !data.project.clientId) {
    errors.push('Invalid project data');
  }
  
  // Validate IDs for cleanup
  if (!data.ids || data.ids.length === 0) {
    errors.push('No IDs provided for cleanup');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

// Export cleanup function
export { cleanupTestData };