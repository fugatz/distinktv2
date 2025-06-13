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

    const welcomeEmailHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Distinkt.co</title>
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
            <h2 style="color: #333; font-size: 28px; margin: 0 0 20px 0; font-weight: 400;">
              Welcome to the Creative Community! 🎬
            </h2>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Hi Robert,<br><br>
              We're thrilled to have you join Distinkt.co as a <strong>Director</strong>. You're now part of an exclusive network of world-class creative talent that's reshaping how commercial projects come to life.
            </p>

            <div style="background-color: #f8fafa; border-left: 4px solid #6a8d8d; padding: 20px; margin: 25px 0;">
              <h3 style="color: #6a8d8d; margin: 0 0 15px 0; font-size: 18px;">What happens next?</h3>
              <ul style="color: #555; margin: 0; padding-left: 20px; line-height: 1.8;">
                <li><strong>Complete Your Profile:</strong> Add your portfolio, reel, and creative preferences</li>
                <li><strong>AI Matching:</strong> Our intelligent system will match you with perfect projects</li>
                <li><strong>Direct Opportunities:</strong> Receive curated project briefs that fit your style</li>
                <li><strong>Seamless Workflow:</strong> From brief to agreement, everything happens on platform</li>
              </ul>
            </div>

            <h3 style="color: #333; font-size: 20px; margin: 30px 0 15px 0;">Your Creative Journey Starts Here</h3>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Distinkt.co uses cutting-edge AI to analyze project briefs and match them with directors based on creative style, technical expertise, geographic preferences, and personal compatibility. No more generic casting calls – just projects that truly align with your vision.
            </p>

            <div style="text-align: center; margin: 35px 0;">
              <a href="https://distinkt.co/profile/director" style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block; letter-spacing: 1px;">
                COMPLETE YOUR PROFILE
              </a>
            </div>

            <div style="background-color: #fff8e7; border: 1px solid #f0d000; border-radius: 6px; padding: 20px; margin: 25px 0;">
              <h4 style="color: #b8860b; margin: 0 0 10px 0; font-size: 16px;">💡 Pro Tip</h4>
              <p style="color: #8b6914; margin: 0; font-size: 14px; line-height: 1.5;">
                The more detailed your profile, the better our AI matching becomes. Include your creative influences, preferred project types, and unique directorial approach to receive the most relevant opportunities.
              </p>
            </div>

            <h3 style="color: #333; font-size: 18px; margin: 30px 0 15px 0;">Need Support?</h3>
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 10px 0;">
              Our team is here to help you succeed. Reach out anytime:
            </p>
            <p style="color: #6a8d8d; font-size: 16px; margin: 0;">
              📧 <a href="mailto:support@distinkt.co" style="color: #6a8d8d; text-decoration: none;">support@distinkt.co</a>
            </p>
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
      subject: '🎬 Welcome to Distinkt.co - Your Creative Journey Begins',
      html: welcomeEmailHtml
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Director welcome email sent successfully to robert@ruffian.co');
    console.log('📧 Message ID:', info.messageId);
    console.log('🎨 Professional welcome email with complete onboarding delivered');
    
  } catch (error) {
    console.error('❌ Welcome email error:', error.message);
  }
}

testDirectorWelcome();