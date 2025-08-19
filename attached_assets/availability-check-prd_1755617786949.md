# Availability Check System - Complete Implementation Guide

## Overview
This document provides a complete implementation guide for the enhanced availability check system that streamlines talent selection by collecting interest confirmations from matched talent before presenting them to clients.

## 🎯 System Goals
- **Efficiency**: Reduce availability checking from days to hours
- **Transparency**: Clear rate disclosure (net payment after 10% commission)
- **Legal Compliance**: Verify work authorization requirements
- **Analytics**: Track response rates and decline reasons
- **User Experience**: One-click email form responses

## 📋 Implementation Phases

### Phase 1: Database Schema Migration
### Phase 2: API Endpoints & Business Logic
### Phase 3: Email Template System
### Phase 4: Frontend Components
### Phase 5: Analytics Dashboard

---

# PHASE 1: DATABASE SCHEMA MIGRATION

## 1.1 Enhanced Availability Checks Table

**File: `db/migrations/001_enhance_availability_checks.sql`**

```sql
-- Migration to enhance availability_checks table
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_location TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_country TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS work_city TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS requires_work_authorization BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS legal_eligibility_confirmed BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS location_accepted BOOLEAN DEFAULT FALSE;

-- Rate Information (Commission-Adjusted)
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS gross_rate INTEGER; -- in cents
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS platform_commission INTEGER DEFAULT 1000; -- basis points (10%)
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS net_rate INTEGER; -- in cents
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS talent_day_rate INTEGER; -- in cents
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS rate_accepted BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS rate_below_preference BOOLEAN DEFAULT FALSE;

-- Response Details & Decline Reasons
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS interested_status TEXT DEFAULT 'no_response';
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS decline_reason TEXT;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS decline_reason_details TEXT;

-- Enhanced Availability Details
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS available_from DATE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS available_to DATE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS partial_availability BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS availability_notes TEXT;

-- Email Campaign Tracking
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT FALSE;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_opened_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS email_clicked_at TIMESTAMP;
ALTER TABLE availability_checks ADD COLUMN IF NOT EXISTS form_submitted_at TIMESTAMP;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_availability_project_status ON availability_checks(project_id, status);
CREATE INDEX IF NOT EXISTS idx_availability_response_timing ON availability_checks(request_sent_at, response_received_at);
CREATE INDEX IF NOT EXISTS idx_availability_location ON availability_checks(work_country, location_accepted);
CREATE INDEX IF NOT EXISTS idx_availability_rate ON availability_checks(rate_accepted, rate_below_preference);

-- Add constraints
ALTER TABLE availability_checks ADD CONSTRAINT chk_interested_status 
  CHECK (interested_status IN ('interested', 'not_interested', 'no_response'));
  
ALTER TABLE availability_checks ADD CONSTRAINT chk_decline_reason 
  CHECK (decline_reason IN ('location', 'rate', 'timing', 'legal', 'availability', 'project_fit', 'other'));
```

## 1.2 Supporting Tables

**File: `db/migrations/002_availability_check_supporting_tables.sql`**

```sql
-- Email Templates Table
CREATE TABLE IF NOT EXISTS availability_email_templates (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  subject TEXT NOT NULL,
  html_content TEXT NOT NULL,
  text_content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- Configuration Table
CREATE TABLE IF NOT EXISTS availability_check_config (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) UNIQUE,
  email_template_id INTEGER REFERENCES availability_email_templates(id),
  custom_subject TEXT,
  custom_message TEXT,
  send_reminder_after_hours INTEGER DEFAULT 48,
  max_reminders INTEGER DEFAULT 2,
  response_deadline_hours INTEGER DEFAULT 72,
  require_legal_confirmation BOOLEAN DEFAULT TRUE,
  require_location_confirmation BOOLEAN DEFAULT TRUE,
  require_rate_confirmation BOOLEAN DEFAULT TRUE,
  platform_commission_basis_points INTEGER DEFAULT 1000,
  show_gross_rate BOOLEAN DEFAULT FALSE,
  show_net_rate BOOLEAN DEFAULT TRUE,
  show_rate_comparison BOOLEAN DEFAULT TRUE,
  track_email_opens BOOLEAN DEFAULT TRUE,
  track_email_clicks BOOLEAN DEFAULT TRUE,
  generate_analytics_report BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER REFERENCES users(id)
);

-- Analytics Table
CREATE TABLE IF NOT EXISTS availability_check_analytics (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES projects(id) NOT NULL,
  total_sent INTEGER DEFAULT 0,
  total_opened INTEGER DEFAULT 0,
  total_clicked INTEGER DEFAULT 0,
  total_responded INTEGER DEFAULT 0,
  total_interested INTEGER DEFAULT 0,
  total_not_interested INTEGER DEFAULT 0,
  total_no_response INTEGER DEFAULT 0,
  declined_location INTEGER DEFAULT 0,
  declined_rate INTEGER DEFAULT 0,
  declined_timing INTEGER DEFAULT 0,
  declined_legal INTEGER DEFAULT 0,
  declined_availability INTEGER DEFAULT 0,
  declined_project_fit INTEGER DEFAULT 0,
  declined_other INTEGER DEFAULT 0,
  avg_gross_rate INTEGER,
  avg_net_rate INTEGER,
  below_preference_count INTEGER DEFAULT 0,
  avg_response_time_hours INTEGER,
  legal_issues_count INTEGER DEFAULT 0,
  location_issues_count INTEGER DEFAULT 0,
  campaign_started_at TIMESTAMP,
  campaign_completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Email Tracking Table
CREATE TABLE IF NOT EXISTS availability_check_emails (
  id SERIAL PRIMARY KEY,
  availability_check_id INTEGER REFERENCES availability_checks(id) NOT NULL,
  email_provider TEXT DEFAULT 'sendgrid',
  email_id TEXT,
  template_id INTEGER REFERENCES availability_email_templates(id),
  email_status TEXT DEFAULT 'queued',
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  opened_at TIMESTAMP,
  clicked_at TIMESTAMP,
  bounced_at TIMESTAMP,
  bounce_reason TEXT,
  response_started_at TIMESTAMP,
  response_submitted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_tracking_status ON availability_check_emails(email_status, sent_at);
CREATE INDEX IF NOT EXISTS idx_email_tracking_response ON availability_check_emails(response_started_at, response_submitted_at);
```

## 1.3 Schema Updates

**File: `lib/db/schema.ts` (additions)**

```typescript
// Add to your existing schema.ts file

// Enhanced availability checks with new fields
export const availabilityChecks = pgTable("availability_checks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  directorId: integer("director_id").references(() => directorProfiles.id).notNull(),
  role: text("role").notNull().default("director"),
  
  // Existing fields...
  status: text("status").notNull().default("pending"),
  requestSentAt: timestamp("request_sent_at"),
  responseReceivedAt: timestamp("response_received_at"),
  message: text("message"),
  directorResponse: text("director_response"),
  hasCalendarConflict: boolean("has_calendar_conflict").default(false),
  conflictDates: jsonb("conflict_dates").$type<string[]>(),
  responseDeadline: timestamp("response_deadline"),
  remindersSent: integer("reminders_sent").default(0),
  lastReminderSent: timestamp("last_reminder_sent"),
  
  // NEW FIELDS
  workLocation: text("work_location"),
  workCountry: text("work_country"),
  workCity: text("work_city"),
  requiresWorkAuthorization: boolean("requires_work_authorization").default(false),
  legalEligibilityConfirmed: boolean("legal_eligibility_confirmed").default(false),
  locationAccepted: boolean("location_accepted").default(false),
  grossRate: integer("gross_rate"),
  platformCommission: integer("platform_commission").default(1000),
  netRate: integer("net_rate"),
  talentDayRate: integer("talent_day_rate"),
  rateAccepted: boolean("rate_accepted").default(false),
  rateBelowPreference: boolean("rate_below_preference").default(false),
  interestedStatus: text("interested_status").$type<"interested" | "not_interested" | "no_response">().default("no_response"),
  declineReason: text("decline_reason").$type<"location" | "rate" | "timing" | "legal" | "availability" | "project_fit" | "other">(),
  declineReasonDetails: text("decline_reason_details"),
  availableFrom: date("available_from"),
  availableTo: date("available_to"),
  partialAvailability: boolean("partial_availability").default(false),
  availabilityNotes: text("availability_notes"),
  emailSent: boolean("email_sent").default(false),
  emailOpenedAt: timestamp("email_opened_at"),
  emailClickedAt: timestamp("email_clicked_at"),
  formSubmittedAt: timestamp("form_submitted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Supporting tables
export const availabilityEmailTemplates = pgTable("availability_email_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  version: text("version").notNull(),
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: integer("created_by").references(() => users.id),
});

export const availabilityCheckConfig = pgTable("availability_check_config", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).unique(),
  emailTemplateId: integer("email_template_id").references(() => availabilityEmailTemplates.id),
  customSubject: text("custom_subject"),
  customMessage: text("custom_message"),
  sendReminderAfterHours: integer("send_reminder_after_hours").default(48),
  maxReminders: integer("max_reminders").default(2),
  responseDeadlineHours: integer("response_deadline_hours").default(72),
  requireLegalConfirmation: boolean("require_legal_confirmation").default(true),
  requireLocationConfirmation: boolean("require_location_confirmation").default(true),
  requireRateConfirmation: boolean("require_rate_confirmation").default(true),
  platformCommissionBasisPoints: integer("platform_commission_basis_points").default(1000),
  showGrossRate: boolean("show_gross_rate").default(false),
  showNetRate: boolean("show_net_rate").default(true),
  showRateComparison: boolean("show_rate_comparison").default(true),
  trackEmailOpens: boolean("track_email_opens").default(true),
  trackEmailClicks: boolean("track_email_clicks").default(true),
  generateAnalyticsReport: boolean("generate_analytics_report").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: integer("created_by").references(() => users.id),
});

// Type exports
export type AvailabilityCheck = typeof availabilityChecks.$inferSelect;
export type InsertAvailabilityCheck = typeof availabilityChecks.$inferInsert;
export type AvailabilityEmailTemplate = typeof availabilityEmailTemplates.$inferSelect;
export type AvailabilityCheckConfig = typeof availabilityCheckConfig.$inferSelect;
```

---

# PHASE 2: API ENDPOINTS & BUSINESS LOGIC

## 2.1 Availability Check API Routes

**File: `lib/api/availability-checks.ts`**

```typescript
import { db } from "@/lib/db";
import { availabilityChecks, availabilityCheckConfig, availabilityEmailTemplates } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { sendAvailabilityCheckEmail } from "@/lib/email/availability-check-mailer";

export class AvailabilityCheckService {
  
  // Create availability checks for a project
  static async createAvailabilityChecks(projectId: number, talentList: Array<{
    id: number,
    role: string,
    email: string,
    name: string,
    dayRate?: number
  }>) {
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId),
      with: { clientProfile: { with: { user: true }}}
    });

    if (!project) throw new Error("Project not found");

    // Get or create configuration
    const config = await this.getOrCreateConfig(projectId);
    
    // Calculate rates with commission
    const grossRate = (project.budgetMin + project.budgetMax) / 2;
    const netRate = this.calculateNetRate(grossRate, config.platformCommissionBasisPoints);

    const checks = await Promise.all(
      talentList.map(async (talent) => {
        const checkData = {
          projectId,
          directorId: talent.id,
          role: talent.role,
          workLocation: `${project.shootCity}, ${project.shootCountry}`,
          workCountry: project.shootCountry,
          workCity: project.shootCity,
          requiresWorkAuthorization: this.requiresWorkAuth(project.shootCountry),
          grossRate: grossRate,
          platformCommission: config.platformCommissionBasisPoints,
          netRate: netRate,
          talentDayRate: talent.dayRate || null,
          rateBelowPreference: talent.dayRate ? netRate < talent.dayRate : false,
          responseDeadline: new Date(Date.now() + config.responseDeadlineHours * 60 * 60 * 1000),
        };

        const [check] = await db.insert(availabilityChecks)
          .values(checkData)
          .returning();

        return check;
      })
    );

    return checks;
  }

  // Send availability check emails
  static async sendAvailabilityEmails(projectId: number) {
    const checks = await db.query.availabilityChecks.findMany({
      where: and(
        eq(availabilityChecks.projectId, projectId),
        eq(availabilityChecks.emailSent, false)
      ),
      with: {
        project: true,
        directorProfile: { with: { user: true }}
      }
    });

    const config = await this.getOrCreateConfig(projectId);
    const template = await this.getEmailTemplate(config.emailTemplateId);

    const results = await Promise.all(
      checks.map(async (check) => {
        try {
          const emailData = this.prepareEmailData(check, config, template);
          await sendAvailabilityCheckEmail(emailData);
          
          // Mark as sent
          await db.update(availabilityChecks)
            .set({ 
              emailSent: true, 
              requestSentAt: new Date() 
            })
            .where(eq(availabilityChecks.id, check.id));

          return { success: true, checkId: check.id };
        } catch (error) {
          console.error(`Failed to send email for check ${check.id}:`, error);
          return { success: false, checkId: check.id, error: error.message };
        }
      })
    );

    return results;
  }

  // Process form response
  static async processFormResponse(token: string, formData: any) {
    const check = await this.findCheckByToken(token);
    if (!check) throw new Error("Invalid or expired token");

    const updateData = {
      interestedStatus: formData.interestedStatus,
      legalEligibilityConfirmed: formData.legalEligibilityConfirmed || false,
      locationAccepted: formData.locationAccepted || false,
      rateAccepted: formData.rateAccepted || false,
      declineReason: formData.declineReason || null,
      declineReasonDetails: formData.declineReasonDetails || null,
      availabilityNotes: formData.availabilityNotes || null,
      availableFrom: formData.availableFrom || null,
      availableTo: formData.availableTo || null,
      responseReceivedAt: new Date(),
      formSubmittedAt: new Date(),
      status: formData.interestedStatus === 'interested' ? 'available' : 'unavailable'
    };

    const [updatedCheck] = await db.update(availabilityChecks)
      .set(updateData)
      .where(eq(availabilityChecks.id, check.id))
      .returning();

    // Update analytics
    await this.updateAnalytics(check.projectId);

    return updatedCheck;
  }

  // Helper methods
  private static calculateNetRate(grossRate: number, commissionBasisPoints: number): number {
    const commissionRate = commissionBasisPoints / 10000; // Convert basis points to decimal
    return Math.round(grossRate * (1 - commissionRate));
  }

  private static requiresWorkAuth(country: string): boolean {
    const workAuthCountries = ['US', 'GB', 'CA', 'AU']; // Add more as needed
    return workAuthCountries.includes(country);
  }

  private static async getOrCreateConfig(projectId: number) {
    let config = await db.query.availabilityCheckConfig.findFirst({
      where: eq(availabilityCheckConfig.projectId, projectId)
    });

    if (!config) {
      const defaultTemplate = await this.getDefaultTemplate();
      const [newConfig] = await db.insert(availabilityCheckConfig)
        .values({
          projectId,
          emailTemplateId: defaultTemplate.id,
          createdBy: 1 // System user
        })
        .returning();
      config = newConfig;
    }

    return config;
  }

  private static async getDefaultTemplate() {
    return await db.query.availabilityEmailTemplates.findFirst({
      where: and(
        eq(availabilityEmailTemplates.name, 'default'),
        eq(availabilityEmailTemplates.isActive, true)
      )
    });
  }

  private static prepareEmailData(check: any, config: any, template: any) {
    const token = this.generateSecureToken(check.id);
    
    return {
      to: check.directorProfile.user.email,
      subject: config.customSubject || template.subject,
      htmlContent: this.populateTemplate(template.htmlContent, check, config, token),
      textContent: this.populateTemplate(template.textContent, check, config, token),
      checkId: check.id
    };
  }

  private static generateSecureToken(checkId: number): string {
    // Implementation: Generate secure, time-limited token
    const payload = { checkId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }; // 7 days
    return Buffer.from(JSON.stringify(payload)).toString('base64url');
  }

  private static async findCheckByToken(token: string) {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64url').toString());
      if (payload.exp < Date.now()) throw new Error("Token expired");
      
      return await db.query.availabilityChecks.findFirst({
        where: eq(availabilityChecks.id, payload.checkId)
      });
    } catch {
      return null;
    }
  }

  private static populateTemplate(template: string, check: any, config: any, token: string): string {
    const replacements = {
      '{{projectTitle}}': check.project.title,
      '{{workLocation}}': check.workLocation,
      '{{workCountry}}': check.workCountry,
      '{{netRate}}': `$${(check.netRate / 100).toLocaleString()}`,
      '{{grossRate}}': `$${(check.grossRate / 100).toLocaleString()}`,
      '{{platformCommission}}': `${check.platformCommission / 100}%`,
      '{{talentName}}': check.directorProfile.user.name,
      '{{responseFormUrl}}': `${process.env.BASE_URL}/availability-response/${token}`,
      '{{deadlineDate}}': check.responseDeadline.toLocaleDateString(),
      '{{projectBrief}}': check.project.brief || check.project.description,
      '{{shootDates}}': check.project.timing || 'TBD'
    };

    let populatedTemplate = template;
    Object.entries(replacements).forEach(([placeholder, value]) => {
      populatedTemplate = populatedTemplate.replace(new RegExp(placeholder, 'g'), value);
    });

    return populatedTemplate;
  }
}
```

## 2.2 API Routes

**File: `pages/api/availability-checks/[projectId]/send.ts`**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { AvailabilityCheckService } from '@/lib/api/availability-checks';
import { getServerAuthSession } from '@/lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const session = await getServerAuthSession(req, res);
    if (!session?.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const projectId = parseInt(req.query.projectId as string);
    const { talentList } = req.body;

    // Create availability checks
    const checks = await AvailabilityCheckService.createAvailabilityChecks(projectId, talentList);
    
    // Send emails
    const emailResults = await AvailabilityCheckService.sendAvailabilityEmails(projectId);

    res.status(200).json({
      success: true,
      checksCreated: checks.length,
      emailResults
    });

  } catch (error) {
    console.error('Error sending availability checks:', error);
    res.status(500).json({ error: error.message });
  }
}
```

**File: `pages/api/availability-response/[token].ts`**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { AvailabilityCheckService } from '@/lib/api/availability-checks';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    // Serve the response form
    const token = req.query.token as string;
    // Return HTML form or redirect to React component
    return res.redirect(`/availability-response/${token}`);
  }

  if (req.method === 'POST') {
    try {
      const token = req.query.token as string;
      const formData = req.body;

      const updatedCheck = await AvailabilityCheckService.processFormResponse(token, formData);

      res.status(200).json({
        success: true,
        message: 'Response recorded successfully',
        status: updatedCheck.interestedStatus
      });

    } catch (error) {
      console.error('Error processing availability response:', error);
      res.status(400).json({ error: error.message });
    }
  }
}
```

---

# PHASE 3: EMAIL TEMPLATE SYSTEM

## 3.1 Default Email Template

**File: `lib/email/templates/availability-check-default.html`**

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Project Opportunity - {{projectTitle}}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #6a8d8d; color: white; padding: 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .project-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .rate-info { background: #e3f2fd; padding: 15px; border-radius: 6px; margin: 15px 0; }
        .form-container { background: white; border: 2px solid #6a8d8d; border-radius: 10px; padding: 25px; margin: 25px 0; }
        .checkbox-group { margin: 15px 0; }
        .checkbox-group label { display: flex; align-items: center; margin: 10px 0; }
        .checkbox-group input[type="checkbox"] { margin-right: 10px; transform: scale(1.2); }
        .action-buttons { text-align: center; margin: 25px 0; }
        .btn { display: inline-block; padding: 15px 30px; margin: 10px; text-decoration: none; border-radius: 8px; font-weight: bold; border: none; cursor: pointer; font-size: 16px; }
        .btn-primary { background: #6a8d8d; color: white; }
        .btn-secondary { background: #6c757d; color: white; }
        .decline-section { display: none; margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 8px; }
        .form-group { margin: 15px 0; }
        .form-group label { display: block; margin-bottom: 5px; font-weight: bold; }
        .form-group select, .form-group textarea { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; }
        .disclaimer { font-size: 12px; color: #666; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Project Opportunity</h1>
            <p>{{projectTitle}}</p>
        </div>

        <div class="content">
            <p>Hi {{talentName}},</p>
            
            <p>We have a new project opportunity that matches your profile and would like to gauge your interest and availability.</p>

            <div class="project-details">
                <h3>Project Details</h3>
                <p><strong>Project:</strong> {{projectTitle}}</p>
                <p><strong>Location:</strong> {{workLocation}}</p>
                <p><strong>Timeline:</strong> {{shootDates}}</p>
                <p><strong>Brief:</strong> {{projectBrief}}</p>
            </div>

            <div class="rate-info">
                <h3>💰 Compensation</h3>
                <p><strong>Your Net Rate:</strong> {{netRate}} <em>(after {{platformCommission}} platform commission)</em></p>
                {{#if showRateComparison}}
                <p><em>For reference: This compares to your stated day rate preferences</em></p>
                {{/if}}
            </div>

            <form id="availabilityForm" action="{{responseFormUrl}}" method="POST">
                <div class="form-container">
                    <h3>📋 Availability & Eligibility Check</h3>
                    <p>Please confirm the following to be considered for this project:</p>

                    <div class="checkbox-group">
                        <label>
                            <input type="checkbox" name="legalEligibilityConfirmed" required>
                            ✅ I am legally authorized to work in {{workCountry}}
                        </label>
                        
                        <label>
                            <input type="checkbox" name="locationAccepted" required>
                            📍 I can work in {{workLocation}}
                        </label>
                        
                        <label>
                            <input type="checkbox" name="rateAccepted" required>
                            💵 I accept the net rate of {{netRate}}
                        </label>
                    </div>

                    <div class="action-buttons">
                        <button type="submit" name="interestedStatus" value="interested" class="btn btn-primary" onclick="return validateForm()">
                            ✅ I'm Interested & Available
                        </button>
                        
                        <button type="button" class="btn btn-secondary" onclick="showDeclineSection()">
                            ❌ Not Available
                        </button>
                    </div>

                    <div id="declineSection" class="decline-section">
                        <h4>Why aren't you available? (This helps us improve future matches)</h4>
                        
                        <div class="form-group">
                            <label for="declineReason">Primary Reason:</label>
                            <select name="declineReason" id="declineReason">
                                <option value="">Select reason...</option>
                                <option value="location">Location/Travel constraints</option>
                                <option value="rate">Rate/Budget concerns</option>
                                <option value="timing">Timing/Schedule conflict</option>
                                <option value="legal">Work authorization issues</option>
                                <option value="availability">Already booked</option>
                                <option value="project_fit">Project not a good fit</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div class="form-group">
                            <label for="availabilityNotes">Additional Notes (Optional):</label>
                            <textarea name="availabilityNotes" id="availabilityNotes" rows="3" placeholder="Any additional context you'd like to share..."></textarea>
                        </div>

                        <div class="action-buttons">
                            <button type="submit" name="interestedStatus" value="not_interested" class="btn btn-secondary">
                                Submit Decline
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            <div class="disclaimer">
                <p><strong>What happens next?</strong></p>
                <ul>
                    <li>If you're interested, we'll include you in the client's shortlist</li>
                    <li>Being included doesn't guarantee selection - it means you'll be presented to the client</li>
                    <li>The client will make final selections based on creative fit and proposals</li>
                    <li>Please respond by {{deadlineDate}} to be considered</li>
                </ul>
            </div>
        </div>
    </div>

    <script>
        function validateForm() {
            const checkboxes = document.querySelectorAll('input[type="checkbox"][required]');
            for (let checkbox of checkboxes) {
                if (!checkbox.checked) {
                    alert('Please check all required items before proceeding.');
                    return false;
                }
            }
            return true;
        }

        function showDeclineSection() {
            document.getElementById('declineSection').style.display = 'block';
            document.querySelector('.action-buttons').style.display = 'none';
        }

        // Track email engagement
        if (typeof fetch !== 'undefined') {
            // Track email open
            fetch('{{responseFormUrl}}/track', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'email_opened' })
            }).catch(() => {}); // Silent fail

            // Track click events
            document.addEventListener('click', (e) => {
                if (e.target.closest('button') || e.target.closest('a')) {
                    fetch('{{responseFormUrl}}/track', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'email_clicked' })
                    }).catch(() => {});
                }
            });
        }
    </script>
</body>
</html>
```

## 3.2 Email Service Integration

**File: `lib/email/availability-check-mailer.ts`**

```typescript
import sgMail from '@sendgrid/mail';
import { db } from '@/lib/db';
import { availabilityCheckEmails } from '@/lib/db/schema';

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

interface EmailData {
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  checkId: number;
}

export async function sendAvailabilityCheckEmail(emailData: EmailData) {
  try {
    const msg = {
      to: emailData.to,
      from: {
        email: process.env.FROM_EMAIL || 'noreply@yourplatform.com',
        name: 'Your Platform Team'
      },
      subject: emailData.subject,
      html: emailData.htmlContent,
      text: emailData.textContent,
      trackingSettings: {
        clickTracking: { enable: true },
        openTracking: { enable: true }
      },
      customArgs: {
        availability_check_id: emailData.checkId.toString()
      }
    };

    const [response] = await sgMail.send(msg);
    
    // Log email tracking
    await db.insert(availabilityCheckEmails).values({
      availabilityCheckId: emailData.checkId,
      emailProvider: 'sendgrid',
      emailId: response.headers['x-message-id'],
      emailStatus: 'sent',
      sentAt: new Date()
    });

    return {
      success: true,
      messageId: response.headers['x-message-id']
    };

  } catch (error) {
    console.error('Error sending availability check email:', error);
    
    // Log failed email
    await db.insert(availabilityCheckEmails).values({
      availabilityCheckId: emailData.checkId,
      emailProvider: 'sendgrid',
      emailStatus: 'failed',
      bounceReason: error.message
    });

    throw error;
  }
}

// Webhook handler for email events
export async function handleEmailWebhook(events: any[]) {
  for (const event of events) {
    const checkId = event.availability_check_id;
    if (!checkId) continue;

    const updateData: any = {};
    
    switch (event.event) {
      case 'delivered':
        updateData.emailStatus = 'delivered';
        updateData.deliveredAt = new Date(event.timestamp * 1000);
        break;
      case 'open':
        updateData.emailStatus = 'opened';
        updateData.openedAt = new Date(event.timestamp * 1000);
        break;
      case 'click':
        updateData.emailStatus = 'clicked';
        updateData.clickedAt = new Date(event.timestamp * 1000);
        break;
      case 'bounce':
        updateData.emailStatus = 'bounced';
        updateData.bouncedAt = new Date(event.timestamp * 1000);
        updateData.bounceReason = event.reason;
        break;
    }

    if (Object.keys(updateData).length > 0) {
      await db.update(availabilityCheckEmails)
        .set(updateData)
        .where(eq(availabilityCheckEmails.availabilityCheckId, parseInt(checkId)));
    }
  }
}
```

---

# PHASE 4: FRONTEND COMPONENTS

## 4.1 Availability Check Dashboard

**File: `components/availability/AvailabilityCheckDashboard.tsx`**

```tsx
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Mail, 
  Eye, 
  MousePointer,
  TrendingUp,
  AlertTriangle 
} from 'lucide-react';

interface AvailabilityCheckDashboardProps {
  projectId: number;
}

export default function AvailabilityCheckDashboard({ projectId }: AvailabilityCheckDashboardProps) {
  const [checks, setChecks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAvailabilityData();
  }, [projectId]);

  const fetchAvailabilityData = async () => {
    try {
      const [checksResponse, analyticsResponse] = await Promise.all([
        fetch(`/api/availability-checks/${projectId}`),
        fetch(`/api/availability-checks/${projectId}/analytics`)
      ]);

      const checksData = await checksResponse.json();
      const analyticsData = await analyticsResponse.json();

      setChecks(checksData.checks);
      setAnalytics(analyticsData.analytics);
    } catch (error) {
      console.error('Error fetching availability data:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendAvailabilityChecks = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/availability-checks/${projectId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          talentList: checks.map(check => ({
            id: check.directorId,
            role: check.role,
            email: check.directorProfile.user.email,
            name: check.directorProfile.user.name,
            dayRate: check.talentDayRate
          }))
        })
      });

      if (response.ok) {
        await fetchAvailabilityData();
        alert('Availability checks sent successfully!');
      }
    } catch (error) {
      console.error('Error sending availability checks:', error);
      alert('Failed to send availability checks');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string, interestedStatus: string) => {
    if (interestedStatus === 'interested') {
      return <Badge className="bg-green-100 text-green-800">✅ Interested</Badge>;
    }
    if (interestedStatus === 'not_interested') {
      return <Badge className="bg-red-100 text-red-800">❌ Not Available</Badge>;
    }
    if (status === 'pending') {
      return <Badge className="bg-yellow-100 text-yellow-800">⏳ Pending</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-800">No Response</Badge>;
  };

  const calculateResponseRate = () => {
    if (!analytics) return 0;
    return analytics.totalSent > 0 ? (analytics.totalResponded / analytics.totalSent) * 100 : 0;
  };

  if (loading) {
    return <div className="flex items-center justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Analytics Overview */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Mail className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-sm text-gray-600">Emails Sent</p>
                  <p className="text-2xl font-bold">{analytics.totalSent}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Eye className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">Opened</p>
                  <p className="text-2xl font-bold">{analytics.totalOpened}</p>
                  <p className="text-xs text-gray-500">
                    {analytics.totalSent > 0 ? Math.round((analytics.totalOpened / analytics.totalSent) * 100) : 0}% open rate
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <MousePointer className="h-5 w-5 text-purple-500" />
                <div>
                  <p className="text-sm text-gray-600">Clicked</p>
                  <p className="text-2xl font-bold">{analytics.totalClicked}</p>
                  <p className="text-xs text-gray-500">
                    {analytics.totalOpened > 0 ? Math.round((analytics.totalClicked / analytics.totalOpened) * 100) : 0}% click rate
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-sm text-gray-600">Responded</p>
                  <p className="text-2xl font-bold">{analytics.totalResponded}</p>
                  <p className="text-xs text-gray-500">
                    {Math.round(calculateResponseRate())}% response rate
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Response Progress */}
      {analytics && (
        <Card>
          <CardHeader>
            <CardTitle>Response Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Overall Response Rate</span>
                  <span>{Math.round(calculateResponseRate())}%</span>
                </div>
                <Progress value={calculateResponseRate()} className="h-2" />
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{analytics.totalInterested}</div>
                  <div className="text-sm text-green-600">Interested</div>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{analytics.totalNotInterested}</div>
                  <div className="text-sm text-red-600">Not Available</div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-600">{analytics.totalNoResponse}</div>
                  <div className="text-sm text-gray-600">No Response</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-4">
        {checks.some(check => !check.emailSent) && (
          <Button onClick={sendAvailabilityChecks} disabled={loading}>
            Send Availability Checks ({checks.filter(c => !c.emailSent).length})
          </Button>
        )}
        
        <Button variant="outline" onClick={fetchAvailabilityData}>
          Refresh Data
        </Button>
      </div>

      {/* Individual Check Results */}
      <Card>
        <CardHeader>
          <CardTitle>Individual Responses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {checks.map((check) => (
              <div key={check.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    {check.directorProfile.user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{check.directorProfile.user.name}</p>
                    <p className="text-sm text-gray-600">{check.role}</p>
                    <p className="text-xs text-gray-500">
                      Net Rate: ${(check.netRate / 100).toLocaleString()}
                      {check.rateBelowPreference && (
                        <span className="text-amber-600 ml-2">
                          <AlertTriangle className="inline h-3 w-3" /> Below preference
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right text-sm">
                    {check.emailSent && (
                      <div className="flex items-center space-x-1 text-gray-500">
                        <Mail className="h-4 w-4" />
                        <span>Sent</span>
                        {check.emailOpenedAt && <Eye className="h-4 w-4 text-green-500" />}
                        {check.emailClickedAt && <MousePointer className="h-4 w-4 text-blue-500" />}
                      </div>
                    )}
                    {check.responseReceivedAt && (
                      <p className="text-xs text-gray-500">
                        Responded {new Date(check.responseReceivedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  {getStatusBadge(check.status, check.interestedStatus)}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Decline Reasons Analysis */}
      {analytics && analytics.totalNotInterested > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Decline Reasons Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold">{analytics.declinedRate}</div>
                <div className="text-sm text-gray-600">Rate/Budget</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold">{analytics.declinedTiming}</div>
                <div className="text-sm text-gray-600">Timing</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold">{analytics.declinedLocation}</div>
                <div className="text-sm text-gray-600">Location</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-semibold">{analytics.declinedAvailability}</div>
                <div className="text-sm text-gray-600">Already Booked</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
```

## 4.2 Availability Response Form

**File: `pages/availability-response/[token].tsx`**

```tsx
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, MapPin, DollarSign, Calendar } from 'lucide-react';

export default function AvailabilityResponsePage() {
  const router = useRouter();
  const { token } = router.query;
  
  const [check, setCheck] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDecline, setShowDecline] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    legalEligibilityConfirmed: false,
    locationAccepted: false,
    rateAccepted: false,
    interestedStatus: '',
    declineReason: '',
    availabilityNotes: ''
  });

  useEffect(() => {
    if (token) {
      fetchCheckDetails();
    }
  }, [token]);

  const fetchCheckDetails = async () => {
    try {
      const response = await fetch(`/api/availability-response/${token}`);
      if (response.ok) {
        const data = await response.json();
        setCheck(data.check);
      } else {
        router.push('/404');
      }
    } catch (error) {
      console.error('Error fetching check details:', error);
      router.push('/404');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (interestedStatus: string) => {
    if (interestedStatus === 'interested') {
      // Validate required checkboxes
      if (!formData.legalEligibilityConfirmed || !formData.locationAccepted || !formData.rateAccepted) {
        alert('Please confirm all requirements before proceeding.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/availability-response/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          interestedStatus
        })
      });

      if (response.ok) {
        setSubmitted(true);
      } else {
        const error = await response.json();
        alert(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error('Error submitting response:', error);
      alert('Failed to submit response. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading project details...</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="max-w-md w-full">
          <CardContent className="text-center p-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Response Submitted!</h2>
            <p className="text-gray-600 mb-4">
              Thank you for your response. We'll be in touch with next steps.
            </p>
            {formData.interestedStatus === 'interested' && (
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-green-800 font-medium">
                  ✅ You're now included in the project shortlist
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!check) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Project not found or link has expired.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <Card>
          <CardHeader className="bg-blue-600 text-white">
            <CardTitle className="text-center">
              Project Opportunity
            </CardTitle>
            <p className="text-center text-blue-100">{check.project.title}</p>
          </CardHeader>

          <CardContent className="p-6">
            {/* Project Details */}
            <div className="bg-gray-50 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-3">Project Details</h3>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <span><strong>Location:</strong> {check.workLocation}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-4 w-4 text-gray-500" />
                  <span><strong>Net Rate:</strong> ${(check.netRate / 100).toLocaleString()}</span>
                  <span className="text-sm text-gray-500">
                    (after {check.platformCommission / 100}% platform commission)
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span><strong>Timeline:</strong> {check.project.timing || 'TBD'}</span>
                </div>
              </div>
              
              {check.project.brief && (
                <div className="mt-4">
                  <p className="font-medium">Project Brief:</p>
                  <p className="text-gray-700">{check.project.brief}</p>
                </div>
              )}
            </div>

            {/* Rate Comparison */}
            {check.rateBelowPreference && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg mb-6">
                <p className="text-amber-800">
                  ⚠️ <strong>Note:</strong> This rate is below your stated day rate preferences.
                </p>
              </div>
            )}

            {!showDecline ? (
              // Interest Confirmation Section
              <div className="border-2 border-blue-200 rounded-lg p-6">
                <h3 className="font-semibold mb-4">📋 Availability & Eligibility Check</h3>
                <p className="text-gray-600 mb-4">
                  Please confirm the following to be considered for this project:
                </p>

                <div className="space-y-4 mb-6">
                  <label className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.legalEligibilityConfirmed}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, legalEligibilityConfirmed: checked as boolean }))
                      }
                    />
                    <span>✅ I am legally authorized to work in {check.workCountry}</span>
                  </label>

                  <label className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.locationAccepted}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, locationAccepted: checked as boolean }))
                      }
                    />
                    <span>📍 I can work in {check.workLocation}</span>
                  </label>

                  <label className="flex items-center space-x-3">
                    <Checkbox
                      checked={formData.rateAccepted}
                      onCheckedChange={(checked) => 
                        setFormData(prev => ({ ...prev, rateAccepted: checked as boolean }))
                      }
                    />
                    <span>💵 I accept the net rate of ${(check.netRate / 100).toLocaleString()}</span>
                  </label>
                </div>

                <div className="flex space-x-4 justify-center">
                  <Button
                    onClick={() => handleSubmit('interested')}
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    ✅ I'm Interested & Available
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => setShowDecline(true)}
                    disabled={submitting}
                  >
                    ❌ Not Available
                  </Button>
                </div>
              </div>
            ) : (
              // Decline Section
              <div className="border-2 border-gray-200 rounded-lg p-6">
                <h3 className="font-semibold mb-4">Why aren't you available?</h3>
                <p className="text-gray-600 mb-4">
                  This helps us improve future matches for you.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Primary Reason:
                    </label>
                    <Select 
                      value={formData.declineReason} 
                      onValueChange={(value) => 
                        setFormData(prev => ({ ...prev, declineReason: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="location">Location/Travel constraints</SelectItem>
                        <SelectItem value="rate">Rate/Budget concerns</SelectItem>
                        <SelectItem value="timing">Timing/Schedule conflict</SelectItem>
                        <SelectItem value="legal">Work authorization issues</SelectItem>
                        <SelectItem value="availability">Already booked</SelectItem>
                        <SelectItem value="project_fit">Project not a good fit</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Additional Notes (Optional):
                    </label>
                    <Textarea
                      value={formData.availabilityNotes}
                      onChange={(e) => 
                        setFormData(prev => ({ ...prev, availabilityNotes: e.target.value }))
                      }
                      placeholder="Any additional context you'd like to share..."
                      rows={3}
                    />
                  </div>

                  <div className="flex space-x-4 justify-center">
                    <Button
                      onClick={() => handleSubmit('not_interested')}
                      disabled={submitting || !formData.declineReason}
                      variant="outline"
                    >
                      Submit Decline
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => setShowDecline(false)}
                      disabled={submitting}
                    >
                      Back
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* What Happens Next */}
            <div className="mt-6 bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">What happens next?</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• If you're interested, we'll include you in the client's shortlist</li>
                <li>• Being included doesn't guarantee selection - you'll be presented to the client</li>
                <li>• The client will make final selections based on creative fit</li>
                <li>• Please respond by {new Date(check.responseDeadline).toLocaleDateString()}</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

---

# PHASE 5: ANALYTICS DASHBOARD

## 5.1 Analytics API

**File: `pages/api/availability-checks/[projectId]/analytics.ts`**

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { db } from '@/lib/db';
import { 
  availabilityChecks, 
  availabilityCheckAnalytics, 
  availabilityCheckEmails 
} from '@/lib/db/schema';
import { eq, and, count, avg, sql } from 'drizzle-orm';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const projectId = parseInt(req.query.projectId as string);

    // Get existing analytics or create new
    let analytics = await db.query.availabilityCheckAnalytics.findFirst({
      where: eq(availabilityCheckAnalytics.projectId, projectId)
    });

    if (!analytics) {
      // Calculate analytics from availability checks
      const checks = await db.query.availabilityChecks.findMany({
        where: eq(availabilityChecks.projectId, projectId)
      });

      const analyticsData = {
        projectId,
        totalSent: checks.filter(c => c.emailSent).length,
        totalOpened: checks.filter(c => c.emailOpenedAt).length,
        totalClicked: checks.filter(c => c.emailClickedAt).length,
        totalResponded: checks.filter(c => c.responseReceivedAt).length,
        totalInterested: checks.filter(c => c.interestedStatus === 'interested').length,
        totalNotInterested: checks.filter(c => c.interestedStatus === 'not_interested').length,
        totalNoResponse: checks.filter(c => c.interestedStatus === 'no_response').length,
        
        // Decline reasons
        declinedLocation: checks.filter(c => c.declineReason === 'location').length,
        declinedRate: checks.filter(c => c.declineReason === 'rate').length,
        declinedTiming: checks.filter(c => c.declineReason === 'timing').length,
        declinedLegal: checks.filter(c => c.declineReason === 'legal').length,
        declinedAvailability: checks.filter(c => c.declineReason === 'availability').length,
        declinedProjectFit: checks.filter(c => c.declineReason === 'project_fit').length,
        declinedOther: checks.filter(c => c.declineReason === 'other').length,
        
        // Rate analytics
        avgGrossRate: checks.reduce((sum, c) => sum + (c.grossRate || 0), 0) / checks.length,
        avgNetRate: checks.reduce((sum, c) => sum + (c.netRate || 0), 0) / checks.length,
        belowPreferenceCount: checks.filter(c => c.rateBelowPreference).length,
        
        // Legal/Location issues
        legalIssuesCount: checks.filter(c => !c.legalEligibilityConfirmed && c.responseReceivedAt).length,
        locationIssuesCount: checks.filter(c => !c.locationAccepted && c.responseReceivedAt).length,
        
        campaignStartedAt: checks.find(c => c.requestSentAt)?.requestSentAt || null,
        campaignCompletedAt: new Date()
      };

      [analytics] = await db.insert(availabilityCheckAnalytics)
        .values(analyticsData)
        .returning();
    }

    // Get detailed breakdown
    const responseTimeAnalysis = await db
      .select({
        avgHours: sql`AVG(EXTRACT(EPOCH FROM (response_received_at - request_sent_at)) / 3600)`.as('avgHours')
      })
      .from(availabilityChecks)
      .where(
        and(
          eq(availabilityChecks.projectId, projectId),
          sql`response_received_at IS NOT NULL`,
          sql`request_sent_at IS NOT NULL`
        )
      );

    const responseRateByRole = await db
      .select({
        role: availabilityChecks.role,
        total: count(),
        responded: sql`COUNT(CASE WHEN response_received_at IS NOT NULL THEN 1 END)`.as('responded'),
        interested: sql`COUNT(CASE WHEN interested_status = 'interested' THEN 1 END)`.as('interested')
      })
      .from(availabilityChecks)
      .where(eq(availabilityChecks.projectId, projectId))
      .groupBy(availabilityChecks.role);

    res.status(200).json({
      success: true,
      analytics: {
        ...analytics,
        avgResponseTimeHours: responseTimeAnalysis[0]?.avgHours || 0,
        responseRateByRole
      }
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: error.message });
  }
}
```

## 5.2 Configuration Management

**File: `components/availability/AvailabilityCheckConfig.tsx`**

```tsx
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ConfigProps {
  projectId: number;
  onSave: (config: any) => void;
}

export default function AvailabilityCheckConfig({ projectId, onSave }: ConfigProps) {
  const [config, setConfig] = useState({
    customSubject: '',
    customMessage: '',
    sendReminderAfterHours: 48,
    maxReminders: 2,
    responseDeadlineHours: 72,
    requireLegalConfirmation: true,
    requireLocationConfirmation: true,
    requireRateConfirmation: true,
    platformCommissionBasisPoints: 1000,
    showGrossRate: false,
    showNetRate: true,
    showRateComparison: true,
    trackEmailOpens: true,
    trackEmailClicks: true,
    generateAnalyticsReport: true
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, [projectId]);

  const fetchConfig = async () => {
    try {
      const response = await fetch(`/api/availability-checks/${projectId}/config`);
      if (response.ok) {
        const data = await response.json();
        if (data.config) {
          setConfig(data.config);
        }
      }
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/availability-checks/${projectId}/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        const data = await response.json();
        onSave(data.config);
        alert('Configuration saved successfully!');
      }
    } catch (error) {
      console.error('Error saving config:', error);
      alert('Failed to save configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Availability Check Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Email Customization */}
        <div className="space-y-4">
          <h4 className="font-medium">Email Customization</h4>
          
          <div>
            <Label htmlFor="customSubject">Custom Subject Line</Label>
            <Input
              id="customSubject"
              value={config.customSubject}
              onChange={(e) => setConfig(prev => ({ ...prev, customSubject: e.target.value }))}
              placeholder="Leave blank to use default template subject"
            />
          </div>

          <div>
            <Label htmlFor="customMessage">Custom Message</Label>
            <Textarea
              id="customMessage"
              value={config.customMessage}
              onChange={(e) => setConfig(prev => ({ ...prev, customMessage: e.target.value }))}
              placeholder="Additional message to include in the email"
              rows={3}
            />
          </div>
        </div>

        {/* Timing Configuration */}
        <div className="space-y-4">
          <h4 className="font-medium">Timing & Reminders</h4>
          
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="responseDeadline">Response Deadline (hours)</Label>
              <Input
                id="responseDeadline"
                type="number"
                value={config.responseDeadlineHours}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  responseDeadlineHours: parseInt(e.target.value) 
                }))}
              />
            </div>

            <div>
              <Label htmlFor="reminderAfter">Send Reminder After (hours)</Label>
              <Input
                id="reminderAfter"
                type="number"
                value={config.sendReminderAfterHours}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  sendReminderAfterHours: parseInt(e.target.value) 
                }))}
              />
            </div>

            <div>
              <Label htmlFor="maxReminders">Max Reminders</Label>
              <Input
                id="maxReminders"
                type="number"
                value={config.maxReminders}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  maxReminders: parseInt(e.target.value) 
                }))}
              />
            </div>
          </div>
        </div>

        {/* Form Requirements */}
        <div className="space-y-4">
          <h4 className="font-medium">Form Requirements</h4>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Require Legal Confirmation</Label>
              <Switch
                checked={config.requireLegalConfirmation}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, requireLegalConfirmation: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Require Location Confirmation</Label>
              <Switch
                checked={config.requireLocationConfirmation}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, requireLocationConfirmation: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Require Rate Confirmation</Label>
              <Switch
                checked={config.requireRateConfirmation}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, requireRateConfirmation: checked }))
                }
              />
            </div>
          </div>
        </div>

        {/* Rate Display Options */}
        <div className="space-y-4">
          <h4 className="font-medium">Rate Display</h4>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Show Gross Rate (before commission)</Label>
              <Switch
                checked={config.showGrossRate}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, showGrossRate: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Show Net Rate (after commission)</Label>
              <Switch
                checked={config.showNetRate}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, showNetRate: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Show Rate Comparison</Label>
              <Switch
                checked={config.showRateComparison}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, showRateComparison: checked }))
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="commission">Platform Commission (basis points)</Label>
            <Input
              id="commission"
              type="number"
              value={config.platformCommissionBasisPoints}
              onChange={(e) => setConfig(prev => ({ 
                ...prev, 
                platformCommissionBasisPoints: parseInt(e.target.value) 
              }))}
              placeholder="1000 = 10%"
            />
            <p className="text-sm text-gray-500 mt-1">
              Current: {config.platformCommissionBasisPoints / 100}%
            </p>
          </div>
        </div>

        {/* Analytics Options */}
        <div className="space-y-4">
          <h4 className="font-medium">Analytics & Tracking</h4>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Track Email Opens</Label>
              <Switch
                checked={config.trackEmailOpens}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, trackEmailOpens: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Track Email Clicks</Label>
              <Switch
                checked={config.trackEmailClicks}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, trackEmailClicks: checked }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Generate Analytics Report</Label>
              <Switch
                checked={config.generateAnalyticsReport}
                onCheckedChange={(checked) => 
                  setConfig(prev => ({ ...prev, generateAnalyticsReport: checked }))
                }
              />
            </div>
          </div>
        </div>

        <Button onClick={handleSave} disabled={loading} className="w-full">
          {loading ? 'Saving...' : 'Save Configuration'}
        </Button>
      </CardContent>
    </Card>
  );
}
```

---

# DEPLOYMENT CHECKLIST

## Environment Variables Required

```bash
# Add to .env file
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=noreply@yourplatform.com
BASE_URL=https://yourplatform.com

# Database (if not already configured)
DATABASE_URL=your_postgres_connection_string
```

## Required Database Migrations

1. Run `001_enhance_availability_checks.sql`
2. Run `002_availability_check_supporting_tables.sql`
3. Insert default email template
4. Update your schema.ts file
5. Generate types: `npm run db:generate`

## Default Email Template Installation

```sql
INSERT INTO availability_email_templates (name, version, subject, html_content, text_content, is_active, created_by)
VALUES (
  'default',
  '1.0',
  'Project Opportunity - {{projectTitle}}',
  '<!-- Insert the HTML template from Phase 3 -->',
  'Project Opportunity: {{projectTitle}}...', -- Text version
  TRUE,
  1
);
```

## Testing Checklist

- [ ] Database migrations applied successfully
- [ ] Email template renders correctly
- [ ] API endpoints respond properly
- [ ] Form submission works
- [ ] Email tracking functions
- [ ] Analytics dashboard displays data
- [ ] Configuration saves properly
- [ ] Commission calculations are accurate
- [ ] Legal/location validations work
- [ ] Decline reason tracking functions

## Integration Points

1. **Project Workflow**: Integrate availability checks after AI matching
2. **Client Dashboard**: Add availability results to project overview
3. **Talent Notifications**: Add email preferences for availability checks
4. **Analytics**: Include availability metrics in overall project analytics

---

This complete implementation guide provides everything needed to build the enhanced availability check system. Each phase can be implemented incrementally, and the modular design allows for easy customization and future enhancements.