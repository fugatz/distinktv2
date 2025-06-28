import nodemailer from 'nodemailer';

async function testUpdatedWelcomeEmail() {
  console.log('Testing Updated Welcome Email Format to robert@ruffian.co');
  console.log('=========================================================');

  try {
    // Create transporter with Google Workspace SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GOOGLE_EMAIL_ADDRESS,
        pass: process.env.GOOGLE_APP_PASSWORD
      }
    });

    // Create the clean welcome email content using the new format
    const welcomeEmailContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Distinkt.co</title>
        <style>
          .info { background-color: #f8fafa; border-left: 4px solid #6a8d8d; padding: 20px; margin: 25px 0; }
          .alert { background-color: #fff8e7; border: 1px solid #f0d000; border-radius: 6px; padding: 20px; margin: 25px 0; }
          .btn { background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block; letter-spacing: 1px; }
        </style>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafa;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); padding: 40px 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 300; letter-spacing: 2px;">
              DISTINKT.CO
            </h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px; font-weight: 300;">
              Creative Talent Matching Platform
            </p>
          </div>

          <!-- Welcome Content -->
          <div style="padding: 40px 30px;">
            <h2>Welcome aboard!</h2>
            <p>Hi Robert,</p>
            <p>Welcome aboard! As a standout <strong>Director</strong>, you're now part of a talent pool connecting with real gigs and creative projects.</p>
            
            <div class="info">
              <h3>Here's what to expect next:</h3>
              <ul>
                <li><strong>Tailored Gig Alerts</strong><br>
                    You'll receive notifications when new opportunities closely match your Director expertise.</li>
                <li><strong>Quick Setup Tools</strong><br>
                    Build your profile, showcase your skills, and start pitching in just a few minutes.</li>
                <li><strong>Dedicated Support</strong><br>
                    Our team is here to help your onboarding go smoothly from start to finish.</li>
              </ul>
            </div>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            
            <div class="alert">
              <h3>Next Steps:</h3>
              <ol>
                <li>Fill out or update your profile</li>
                <li>Explore the latest gigs in your field</li>
                <li>Let us know if you need assistance or adjustments</li>
              </ol>
            </div>
            
            <div style="text-align: center; margin: 35px 0;">
              <a href="https://distinkt.co/profile/director" class="btn">Complete Your Profile</a>
            </div>
            
            <p>Thank you for joining Distinkt.co. We're excited to see what you do next.</p>
            <p>Best regards,<br>The Distinkt.co Team</p>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafa; padding: 30px; text-align: center; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 14px; margin: 0 0 10px 0;">
              Welcome to the future of creative collaboration
            </p>
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              Distinkt.co | Creative Talent Matching Platform<br>
              This email was sent to a new director joining our platform
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"Distinkt.co Team" <${process.env.GOOGLE_EMAIL_ADDRESS}>`,
      to: 'robert@ruffian.co',
      subject: 'Welcome to Distinkt.co - Your Creative Journey Begins',
      html: welcomeEmailContent
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Updated welcome email sent successfully to robert@ruffian.co');
    console.log('📧 Message ID:', info.messageId);
    console.log('🎯 Clean, streamlined template format delivered');
    
  } catch (error) {
    console.error('❌ Welcome email error:', error.message);
  }
}

testUpdatedWelcomeEmail();