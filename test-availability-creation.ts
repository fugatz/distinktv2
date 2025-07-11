import { DatabaseWrapper } from './server/db';
import dotenv from 'dotenv';

dotenv.config();

const db = new DatabaseWrapper();

async function testAvailabilityCheckCreation() {
  try {
    console.log('Testing availability check creation with all fields...');
    
    // Get a project and director for testing
    const projects = await db.getAllProjects();
    const directors = await db.getAllDirectors();
    
    if (projects.length === 0 || directors.length === 0) {
      console.log('No projects or directors found for testing');
      return;
    }
    
    const project = projects[0];
    const director = directors[0];
    
    console.log(`Using Project ID: ${project.id}, Director ID: ${director.id}`);
    
    // Create test data with ALL fields from the schema
    const testData = {
      projectId: project.id,
      directorId: director.id, 
      role: 'director' as const,
      status: 'pending' as const,
      requestSentAt: new Date(),
      
      // Optional fields - testing with some values
      message: 'Testing availability check creation',
      responseDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      
      // Work location fields
      workLocationCountry: 'United States',
      workLocationCity: 'Los Angeles',
      workLocationLat: 34.0522,
      workLocationLng: -118.2437,
      
      // Permit fields
      hasWorkPermit: true,
      workPermitDetails: 'Valid US work visa',
      
      // Rate fields
      proposedDayRate: 1500,
      proposedTotalFee: 15000,
      clientBudgetRange: '$10,000 - $20,000',
      rateNotes: 'Standard commercial rate',
      
      // Interest fields
      interestLevel: 8,
      
      // All other optional fields set to null/defaults
      responseReceivedAt: null,
      directorResponse: null,
      hasCalendarConflict: false,
      conflictDates: null,
      remindersSent: 0,
      lastReminderSent: null,
      rateStatus: 'pending' as const,
      rateNegotiationHistory: null,
      negotiatedDayRate: null,
      negotiatedTotalFee: null,
      finalizedRate: null,
      rateApprovedBy: null,
      rateApprovedAt: null,
      requestedTravelExpenses: null,
      approvedTravelExpenses: null,
      travelNotes: null,
      workPermitRequiredNotified: false,
      workPermitDocumentUrl: null,
      availableStartDate: null,
      availableEndDate: null,
      blackoutDates: null,
      canWorkWeekends: true,
      preferredStartTime: null,
      crewRequirements: null,
      equipmentRequirements: null,
      additionalRequirements: null,
      legalAgreementSigned: false,
      legalAgreementSignedAt: null,
      legalAgreementUrl: null,
      legalNotes: null,
      declineReason: null,
      notAvailableFrom: null,
      notAvailableTo: null,
      firstReminderSentAt: null,
      secondReminderSentAt: null,
      unableToWorkDates: null,
      alternativeTalentSuggested: null,
      availableFrom: null,
      availableTo: null,
      partialAvailability: false,
      availabilityNotes: null,
      emailSent: false,
      emailOpenedAt: null,
      emailClickedAt: null,
      formSubmittedAt: null,
      interestConfirmedAt: null,
      responseTime: null
    };
    
    // Attempt to create availability check
    const result = await db.createAvailabilityCheck(testData);
    
    console.log('✅ Availability check created successfully!');
    console.log('Result:', JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('❌ Error creating availability check:', error);
  } finally {
    await db.close();
  }
}

// Run the test
testAvailabilityCheckCreation().catch(console.error);