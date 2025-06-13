import nodemailer from 'nodemailer';

async function testDirectorWelcome() {
  console.log('Testing Director Welcome Email to robert@ruffian.co');
  console.log('==================================================');

  try {
    // Create transporter with Google Workspace SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GOOGLE_EMAIL_ADDRESS,
        pass: process.env.GOOGLE_APP_PASSWORD
      }
    });

    // Test using the email service directly
    const { EmailService } = await import('./server/services/email.js');
    
    const success = await EmailService.sendDirectorWelcomeEmail(
      'robert@ruffian.co',
      'Robert',
      'https://distinkt.co/profile/director'
    );

    if (success) {
      console.log('✅ Updated director welcome email sent successfully to robert@ruffian.co');
      console.log('📧 Clean template format with professional Distinkt.co branding');
      console.log('🎯 Streamlined onboarding content delivered');
    } else {
      console.log('❌ Failed to send updated director welcome email');
    }
    
  } catch (error) {
    console.error('❌ Welcome email error:', error.message);
  }
}

testDirectorWelcome();