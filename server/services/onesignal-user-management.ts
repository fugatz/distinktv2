import { db } from '../db';
import { users, oneSignalPlayers } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export interface WelcomeEmailData {
  userName: string;
  firstName?: string;
  lastName?: string;
  preferredName?: string;
  userRole: string;
  experienceLevel?: string;
  primarySpecialty?: string;
  topTags?: string;
  portfolioCount?: number;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  instagram?: string;
  portfolioUrl?: string;
  onboardingComplete?: string;
  dashboardUrl: string;
  supportEmail: string;
}

export interface VerificationEmailData {
  userName: string;
  verificationUrl: string;
}

export interface AvailabilityCheckData {
  talentName: string;
  projectTitle: string;
  clientName: string;
  deadline: string;
  projectId: string;
  talentId: string;
  checkId: string;
}

export class OneSignalUserManagement {
  private static instance: OneSignalUserManagement;
  private appId: string;
  private restApiKey: string;
  
  constructor() {
    this.appId = process.env.ONESIGNAL_APP_ID || '';
    this.restApiKey = process.env.ONESIGNAL_REST_API_KEY || '';
  }

  static getInstance(): OneSignalUserManagement {
    if (!OneSignalUserManagement.instance) {
      OneSignalUserManagement.instance = new OneSignalUserManagement();
    }
    return OneSignalUserManagement.instance;
  }

  /**
   * Add user to OneSignal segments/lists during signup
   */
  async addUserToLists(userId: number, email: string, role: string): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping list management');
        return false;
      }

      // Create user tags for segmentation
      const tags = {
        user_role: role,
        user_status: 'active',
        signup_date: new Date().toISOString().split('T')[0],
        sitewide_list: 'true',
        new_user_list: 'true'
      };

      // Add role-specific tags
      switch (role) {
        case 'director':
          tags['director_list'] = 'true';
          tags['talent_list'] = 'true';
          break;
        case 'photographer':
          tags['photographer_list'] = 'true';
          tags['talent_list'] = 'true';
          break;
        case 'editor':
          tags['editor_list'] = 'true';
          tags['talent_list'] = 'true';
          break;
        case 'creator':
          tags['creator_list'] = 'true';
          tags['talent_list'] = 'true';
          break;
        case 'client':
          tags['client_list'] = 'true';
          break;
      }

      // Create or update user in OneSignal
      const userPayload = {
        app_id: this.appId,
        identifier: email,
        tags: tags
      };

      const response = await fetch('https://onesignal.com/api/v1/players', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(userPayload),
      });

      if (!response.ok) {
        console.error('OneSignal user creation failed:', response.status, response.statusText);
        return false;
      }

      const result = await response.json();
      console.log(`✅ User added to OneSignal lists: ${email} (${role})`);
      
      return true;

    } catch (error) {
      console.error('Failed to add user to OneSignal lists:', error);
      return false;
    }
  }

  /**
   * Send simple email verification (functional only)
   */
  async sendSimpleVerificationEmail(email: string, verificationData: VerificationEmailData): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping verification email');
        return false;
      }

      const simpleVerificationTemplate = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2>Please verify your email address</h2>
          <p>Hi ${verificationData.userName},</p>
          <p>Please verify your email address to complete your Distinkt.co registration:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationData.verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Verify Email Address
            </a>
          </div>
          <p>Or copy and paste this link: <a href="${verificationData.verificationUrl}">${verificationData.verificationUrl}</a></p>
          <p>This link expires in 24 hours.</p>
          <p>Thanks,<br>Distinkt Team</p>
        </div>
      `;

      const notificationData = {
        app_id: this.appId,
        include_email_tokens: [email],
        email_subject: "Please verify your email address",
        email_body: simpleVerificationTemplate,
        headings: { en: "Verify Your Email" },
        contents: { en: "Please verify your email to complete registration" },
        data: {
          email_type: 'verification',
          verification_url: verificationData.verificationUrl
        }
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OneSignal verification email failed:', response.status, errorText);
        return false;
      }

      const result = await response.json();
      console.log(`✅ Verification email sent to: ${email}`);
      
      return true;

    } catch (error) {
      console.error('Failed to send verification email:', error);
      return false;
    }
  }

  /**
   * Send welcome email to new user with enhanced personalization
   */
  async sendWelcomeEmail(email: string, welcomeData: WelcomeEmailData): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping welcome email');
        return false;
      }

      // Prepare personalization data for Liquid template variables
      const customData: Record<string, string> = {
        user_role: welcomeData.userRole,
        role: welcomeData.userRole,
        welcome_type: 'new_user',
        dashboard_url: welcomeData.dashboardUrl,
        support_email: welcomeData.supportEmail,
      };

      // Add optional personalization fields
      if (welcomeData.firstName) customData.first_name = welcomeData.firstName;
      if (welcomeData.lastName) customData.last_name = welcomeData.lastName;
      if (welcomeData.preferredName) customData.preferred_name = welcomeData.preferredName;
      if (welcomeData.experienceLevel) customData.experience_level = welcomeData.experienceLevel;
      if (welcomeData.primarySpecialty) customData.primary_specialty = welcomeData.primarySpecialty;
      if (welcomeData.topTags) customData.top_tags = welcomeData.topTags;
      if (welcomeData.portfolioCount !== undefined) customData.portfolio_count = String(welcomeData.portfolioCount);
      if (welcomeData.city) customData.city = welcomeData.city;
      if (welcomeData.country) customData.country = welcomeData.country;
      if (welcomeData.timezone) customData.timezone = welcomeData.timezone;
      if (welcomeData.language) customData.language = welcomeData.language;
      if (welcomeData.instagram) customData.instagram = welcomeData.instagram;
      if (welcomeData.portfolioUrl) customData.portfolio_url = welcomeData.portfolioUrl;
      if (welcomeData.onboardingComplete) customData.onboarding_complete = welcomeData.onboardingComplete;

      const notificationData = {
        app_id: this.appId,
        include_email_tokens: [email],
        template_id: '681290b5-183b-4d1a-9085-e79466425af4', // Use OneSignal dashboard template with Liquid variables
        email_subject: `Welcome to Distinkt.co${welcomeData.firstName ? ', ' + welcomeData.firstName : ''}! 🎬`,
        headings: { en: `Welcome to Distinkt.co!` },
        contents: { en: `Your ${welcomeData.userRole} account is ready. Start exploring opportunities!` },
        custom_data: customData, // OneSignal will make these available in Liquid templates
        data: customData, // Also pass in data field for compatibility
        external_id: uuidv4() // Unique UUID bypasses OneSignal's 30-day deduplication
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OneSignal welcome email failed:', response.status, errorText);
        return false;
      }

      const result = await response.json();
      console.log(`✅ Welcome email sent to: ${email} with personalization:`, {
        firstName: welcomeData.firstName,
        role: welcomeData.userRole,
        experienceLevel: welcomeData.experienceLevel,
        city: welcomeData.city,
        portfolioCount: welcomeData.portfolioCount
      });
      
      return true;

    } catch (error) {
      console.error('Failed to send welcome email:', error);
      return false;
    }
  }

  /**
   * Send availability check email with interactive buttons
   */
  async sendAvailabilityCheck(email: string, availabilityData: AvailabilityCheckData): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping availability check');
        return false;
      }

      const availabilityTemplate = this.generateAvailabilityCheckTemplate(availabilityData);

      const notificationData = {
        app_id: this.appId,
        include_email_tokens: [email],
        email_subject: `🎬 Project Opportunity: ${availabilityData.projectTitle}`,
        email_body: availabilityTemplate,
        headings: { en: `New Project Opportunity!` },
        contents: { en: `${availabilityData.clientName} is interested in working with you on "${availabilityData.projectTitle}"` },
        template_id: 'availability_check_template',
        data: {
          project_id: availabilityData.projectId,
          talent_id: availabilityData.talentId,
          check_id: availabilityData.checkId,
          notification_type: 'availability_check'
        },
        web_buttons: [
          {
            id: "available_yes",
            text: "✅ I'm Available",
            url: `${process.env.FRONTEND_URL}/availability/respond/${availabilityData.checkId}?response=available`
          },
          {
            id: "available_no", 
            text: "❌ Not Available",
            url: `${process.env.FRONTEND_URL}/availability/respond/${availabilityData.checkId}?response=unavailable`
          },
          {
            id: "view_project",
            text: "👁️ View Project Details",
            url: `${process.env.FRONTEND_URL}/projects/${availabilityData.projectId}`
          }
        ]
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OneSignal availability check failed:', response.status, errorText);
        return false;
      }

      const result = await response.json();
      console.log(`✅ Availability check sent to: ${email}`);
      
      return true;

    } catch (error) {
      console.error('Failed to send availability check:', error);
      return false;
    }
  }

  /**
   * Update user tags (for moving from new_user_list after 30 days, etc.)
   */
  async updateUserTags(email: string, tags: Record<string, string>): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping tag update');
        return false;
      }

      const updatePayload = {
        app_id: this.appId,
        identifier: email,
        device_type: 11, // Email device type
        tags: tags
      };

      const response = await fetch('https://onesignal.com/api/v1/players', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        console.error('OneSignal tag update failed:', response.status);
        return false;
      }

      console.log(`✅ Updated OneSignal tags for: ${email}`);
      return true;

    } catch (error) {
      console.error('Failed to update OneSignal tags:', error);
      return false;
    }
  }

  /**
   * Remove user from new_user_list after 30 days
   */
  async graduateFromNewUserList(email: string): Promise<boolean> {
    return await this.updateUserTags(email, {
      new_user_list: 'false',
      user_status: 'established'
    });
  }

  /**
   * Trigger onboarding journey for a user
   * This enrolls the user into the automated onboarding sequence
   */
  async triggerOnboardingJourney(email: string, userData: {
    userName: string;
    userRole: string;
    userId: number;
    signupDate?: string;
  }): Promise<boolean> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping onboarding journey');
        return false;
      }

      // Tags that trigger entry into the onboarding journey
      const onboardingTags = {
        // Journey trigger tags
        onboarding_status: 'started',
        journey_trigger: 'onboarding',
        
        // User data for personalization
        user_name: userData.userName,
        user_role: userData.userRole,
        user_id: userData.userId.toString(),
        
        // Onboarding progress tracking
        onboarding_step: 'welcome',
        onboarding_start_date: userData.signupDate || new Date().toISOString().split('T')[0],
        
        // Segmentation tags
        new_user: 'true',
        first_session: 'true',
        profile_complete: 'false',
        
        // Journey metadata
        entry_point: 'manual_trigger',
        journey_version: 'v1'
      };

      console.log(`🚀 Triggering onboarding journey for: ${email}`);
      console.log('📋 Journey tags:', onboardingTags);

      // Send tags to enroll user in journey
      const tagResult = await this.updateUserTags(email, onboardingTags);

      if (tagResult) {
        console.log(`✅ Onboarding journey triggered for: ${email}`);
        console.log(`🎯 User will receive automated onboarding sequence`);
        return true;
      } else {
        console.error(`❌ Failed to trigger onboarding journey for: ${email}`);
        return false;
      }

    } catch (error) {
      console.error('Failed to trigger onboarding journey:', error);
      return false;
    }
  }

  /**
   * Update onboarding progress step
   */
  async updateOnboardingProgress(email: string, step: string, data?: Record<string, any>): Promise<boolean> {
    const progressTags = {
      onboarding_step: step,
      onboarding_last_update: new Date().toISOString(),
      ...data
    };

    console.log(`📈 Updating onboarding progress for ${email}: ${step}`);
    return await this.updateUserTags(email, progressTags);
  }

  /**
   * Mark onboarding as completed
   */
  async completeOnboarding(email: string): Promise<boolean> {
    const completionTags = {
      onboarding_status: 'completed',
      onboarding_step: 'completed',
      onboarding_completion_date: new Date().toISOString().split('T')[0],
      profile_complete: 'true',
      new_user: 'false'
    };

    console.log(`🎉 Marking onboarding as completed for: ${email}`);
    return await this.updateUserTags(email, completionTags);
  }

  /**
   * Generate welcome email HTML template
   */
  private generateWelcomeEmailTemplate(data: WelcomeEmailData): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Distinkt.co</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
    <div style="max-width: 600px; margin: 0 auto; background-color: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; padding: 40px 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; font-weight: 300;">🎬 Welcome to Distinkt.co</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your creative journey starts here</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 40px 30px;">
            <h2 style="color: #333; margin-bottom: 20px;">Hi ${data.userName}! 👋</h2>
            
            <p style="color: #666; line-height: 1.6; font-size: 16px;">
                Welcome to Distinkt.co! Your <strong>${data.userRole}</strong> account has been successfully created and you're ready to start exploring new opportunities.
            </p>
            
            <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin: 30px 0;">
                <h3 style="color: #333; margin-top: 0;">🚀 Get Started:</h3>
                <ul style="color: #666; line-height: 1.8; padding-left: 20px;">
                    ${data.userRole === 'client' ? `
                    <li>Browse our talented creative professionals</li>
                    <li>Post your first project brief</li>
                    <li>Start receiving AI-powered talent recommendations</li>
                    ` : `
                    <li>Complete your profile and questionnaire</li>
                    <li>Upload your portfolio showcasing your best work</li>
                    <li>Get matched with exciting project opportunities</li>
                    `}
                </ul>
            </div>
            
            <div style="text-align: center; margin: 40px 0;">
                <a href="${data.dashboardUrl}" style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; text-decoration: none; padding: 15px 30px; border-radius: 6px; font-weight: 500; display: inline-block;">
                    Go to Dashboard
                </a>
            </div>
            
            <div style="border-top: 1px solid #eee; padding-top: 30px; margin-top: 40px;">
                <p style="color: #999; font-size: 14px; line-height: 1.6;">
                    Questions? We're here to help! Contact us at <a href="mailto:${data.supportEmail}" style="color: #6A8D8D;">${data.supportEmail}</a>
                </p>
                
                <p style="color: #999; font-size: 12px; margin-top: 20px;">
                    This email was sent to you because you created an account on Distinkt.co. 
                    If you didn't create this account, please contact our support team.
                </p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="background: #333; color: white; padding: 20px; text-align: center;">
            <p style="margin: 0; font-size: 14px;">© 2025 Distinkt.co - Connecting Creative Talent Worldwide</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * Generate availability check email HTML template with buttons
   */
  private generateAvailabilityCheckTemplate(data: AvailabilityCheckData): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Project Opportunity - ${data.projectTitle}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
    <div style="max-width: 600px; margin: 0 auto; background-color: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; padding: 30px 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px; font-weight: 300;">🎬 New Project Opportunity</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Response Required Within 48 Hours</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 30px;">
            <h2 style="color: #333; margin-bottom: 20px;">Hi ${data.talentName}! 👋</h2>
            
            <p style="color: #666; line-height: 1.6; font-size: 16px;">
                Great news! <strong>${data.clientName}</strong> is interested in working with you on an exciting new project.
            </p>
            
            <!-- Project Details -->
            <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin: 25px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px;">📝 Project Details:</h3>
                <table style="width: 100%; color: #666;">
                    <tr>
                        <td style="padding: 8px 0; font-weight: 500; width: 120px;">Project:</td>
                        <td style="padding: 8px 0;">${data.projectTitle}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: 500;">Client:</td>
                        <td style="padding: 8px 0;">${data.clientName}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; font-weight: 500;">Deadline:</td>
                        <td style="padding: 8px 0;">${data.deadline}</td>
                    </tr>
                </table>
            </div>
            
            <!-- Action Buttons -->
            <div style="text-align: center; margin: 40px 0;">
                <p style="color: #333; font-size: 18px; font-weight: 500; margin-bottom: 25px;">
                    Are you available for this project?
                </p>
                
                <div style="margin: 20px 0;">
                    <a href="${process.env.FRONTEND_URL}/availability/respond/${data.checkId}?response=available" 
                       style="background: #28a745; color: white; text-decoration: none; padding: 15px 25px; border-radius: 6px; font-weight: 500; display: inline-block; margin: 5px 10px;">
                        ✅ I'm Available
                    </a>
                    
                    <a href="${process.env.FRONTEND_URL}/availability/respond/${data.checkId}?response=unavailable" 
                       style="background: #dc3545; color: white; text-decoration: none; padding: 15px 25px; border-radius: 6px; font-weight: 500; display: inline-block; margin: 5px 10px;">
                        ❌ Not Available
                    </a>
                </div>
                
                <div style="margin-top: 20px;">
                    <a href="${process.env.FRONTEND_URL}/projects/${data.projectId}" 
                       style="background: #6A8D8D; color: white; text-decoration: none; padding: 12px 20px; border-radius: 6px; font-weight: 500; display: inline-block;">
                        👁️ View Project Details
                    </a>
                </div>
            </div>
            
            <!-- Important Notice -->
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 6px; margin: 30px 0;">
                <h4 style="color: #856404; margin-top: 0;">⏰ Time Sensitive</h4>
                <p style="color: #856404; margin-bottom: 0; line-height: 1.5;">
                    Please respond within <strong>48 hours</strong> to maintain your priority status. 
                    Quick responses help us match you with the best opportunities.
                </p>
            </div>
            
            <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
                <p style="color: #999; font-size: 14px; line-height: 1.6;">
                    Questions about this project? Reply to this email or contact our support team.
                </p>
                
                <p style="color: #999; font-size: 12px; margin-top: 15px;">
                    Project ID: ${data.projectId} | Check ID: ${data.checkId}
                </p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="background: #333; color: white; padding: 20px; text-align: center;">
            <p style="margin: 0; font-size: 14px;">© 2025 Distinkt.co - Connecting Creative Talent Worldwide</p>
        </div>
    </div>
</body>
</html>
    `;
  }
}

// Export singleton instance
export const oneSignalUserManagement = OneSignalUserManagement.getInstance();