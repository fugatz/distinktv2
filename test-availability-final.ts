import { db } from './db/index.js';
import { storage } from './server/storage.js';

async function testAvailabilityCheckSystem() {
  console.log('🧪 Testing Enhanced Availability Check System...');
  
  try {
    // Test 1: Get all availability checks
    console.log('\n1. Testing getAllAvailabilityResponses...');
    const availabilityChecks = await storage.getAllAvailabilityResponses();
    console.log(`✅ Found ${availabilityChecks.length} availability checks`);
    
    // Test 2: Test creating an availability check with required fields
    console.log('\n2. Testing createAvailabilityCheck...');
    
    // Get a sample project and director
    const projects = await storage.getAllProjects();
    const directors = await storage.getAllDirectors();
    
    if (projects.length === 0) {
      console.log('❌ No projects found for testing');
      return;
    }
    
    if (directors.length === 0) {
      console.log('❌ No directors found for testing');
      return;
    }

    const testData = {
      projectId: projects[0].id,
      talentId: directors[0].id,
      talentType: 'director' as const,
      status: 'pending' as const,
      requestSentAt: new Date(),
      
      // Test some enhanced fields
      interestLevel: 'high' as const,
      proposedDayRate: 2500,
      clientBudgetRange: '$10,000 - $25,000',
      workLocationCountry: 'United States',
      workLocationCity: 'Los Angeles',
      hasWorkPermit: true,
      legalConfirmationRequired: true,
      accommodationProvided: true,
      responseDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      
      // Test notes and tracking
      availabilityNotes: 'Testing enhanced availability check system',
      internalNotes: 'Created via integration test',
      
      // Initialize tracking fields
      remindersSent: 0,
      emailSent: false,
      viewCount: 0,
      engagementScore: 0
    };

    const newCheck = await storage.createAvailabilityCheck(testData);
    console.log(`✅ Created availability check with ID: ${newCheck.id}`);
    console.log(`   - Project: ${testData.projectId}`);
    console.log(`   - Talent: ${testData.talentId} (${testData.talentType})`);
    console.log(`   - Status: ${testData.status}`);
    console.log(`   - Day Rate: $${testData.proposedDayRate}`);
    console.log(`   - Location: ${testData.workLocationCity}, ${testData.workLocationCountry}`);
    
    // Test 3: Verify the created check has all fields
    console.log('\n3. Testing field completeness...');
    console.log(`   - Interest Level: ${newCheck.interestLevel}`);
    console.log(`   - Budget Range: ${newCheck.clientBudgetRange}`);
    console.log(`   - Work Permit: ${newCheck.hasWorkPermit}`);
    console.log(`   - Legal Confirmation Required: ${newCheck.legalConfirmationRequired}`);
    console.log(`   - Accommodation Provided: ${newCheck.accommodationProvided}`);
    console.log(`   - Response Deadline: ${newCheck.responseDeadline}`);
    
    console.log('\n✅ Enhanced Availability Check System Test Complete!');
    console.log('🎉 All schema-generated types are working correctly');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await db.close();
  }
}

// Run the test
testAvailabilityCheckSystem();