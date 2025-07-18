import express, { Express } from 'express';
import { db } from './db';
import { eq, and, sql } from 'drizzle-orm';
import { 
  users, 
  clientProfiles, 
  creatorProfiles, 
  directorProfiles, 
  photographerProfiles, 
  editorProfiles,
  projects,
  creatorProjectMatches,
  creativeAvailabilityChecks,
  treatments,
  projectMetrics,
  matchingAnalytics,
  UserRole
} from './schema';
import { WorkflowHelpers } from './workflow-state-machine';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Test application setup
export async function createTestApp(): Promise<Express> {
  const app = express();
  
  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  
  // Import and use routes
  const apiRoutes = require('./api-routes-example').default;
  app.use('/api', apiRoutes);
  
  // Error handling middleware
  app.use((error: any, req: any, res: any, next: any) => {
    console.error('Test app error:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error.message
    });
  });
  
  return app;
}

// Authentication helpers
export function generateTestToken(userId: number, role: UserRole): string {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );
}

export async function createTestUser(
  email: string, 
  role: UserRole, 
  additionalData?: any
): Promise<{ id: number; email: string; role: UserRole; authToken: string }> {
  const hashedPassword = await bcrypt.hash('test-password', 10);
  
  const [user] = await db
    .insert(users)
    .values({
      email,
      name: `Test ${role.charAt(0).toUpperCase() + role.slice(1)}`,
      password: hashedPassword,
      role,
      verified: true,
      status: 'active',
      ...additionalData
    })
    .returning();
  
  const authToken = generateTestToken(user.id, role);
  
  return {
    id: user.id,
    email: user.email,
    role: user.role!,
    authToken
  };
}

// Profile creation helpers
export async function createTestClientProfile(userId: number): Promise<number> {
  const [profile] = await db
    .insert(clientProfiles)
    .values({
      userId,
      companyName: 'Test Company Ltd',
      industry: 'Technology',
      companySize: 'medium',
      location: 'New York, NY',
      website: 'https://testcompany.com',
      bio: 'Test company for integration testing',
      contactEmail: 'contact@testcompany.com',
      phoneNumber: '+1-555-0123',
      agreementAccepted: true,
      agreementAcceptedDate: new Date()
    })
    .returning();
  
  return profile.id;
}

export async function createTestTalentProfile(
  userId: number, 
  role: 'director' | 'photographer' | 'editor' | 'creator',
  overrides?: any
): Promise<number> {
  const baseProfile = {
    userId,
    bio: `Test ${role} for integration testing`,
    location: 'Los Angeles, CA',
    availableForWork: true,
    experienceLevel: 'mid',
    dayRate: 1000 + Math.floor(Math.random() * 1000),
    remoteCapable: true,
    agreementAccepted: true,
    agreementAcceptedDate: new Date(),
    ...overrides
  };
  
  let profile;
  
  switch (role) {
    case 'director':
      [profile] = await db
        .insert(directorProfiles)
        .values({
          ...baseProfile,
          reelUrl: 'https://example.com/reel',
          portfolioUrls: ['https://example.com/portfolio1', 'https://example.com/portfolio2'],
          territories: ['US', 'CA'],
          availableRegions: ['North America'],
          travelWillingness: 'regional'
        })
        .returning();
      break;
      
    case 'photographer':
      [profile] = await db
        .insert(photographerProfiles)
        .values({
          ...baseProfile,
          portfolioUrls: ['https://example.com/photos1', 'https://example.com/photos2'],
          specialties: ['commercial', 'lifestyle'],
          equipment: ['Canon R5', 'Sigma 24-70mm'],
          studioAccess: true
        })
        .returning();
      break;
      
    case 'editor':
      [profile] = await db
        .insert(editorProfiles)
        .values({
          ...baseProfile,
          portfolioUrls: ['https://example.com/edits1', 'https://example.com/edits2'],
          software: ['Avid', 'Premiere Pro', 'After Effects'],
          specialties: ['commercial', 'narrative'],
          turnaroundTime: 'fast'
        })
        .returning();
      break;
      
    case 'creator':
      [profile] = await db
        .insert(creatorProfiles)
        .values({
          ...baseProfile,
          portfolioUrls: ['https://example.com/creator1', 'https://example.com/creator2'],
          platforms: ['instagram', 'tiktok', 'youtube'],
          totalFollowers: 100000,
          avgEngagementRate: 5.2,
          contentTypes: ['lifestyle', 'tech', 'fashion']
        })
        .returning();
      break;
  }
  
  return profile.id;
}

// Project creation helpers
export async function createTestProject(
  clientId: number, 
  overrides?: any
): Promise<{ id: number; title: string; clientId: number; status: string; createdAt: Date }> {
  const [project] = await db
    .insert(projects)
    .values({
      clientId,
      title: 'Test Project for Integration Testing',
      description: 'A comprehensive test project to verify the talent matching workflow',
      brief: 'Create engaging content that showcases our brand values',
      background: 'We are a technology company looking to expand our market presence',
      businessChallenge: 'Increase brand awareness among millennials',
      campaignObjectives: 'Drive engagement and conversions',
      targetAudience: 'Tech-savvy millennials aged 25-35',
      keyInsights: 'Authenticity and innovation are key drivers',
      campaignProposition: 'Technology that empowers creativity',
      toneAndManner: 'Innovative, authentic, inspiring',
      creativeDirection: 'Modern, clean, dynamic visual style',
      deliverables: ['30-second commercial', 'Social media assets', 'Behind-the-scenes content'],
      timing: 'Production in 4 weeks, delivery in 6 weeks',
      budget: 150000,
      currency: 'USD',
      location: 'New York, NY',
      shootDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      rolesNeeded: ['director', 'photographer', 'editor'],
      status: 'draft',
      ...overrides
    })
    .returning();
  
  return project;
}

// Match creation helpers
export async function createTestMatch(
  projectId: number,
  creatorId: number,
  role: UserRole,
  overrides?: any
): Promise<number> {
  const [match] = await db
    .insert(creatorProjectMatches)
    .values({
      projectId,
      creatorId,
      role,
      matchScore: 0.75 + Math.random() * 0.25, // 0.75 to 1.0
      matchReason: 'Generated for testing',
      tier: 'silver',
      confidence: 0.8,
      status: 'pending',
      adminResponse: 'pending',
      clientResponse: null,
      ...overrides
    })
    .returning();
  
  return match.id;
}

// Availability check helpers
export async function createTestAvailabilityCheck(
  projectId: number,
  userId: number,
  overrides?: any
): Promise<number> {
  const [check] = await db
    .insert(creativeAvailabilityChecks)
    .values({
      projectId,
      userId,
      status: 'pending',
      message: 'Are you available for this project?',
      responseDeadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      ...overrides
    })
    .returning();
  
  return check.id;
}

// Treatment helpers
export async function createTestTreatment(
  shortlistId: number,
  overrides?: any
): Promise<number> {
  const [treatment] = await db
    .insert(treatments)
    .values({
      shortlistId,
      content: 'Test treatment content for integration testing',
      status: 'pending',
      attachments: [],
      ...overrides
    })
    .returning();
  
  return treatment.id;
}

// Database cleanup helpers
export async function cleanupTestData(ids: number[]): Promise<void> {
  try {
    // Clean up in reverse dependency order
    await db.delete(matchingAnalytics).where(sql`project_id IN (${ids.join(',')})`);
    await db.delete(projectMetrics).where(sql`project_id IN (${ids.join(',')})`);
    await db.delete(treatments).where(sql`shortlist_id IN (SELECT id FROM shortlists WHERE project_id IN (${ids.join(',')}))`);
    await db.delete(creativeAvailabilityChecks).where(sql`project_id IN (${ids.join(',')})`);
    await db.delete(creatorProjectMatches).where(sql`project_id IN (${ids.join(',')})`);
    await db.delete(projects).where(sql`id IN (${ids.join(',')})`);
    await db.delete(clientProfiles).where(sql`user_id IN (${ids.join(',')})`);
    await db.delete(directorProfiles).where(sql`user_id IN (${ids.join(',')})`);
    await db.delete(photographerProfiles).where(sql`user_id IN (${ids.join(',')})`);
    await db.delete(editorProfiles).where(sql`user_id IN (${ids.join(',')})`);
    await db.delete(creatorProfiles).where(sql`user_id IN (${ids.join(',')})`);
    await db.delete(users).where(sql`id IN (${ids.join(',')})`);
  } catch (error) {
    console.error('Error cleaning up test data:', error);
  }
}

// Performance measurement helpers
export function measurePerformance<T>(
  operation: () => Promise<T>,
  label: string
): Promise<{ result: T; duration: number }> {
  return new Promise(async (resolve, reject) => {
    const startTime = Date.now();
    
    try {
      const result = await operation();
      const duration = Date.now() - startTime;
      
      console.log(`⏱️ ${label}: ${duration}ms`);
      
      resolve({ result, duration });
    } catch (error) {
      reject(error);
    }
  });
}

// Workflow state helpers
export async function resetWorkflowState(projectId: number): Promise<void> {
  await WorkflowHelpers.resetWorkflowState(projectId);
}

export async function advanceWorkflowToState(
  projectId: number, 
  targetState: string
): Promise<void> {
  const stateTransitions = [
    'idle',
    'matching_initiated',
    'admin_review',
    'availability_check',
    'client_shortlisting',
    'treatments_requested',
    'treatments_received',
    'winner_selected',
    'project_awarded'
  ];
  
  const currentState = WorkflowHelpers.getCurrentState(projectId);
  const currentIndex = stateTransitions.indexOf(currentState.value);
  const targetIndex = stateTransitions.indexOf(targetState);
  
  if (targetIndex > currentIndex) {
    for (let i = currentIndex + 1; i <= targetIndex; i++) {
      await WorkflowHelpers.transitionTo(projectId, stateTransitions[i]);
    }
  }
}

// Data validation helpers
export async function validateWorkflowConsistency(projectId: number): Promise<{
  isValid: boolean;
  errors: string[];
}> {
  const errors: string[] = [];
  
  // Get project
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId));
  
  if (!project) {
    errors.push('Project not found');
    return { isValid: false, errors };
  }
  
  // Check workflow state consistency
  const workflowState = WorkflowHelpers.getCurrentState(projectId);
  
  // Validate state transitions make sense
  if (project.status === 'awarded' && workflowState.value !== 'project_awarded') {
    errors.push('Project status and workflow state mismatch');
  }
  
  // Check matches exist for non-idle states
  if (workflowState.value !== 'idle') {
    const matches = await db
      .select()
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, projectId));
    
    if (matches.length === 0) {
      errors.push('No matches found for active project');
    }
  }
  
  // Check availability checks exist for appropriate states
  if (['availability_check', 'client_shortlisting'].includes(workflowState.value)) {
    const checks = await db
      .select()
      .from(creativeAvailabilityChecks)
      .where(eq(creativeAvailabilityChecks.projectId, projectId));
    
    if (checks.length === 0) {
      errors.push('No availability checks found for availability check state');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

// Mock response helpers
export function createMockResponse() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis()
  };
  
  return res;
}

export function createMockRequest(overrides?: any) {
  const req = {
    params: {},
    query: {},
    body: {},
    headers: {},
    user: null,
    files: [],
    ...overrides
  };
  
  return req;
}

// Test data assertions
export function expectValidProject(project: any) {
  expect(project).toHaveProperty('id');
  expect(project).toHaveProperty('title');
  expect(project).toHaveProperty('clientId');
  expect(project).toHaveProperty('status');
  expect(project).toHaveProperty('createdAt');
  expect(typeof project.id).toBe('number');
  expect(typeof project.title).toBe('string');
  expect(typeof project.clientId).toBe('number');
  expect(typeof project.status).toBe('string');
  expect(project.createdAt).toBeInstanceOf(Date);
}

export function expectValidMatch(match: any) {
  expect(match).toHaveProperty('id');
  expect(match).toHaveProperty('projectId');
  expect(match).toHaveProperty('creatorId');
  expect(match).toHaveProperty('role');
  expect(match).toHaveProperty('matchScore');
  expect(typeof match.id).toBe('number');
  expect(typeof match.projectId).toBe('number');
  expect(typeof match.creatorId).toBe('number');
  expect(typeof match.role).toBe('string');
  expect(typeof match.matchScore).toBe('number');
  expect(match.matchScore).toBeGreaterThan(0);
  expect(match.matchScore).toBeLessThanOrEqual(1);
}

export function expectValidUser(user: any) {
  expect(user).toHaveProperty('id');
  expect(user).toHaveProperty('email');
  expect(user).toHaveProperty('role');
  expect(user).toHaveProperty('authToken');
  expect(typeof user.id).toBe('number');
  expect(typeof user.email).toBe('string');
  expect(typeof user.role).toBe('string');
  expect(typeof user.authToken).toBe('string');
  expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
}

// Environment setup helpers
export function setupTestEnvironment() {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret';
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db';
  
  // Mock console.log to reduce noise in tests
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'info').mockImplementation(() => {});
  
  // Keep console.error for debugging
  jest.spyOn(console, 'error').mockImplementation((message) => {
    if (process.env.DEBUG_TESTS) {
      console.error(message);
    }
  });
}

export function teardownTestEnvironment() {
  jest.restoreAllMocks();
}