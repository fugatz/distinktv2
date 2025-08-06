import { OneSignalAvailabilityService } from './server/services/onesignal-availability.js';

async function testOneSignalAvailabilityService() {
  console.log('🧪 Testing OneSignal Availability Service...');
  
  try {
    // Initialize the service
    const service = new OneSignalAvailabilityService();
    console.log('✅ OneSignal service initialized successfully');
    
    // Test email template rendering
    const testData = {
      talentName: 'Test Director',
      projectTitle: 'Sample Commercial Project',
      clientName: 'Test Client',
      shootDate: '2025-09-15',
      location: 'Los Angeles, CA',
      dayRate: 5000,
      message: 'We would love to work with you on this exciting project.',
      responseToken: 'test-jwt-token-123',
      deadline: '2025-08-20'
    };
    
    console.log('📧 Testing email template rendering...');
    const emailTemplate = service.createEmailTemplate(testData);
    
    console.log('📧 Email template created successfully:');
    console.log('Subject:', emailTemplate.subject);
    console.log('HTML length:', emailTemplate.htmlBody.length);
    console.log('Text length:', emailTemplate.textBody.length);
    
    // Check for key elements in the email
    const hasProjectTitle = emailTemplate.htmlBody.includes(testData.projectTitle);
    const hasClientName = emailTemplate.htmlBody.includes(testData.clientName);
    const hasResponseToken = emailTemplate.htmlBody.includes(testData.responseToken);
    const hasDeadline = emailTemplate.htmlBody.includes('August 20');
    
    console.log('✅ Email template validation:');
    console.log('  - Contains project title:', hasProjectTitle);
    console.log('  - Contains client name:', hasClientName);
    console.log('  - Contains response token:', hasResponseToken);
    console.log('  - Contains deadline:', hasDeadline);
    
    if (hasProjectTitle && hasClientName && hasResponseToken && hasDeadline) {
      console.log('🎉 OneSignal Availability Service test PASSED!');
      console.log('✅ All essential email components are working correctly');
    } else {
      console.log('❌ OneSignal Availability Service test FAILED');
      console.log('❌ Some email components are missing');
    }
    
  } catch (error) {
    console.error('❌ OneSignal Availability Service test FAILED with error:');
    console.error(error);
  }
}

// Run the test
testOneSignalAvailabilityService().catch(console.error);