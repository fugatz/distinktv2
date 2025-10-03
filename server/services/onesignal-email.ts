import * as OneSignal from '@onesignal/node-onesignal';

/**
 * OneSignal Email Service
 * 
 * This service uses OneSignal's email delivery API instead of Gmail SMTP.
 * OneSignal handles email delivery reliably without requiring Gmail credentials.
 */
export class OneSignalEmailService {
  private client: OneSignal.DefaultApi;
  private appId: string;

  constructor() {
    const appId = process.env.ONESIGNAL_APP_ID;
    const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!appId || !restApiKey) {
      throw new Error('OneSignal credentials not configured');
    }

    this.appId = appId;
    
    const configuration = OneSignal.createConfiguration({
      authMethods: {
        rest_api_key: {
          tokenProvider: {
            getToken(): string {
              return restApiKey;
            }
          }
        }
      }
    });

    this.client = new OneSignal.DefaultApi(configuration);
  }

  /**
   * Send password reset email via OneSignal
   */
  async sendPasswordResetEmail(params: {
    email: string;
    resetUrl: string;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const notification = new OneSignal.Notification();
      notification.app_id = this.appId;
      notification.target_channel = 'email';
      
      notification.email_subject = 'Reset your Distinkt.co password';
      notification.email_body = this.getPasswordResetHtml(params.email, params.resetUrl);
      notification.email_from_name = 'Distinkt.co';
      notification.email_from_address = 'support@distinkt.co';
      
      // Target the specific user by email
      notification.include_email_tokens = [params.email];

      const result = await this.client.createNotification(notification);

      console.log(`✅ Password reset email sent via OneSignal to: ${params.email}`);
      
      return {
        success: true,
        id: result.id
      };
    } catch (error) {
      console.error('OneSignal password reset email error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send password change confirmation email via OneSignal
   */
  async sendPasswordChangedEmail(params: {
    email: string;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const notification = new OneSignal.Notification();
      notification.app_id = this.appId;
      notification.target_channel = 'email';
      
      notification.email_subject = 'Password changed successfully - Distinkt.co';
      notification.email_body = this.getPasswordChangedHtml(params.email);
      notification.email_from_name = 'Distinkt.co';
      notification.email_from_address = 'support@distinkt.co';
      
      // Target the specific user by email
      notification.include_email_tokens = [params.email];

      const result = await this.client.createNotification(notification);

      console.log(`✅ Password change confirmation email sent via OneSignal to: ${params.email}`);
      
      return {
        success: true,
        id: result.id
      };
    } catch (error) {
      console.error('OneSignal password changed email error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private getPasswordResetHtml(email: string, resetUrl: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a1a1a; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">DISTINKT.CO</h1>
        </div>
        
        <div style="padding: 40px 20px; background-color: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Reset Your Password</h2>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            We received a request to reset the password for your Distinkt.co account associated with <strong>${email}</strong>.
          </p>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 30px;">
            Click the button below to create a new password. This link will expire in 1 hour for security purposes.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Reset Your Password
            </a>
          </div>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            If the button doesn't work, you can copy and paste this link into your browser:
          </p>
          
          <p style="background-color: #e9ecef; padding: 10px; border-radius: 5px; word-break: break-all; font-family: monospace; font-size: 14px;">
            ${resetUrl}
          </p>
          
          <p style="color: #999; font-size: 14px; margin-top: 30px;">
            If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.
          </p>
          
          <p style="color: #999; font-size: 14px; margin-top: 20px;">
            Questions? Contact us at <a href="mailto:support@distinkt.co" style="color: #007bff;">support@distinkt.co</a>
          </p>
        </div>
        
        <div style="background-color: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">© 2025 Distinkt.co. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">Connecting Creative Talent with clients through intelligent project matching.</p>
        </div>
      </div>
    `;
  }

  private getPasswordChangedHtml(email: string): string {
    const now = new Date().toLocaleString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      timeZoneName: 'short'
    });

    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a1a1a; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">DISTINKT.CO</h1>
        </div>
        
        <div style="padding: 40px 20px; background-color: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Password Changed Successfully</h2>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            Your password for <strong>${email}</strong> was successfully changed.
          </p>
          
          <div style="background-color: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <strong>✓ Password updated</strong><br>
            Changed on: ${now}
          </div>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            If this wasn't you, please contact our support team immediately to secure your account.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="mailto:support@distinkt.co" 
               style="background-color: #dc3545; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
              Report Unauthorized Change
            </a>
          </div>
          
          <p style="color: #999; font-size: 14px; margin-top: 30px;">
            Questions? Contact us at <a href="mailto:support@distinkt.co" style="color: #007bff;">support@distinkt.co</a>
          </p>
        </div>
        
        <div style="background-color: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">© 2025 Distinkt.co. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">Connecting Creative Talent with clients through intelligent project matching.</p>
        </div>
      </div>
    `;
  }
}

// Export singleton instance
export const oneSignalEmailService = new OneSignalEmailService();
