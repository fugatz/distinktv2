import nodemailer from 'nodemailer';

async function testEmailDirect() {
  console.log('Testing Direct Email Send to robert@ruffian.co');
  console.log('=====================================');

  try {
    // Create transporter with Google Workspace SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GOOGLE_EMAIL_ADDRESS,
        pass: process.env.GOOGLE_APP_PASSWORD
      }
    });

    const mailOptions = {
      from: `"Distinkt.co" <${process.env.GOOGLE_EMAIL_ADDRESS}>`,
      to: 'robert@ruffian.co',
      subject: 'Test Email from Distinkt.co',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #6a8d8d;">Test Email from Distinkt.co</h2>
          <p>This is a test email to verify the email system is working correctly.</p>
          <p>If you received this, the email integration is functioning properly!</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            This email was sent from the Distinkt.co platform.<br>
            Distinkt.co - Creative Talent Matching Platform
          </p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Test email sent successfully to robert@ruffian.co');
    console.log('Message ID:', info.messageId);
    console.log('Email should arrive shortly');
    
  } catch (error) {
    console.error('Email sending error:', error.message);
  }
}

testEmailDirect();