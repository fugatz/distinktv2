import { EmailService } from './server/services/email.js';

async function testDirectorWelcome() {
  console.log('Testing Director Welcome Email to robert@ruffian.co');
  console.log('==================================================');

  try {
    const success = await EmailService.sendDirectorWelcomeEmail(
      'robert@ruffian.co',
      'Robert',
      'https://distinkt.co/profile/director'
    );

    if (success) {
      console.log('✅ Director welcome email sent successfully to robert@ruffian.co');
      console.log('📧 Professional welcome email with complete onboarding info delivered');
    } else {
      console.log('❌ Failed to send director welcome email');
    }
    
  } catch (error) {
    console.error('❌ Welcome email error:', error.message);
  }
}

testDirectorWelcome();