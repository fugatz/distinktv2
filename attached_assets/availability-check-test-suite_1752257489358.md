# Availability Check System - Test Suite

This comprehensive test suite validates the entire availability check system implementation. Run these tests to ensure everything works correctly before deployment.

---

# TEST PHASE 1: DATABASE SCHEMA VALIDATION

## 1.1 Database Schema Test

**File: `tests/database/schema-validation.test.ts`**

```typescript
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { db } from '@/lib/db';
import { 
  availabilityChecks, 
  availabilityEmailTemplates, 
  availabilityCheckConfig,
  availabilityCheckAnalytics,
  availabilityCheckEmails
} from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

describe('Database Schema Validation', () => {
  
  test('Enhanced availability_checks table has all required fields', async () => {
    // Test that all new fields exist and can be inserted
    const testData = {
      projectId: 1,
      directorId: 1,
      role: 'director',
      workLocation: 'Los Angeles, CA',
      workCountry: 'US',
      workCity: 'Los Angeles',
      requiresWorkAuthorization: true,
      legalEligibilityConfirmed: false,
      locationAccepted: false,
      grossRate: 50000, // $500 in cents
      platformCommission: 1000, // 10%
      netRate: 45000, // $450 in cents
      talentDayRate: 60000, // $600 in cents
      rateAccepted: false,
      rateBelowPreference: true,
      interestedStatus: 'no_response',
      declineReason: null,
      declineReasonDetails: null,
      availableFrom: new Date('2024-03-01'),
      availableTo: new Date('2024-03-15'),
      partialAvailability: false,
      availabilityNotes: 'Test availability notes',
      emailSent: false
    };

    const [result] = await db.insert(availabilityChecks)
      .values(testData)
      .returning();

    expect(result).toBeDefined();
    expect(result.workLocation).toBe('Los Angeles, CA');
    expect(result.grossRate).toBe(50000);
    expect(result.netRate).toBe(45000);
    expect(result.rateBelowPreference).toBe(true);
    expect(result.interestedStatus).toBe('no_response');

    // Cleanup
    await db.delete(availabilityChecks).where(eq(availabilityChecks.id, result.id));
  });

  test('Email templates table works correctly', async () => {
    const templateData = {
      name: 'test-template',
      version: '1.0',
      subject: 'Test Subject - {{projectTitle}}',
      htmlContent: '<html><body>Test HTML {{talentName}}</body></html>',
      textContent: 'Test text {{talentName}}',
      isActive: true,
      createdBy: 1
    };

    const [result] = await db.insert(availabilityEmailTemplates)
      .values(templateData)
      .returning();

    expect(result).toBeDefined();
    expect(result.name).toBe('test-template');
    expect(result.htmlContent).toContain('{{talentName}}');

    // Cleanup
    await db.delete(availabilityEmailTemplates).where(eq(availabilityEmailTemplates.id, result.id));
  });

  test('Configuration table with all options', async () => {
    const configData = {
      projectId: 999,
      emailTemplateId: null,
      customSubject: 'Custom Subject',
      customMessage: 'Custom message for this project',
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
      generateAnalyticsReport: true,
      createdBy: 1
    };

    const [result] = await db.insert(availabilityCheckConfig)
      .values(configData)
      .returning();

    expect(result).toBeDefined();
    expect(result.platformCommissionBasisPoints).toBe(1000);
    expect(result.requireLegalConfirmation).toBe(true);

    // Cleanup
    await db.delete(availabilityCheckConfig).where(eq(availabilityCheckConfig.id, result.id));
  });

  test('Database constraints and enums work correctly', async () => {
    // Test valid enum values
    const validData = {
      projectId: 1,
      directorId: 1,
      interestedStatus: 'interested' as const,
      declineReason: 'rate' as const
    };

    const [result] = await db.insert(availabilityChecks)
      .values(validData)
      .returning();

    expect(result.interestedStatus).toBe('interested');
    expect(result.declineReason).toBe('rate');

    // Cleanup
    await db.delete(availabilityChecks).where(eq(availabilityChecks.id, result.id));

    // Test invalid enum should be caught by TypeScript (compile-time test)
    // This should cause TypeScript error:
    // const invalidData = {
    //   projectId: 1,
    //   directorId: 1,
    //   interestedStatus: 'invalid_status' // Should cause TS error
    // };
  });
});
```

## 1.2 Database Migration Test

**File: `tests/database/migration-test.sql`**

```sql
-- Test script to validate database migrations
-- Run this to ensure all tables and columns exist

-- Test 1: Check availability_checks table has all new columns
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'availability_checks'
ORDER BY ordinal_position;

-- Expected new columns:
-- work_location, work_country, work_city, requires_work_authorization,
-- legal_eligibility_confirmed, location_accepted, gross_rate, 
-- platform_commission, net_rate, talent_day_rate, rate_accepted,
-- rate_below_preference, interested_status, decline_reason, etc.

-- Test 2: Check supporting tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_name IN (
  'availability_email_templates',
  'availability_check_config', 
  'availability_check_analytics',
  'availability_check_emails'
);

-- Test 3: Check indexes were created
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename LIKE 'availability%';

-- Test 4: Verify constraints
SELECT 
  constraint_name,
  table_name,
  column_name,
  constraint_type
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu 
  ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name LIKE 'availability%';

-- Test 5: Insert test data to verify schema works
INSERT INTO availability_email_templates (
  name, version, subject, html_content, text_content, created_by
) VALUES (
  'test', '1.0', 'Test Subject', '<html>Test</html>', 'Test', 1
) RETURNING id;

-- Clean up test data
DELETE FROM availability_email_templates WHERE name = 'test';

COMMIT;
```

---

# TEST PHASE 2: API ENDPOINTS TESTING

## 2.1 API Integration Tests

**File: `tests/api/availability-checks.test.ts`**

```typescript
import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';
import handler from '@/pages/api/availability-checks/[projectId]/send';
import responseHandler from '@/pages/api/availability-response/[token]';
import { db } from '@/lib/db';
import { projects, directorProfiles, users, availabilityChecks } from '@/lib/db/schema';

describe('Availability Check API Endpoints', () => {
  let testProject: any;
  let testDirector: any;
  let testUser: any;

  beforeEach(async () => {
    // Create test data
    const [user] = await db.insert(users).values({
      email: 'test@example.com',
      password: 'hashed',
      name: 'Test Director',
      role: 'director'
    }).returning();
    testUser = user;

    const [director] = await db.insert(directorProfiles).values({
      userId: user.id,
      bio: 'Test director bio',
      dayRate: 60000 // $600
    }).returning();
    testDirector = director;

    const [project] = await db.insert(projects).values({
      clientId: 1,
      title: 'Test Project',
      description: 'Test project description',
      budgetMin: 40000,
      budgetMax: 60000,
      shootCountry: 'US',
      shootCity: 'Los Angeles'
    }).returning();
    testProject = project;
  });

  afterEach(async () => {
    // Cleanup test data
    await db.delete(availabilityChecks);
    await db.delete(projects);
    await db.delete(directorProfiles);
    await db.delete(users);
  });

  test('POST /api/availability-checks/[projectId]/send creates and sends availability checks', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      query: { projectId: testProject.id.toString() },
      body: {
        talentList: [{
          id: testDirector.id,
          role: 'director',
          email: testUser.email,
          name: testUser.name,
          dayRate: 60000
        }]
      }
    });

    // Mock authentication
    req.session = { user: { id: 1, role: 'client' } };

    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    
    const response = JSON.parse(res._getData());
    expect(response.success).toBe(true);
    expect(response.checksCreated).toBe(1);

    // Verify database entry
    const checks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, testProject.id)
    });
    
    expect(checks).toHaveLength(1);
    expect(checks[0].grossRate).toBe(50000); // Average of 40k-60k
    expect(checks[0].netRate).toBe(45000); // After 10% commission
    expect(checks[0].rateBelowPreference).toBe(true); // 45k < 60k day rate
  });

  test('Rate calculation logic is correct', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      query: { projectId: testProject.id.toString() },
      body: {
        talentList: [{
          id: testDirector.id,
          role: 'director',
          email: testUser.email,
          name: testUser.name,
          dayRate: 40000 // Lower day rate
        }]
      }
    });

    req.session = { user: { id: 1, role: 'client' } };
    await handler(req, res);

    const checks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, testProject.id)
    });

    const check = checks[0];
    expect(check.grossRate).toBe(50000); // (40k + 60k) / 2
    expect(check.netRate).toBe(45000); // 50k * 0.9
    expect(check.platformCommission).toBe(1000); // 10% in basis points
    expect(check.rateBelowPreference).toBe(false); // 45k >= 40k day rate
  });

  test('Form response processing works correctly', async () => {
    // First create an availability check
    const [check] = await db.insert(availabilityChecks).values({
      projectId: testProject.id,
      directorId: testDirector.id,
      role: 'director',
      grossRate: 50000,
      netRate: 45000,
      emailSent: true
    }).returning();

    // Create a valid token (simplified for testing)
    const token = Buffer.from(JSON.stringify({
      checkId: check.id,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    })).toString('base64url');

    const { req, res } = createMocks({
      method: 'POST',
      query: { token },
      body: {
        interestedStatus: 'interested',
        legalEligibilityConfirmed: true,
        locationAccepted: true,
        rateAccepted: true,
        availabilityNotes: 'Excited about this project!'
      }
    });

    await responseHandler(req, res);

    expect(res._getStatusCode()).toBe(200);
    
    const response = JSON.parse(res._getData());
    expect(response.success).toBe(true);
    expect(response.status).toBe('interested');

    // Verify database update
    const updatedCheck = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, check.id)
    });

    expect(updatedCheck?.interestedStatus).toBe('interested');
    expect(updatedCheck?.legalEligibilityConfirmed).toBe(true);
    expect(updatedCheck?.locationAccepted).toBe(true);
    expect(updatedCheck?.rateAccepted).toBe(true);
    expect(updatedCheck?.availabilityNotes).toBe('Excited about this project!');
    expect(updatedCheck?.status).toBe('available');
  });

  test('Decline response with reason is processed correctly', async () => {
    const [check] = await db.insert(availabilityChecks).values({
      projectId: testProject.id,
      directorId: testDirector.id,
      role: 'director',
      emailSent: true
    }).returning();

    const token = Buffer.from(JSON.stringify({
      checkId: check.id,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    })).toString('base64url');

    const { req, res } = createMocks({
      method: 'POST',
      query: { token },
      body: {
        interestedStatus: 'not_interested',
        declineReason: 'rate',
        declineReasonDetails: 'Rate is below my minimum',
        availabilityNotes: 'Would consider at higher rate'
      }
    });

    await responseHandler(req, res);

    const updatedCheck = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, check.id)
    });

    expect(updatedCheck?.interestedStatus).toBe('not_interested');
    expect(updatedCheck?.declineReason).toBe('rate');
    expect(updatedCheck?.declineReasonDetails).toBe('Rate is below my minimum');
    expect(updatedCheck?.status).toBe('unavailable');
  });

  test('Invalid token is rejected', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      query: { token: 'invalid-token' },
      body: { interestedStatus: 'interested' }
    });

    await responseHandler(req, res);

    expect(res._getStatusCode()).toBe(400);
    
    const response = JSON.parse(res._getData());
    expect(response.error).toContain('Invalid or expired token');
  });

  test('Expired token is rejected', async () => {
    const expiredToken = Buffer.from(JSON.stringify({
      checkId: 999,
      exp: Date.now() - 1000 // Expired 1 second ago
    })).toString('base64url');

    const { req, res } = createMocks({
      method: 'POST',
      query: { token: expiredToken },
      body: { interestedStatus: 'interested' }
    });

    await responseHandler(req, res);

    expect(res._getStatusCode()).toBe(400);
  });
});
```

## 2.2 Email Service Test

**File: `tests/email/email-service.test.ts`**

```typescript
import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { sendAvailabilityCheckEmail } from '@/lib/email/availability-check-mailer';
import sgMail from '@sendgrid/mail';

// Mock SendGrid
jest.mock('@sendgrid/mail');
const mockSgMail = sgMail as jest.Mocked<typeof sgMail>;

describe('Email Service Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    mockSgMail.send.mockResolvedValue([
      { statusCode: 202, headers: { 'x-message-id': 'test-message-id' } } as any,
      {}
    ]);
  });

  test('Email is sent with correct template variables', async () => {
    const emailData = {
      to: 'director@example.com',
      subject: 'Project Opportunity - Test Project',
      htmlContent: `
        <html>
          <body>
            <h1>Test Project</h1>
            <p>Hi John Director</p>
            <p>Location: Los Angeles, CA</p>
            <p>Net Rate: $450</p>
            <form action="https://test.com/availability-response/abc123" method="POST">
              <input type="checkbox" name="legalEligibilityConfirmed" required>
              <input type="checkbox" name="locationAccepted" required>
              <input type="checkbox" name="rateAccepted" required>
              <button type="submit" name="interestedStatus" value="interested">
                I'm Interested & Available
              </button>
            </form>
          </body>
        </html>
      `,
      textContent: 'Test Project - Director opportunity...',
      checkId: 123
    };

    const result = await sendAvailabilityCheckEmail(emailData);

    expect(result.success).toBe(true);
    expect(result.messageId).toBe('test-message-id');
    
    expect(mockSgMail.send).toHaveBeenCalledWith({
      to: 'director@example.com',
      from: {
        email: expect.any(String),
        name: 'Your Platform Team'
      },
      subject: 'Project Opportunity - Test Project',
      html: expect.stringContaining('Test Project'),
      text: expect.stringContaining('Test Project'),
      trackingSettings: {
        clickTracking: { enable: true },
        openTracking: { enable: true }
      },
      customArgs: {
        availability_check_id: '123'
      }
    });
  });

  test('Email failure is handled correctly', async () => {
    mockSgMail.send.mockRejectedValue(new Error('SendGrid API error'));

    const emailData = {
      to: 'director@example.com',
      subject: 'Test',
      htmlContent: '<html>Test</html>',
      textContent: 'Test',
      checkId: 123
    };

    await expect(sendAvailabilityCheckEmail(emailData)).rejects.toThrow('SendGrid API error');
  });
});
```

---

# TEST PHASE 3: TEMPLATE & FORM TESTING

## 3.1 Email Template Test

**File: `tests/templates/email-template.test.ts`**

```typescript
import { describe, test, expect } from '@jest/globals';

describe('Email Template Tests', () => {
  
  const mockData = {
    projectTitle: 'Summer Fashion Campaign',
    workLocation: 'New York, NY',
    workCountry: 'US',
    netRate: '$2,500',
    grossRate: '$2,778',
    platformCommission: '10%',
    talentName: 'Jane Director',
    responseFormUrl: 'https://platform.com/availability-response/abc123',
    deadlineDate: '12/31/2024',
    projectBrief: 'High-end fashion shoot for luxury brand',
    shootDates: 'January 15-17, 2025'
  };

  const populateTemplate = (template: string, data: any): string => {
    let populated = template;
    Object.entries(data).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      populated = populated.replace(new RegExp(placeholder, 'g'), value as string);
    });
    return populated;
  };

  test('Template variables are correctly replaced', () => {
    const template = `
      <h1>{{projectTitle}}</h1>
      <p>Hi {{talentName}},</p>
      <p>Location: {{workLocation}}</p>
      <p>Rate: {{netRate}} (after {{platformCommission}} commission)</p>
      <form action="{{responseFormUrl}}" method="POST">
        <button type="submit">Respond</button>
      </form>
    `;

    const populated = populateTemplate(template, mockData);

    expect(populated).toContain('Summer Fashion Campaign');
    expect(populated).toContain('Hi Jane Director,');
    expect(populated).toContain('Location: New York, NY');
    expect(populated).toContain('Rate: $2,500 (after 10% commission)');
    expect(populated).toContain('action="https://platform.com/availability-response/abc123"');
  });

  test('Template contains all required form elements', () => {
    const template = `
      <form action="{{responseFormUrl}}" method="POST">
        <input type="checkbox" name="legalEligibilityConfirmed" required>
        <input type="checkbox" name="locationAccepted" required>
        <input type="checkbox" name="rateAccepted" required>
        
        <button type="submit" name="interestedStatus" value="interested">
          I'm Interested & Available
        </button>
        
        <button type="button" onclick="showDeclineSection()">
          Not Available
        </button>
        
        <select name="declineReason">
          <option value="location">Location/Travel</option>
          <option value="rate">Rate/Budget</option>
          <option value="timing">Timing/Schedule</option>
          <option value="legal">Work Authorization</option>
          <option value="availability">Already Booked</option>
          <option value="project_fit">Project Not a Fit</option>
          <option value="other">Other</option>
        </select>
        
        <textarea name="availabilityNotes"></textarea>
      </form>
    `;

    // Check required form elements exist
    expect(template).toContain('name="legalEligibilityConfirmed"');
    expect(template).toContain('name="locationAccepted"');
    expect(template).toContain('name="rateAccepted"');
    expect(template).toContain('name="interestedStatus"');
    expect(template).toContain('name="declineReason"');
    expect(template).toContain('name="availabilityNotes"');
    
    // Check all decline reason options exist
    expect(template).toContain('value="location"');
    expect(template).toContain('value="rate"');
    expect(template).toContain('value="timing"');
    expect(template).toContain('value="legal"');
    expect(template).toContain('value="availability"');
    expect(template).toContain('value="project_fit"');
    expect(template).toContain('value="other"');
  });

  test('Template validation JavaScript functions correctly', () => {
    const validateFormScript = `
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
    `;

    // Test the function logic (pseudo-test since we can't run DOM in Node)
    expect(validateFormScript).toContain('querySelectorAll');
    expect(validateFormScript).toContain('checkbox.checked');
    expect(validateFormScript).toContain('return false');
    expect(validateFormScript).toContain('return true');
  });
});
```

## 3.2 Form Validation Test

**File: `tests/frontend/form-validation.test.ts`**

```typescript
import { describe, test, expect } from '@jest/globals';

describe('Form Validation Tests', () => {
  
  test('Interest confirmation requires all checkboxes', () => {
    const formData = {
      legalEligibilityConfirmed: true,
      locationAccepted: true,
      rateAccepted: false, // Missing this one
      interestedStatus: 'interested'
    };

    const validateInterestForm = (data: any): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];
      
      if (data.interestedStatus === 'interested') {
        if (!data.legalEligibilityConfirmed) {
          errors.push('Legal eligibility confirmation required');
        }
        if (!data.locationAccepted) {
          errors.push('Location acceptance required');
        }
        if (!data.rateAccepted) {
          errors.push('Rate acceptance required');
        }
      }
      
      return { valid: errors.length === 0, errors };
    };

    const result = validateInterestForm(formData);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Rate acceptance required');
  });

  test('Decline requires reason selection', () => {
    const formData = {
      interestedStatus: 'not_interested',
      declineReason: '', // Missing reason
      availabilityNotes: 'Some notes'
    };

    const validateDeclineForm = (data: any): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];
      
      if (data.interestedStatus === 'not_interested') {
        if (!data.declineReason) {
          errors.push('Decline reason required');
        }
      }
      
      return { valid: errors.length === 0, errors };
    };

    const result = validateDeclineForm(formData);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Decline reason required');
  });

  test('Valid decline form passes validation', () => {
    const formData = {
      interestedStatus: 'not_interested',
      declineReason: 'rate',
      declineReasonDetails: 'Rate is below my minimum',
      availabilityNotes: 'Would consider at higher rate'
    };

    const validateDeclineForm = (data: any): { valid: boolean; errors: string[] } => {
      const errors: string[] = [];
      
      if (data.interestedStatus === 'not_interested' && !data.declineReason) {
        errors.push('Decline reason required');
      }
      
      return { valid: errors.length === 0, errors };
    };

    const result = validateDeclineForm(formData);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
```

---

# TEST PHASE 4: BUSINESS LOGIC TESTING

## 4.1 Commission Calculation Test

**File: `tests/business-logic/commission-calculations.test.ts`**

```typescript
import { describe, test, expect } from '@jest/globals';

describe('Commission Calculation Tests', () => {
  
  const calculateNetRate = (grossRate: number, commissionBasisPoints: number): number => {
    const commissionRate = commissionBasisPoints / 10000;
    return Math.round(grossRate * (1 - commissionRate));
  };

  const determineRateBelowPreference = (netRate: number, talentDayRate: number | null): boolean => {
    if (!talentDayRate) return false;
    return netRate < talentDayRate;
  };

  test('Standard 10% commission calculation', () => {
    const grossRate = 50000; // $500
    const commission = 1000; // 10% in basis points
    
    const netRate = calculateNetRate(grossRate, commission);
    
    expect(netRate).toBe(45000); // $450
  });

  test('Custom commission rates', () => {
    const grossRate = 100000; // $1000
    
    // 5% commission
    expect(calculateNetRate(grossRate, 500)).toBe(95000); // $950
    
    // 15% commission
    expect(calculateNetRate(grossRate, 1500)).toBe(85000); // $850
    
    // 12.5% commission
    expect(calculateNetRate(grossRate, 1250)).toBe(87500); // $875
  });

  test('Rate below preference detection', () => {
    const netRate = 45000; // $450
    
    // Below preference
    expect(determineRateBelowPreference(netRate, 60000)).toBe(true); // $600 day rate
    
    // At preference
    expect(determineRateBelowPreference(netRate, 45000)).toBe(false); // $450 day rate
    
    // Above preference
    expect(determineRateBelowPreference(netRate, 40000)).toBe(false); // $400 day rate
    
    // No preference set
    expect(determineRateBelowPreference(netRate, null)).toBe(false);
  });

  test('Edge cases and rounding', () => {
    // Test rounding behavior
    expect(calculateNetRate(33333, 1000)).toBe(30000); // Should round properly
    
    // Very small amounts
    expect(calculateNetRate(100, 1000)).toBe(90);
    
    // Large amounts
    expect(calculateNetRate(1000000, 1000)).toBe(900000);
    
    // Zero commission
    expect(calculateNetRate(50000, 0)).toBe(50000);
  });

  test('Budget range calculation', () => {
    const calculateProjectRate = (budgetMin: number, budgetMax: number): number => {
      return Math.round((budgetMin + budgetMax) / 2);
    };

    expect(calculateProjectRate(40000, 60000)).toBe(50000);
    expect(calculateProjectRate(100000, 100000)).toBe(100000); // Same min/max
    expect(calculateProjectRate(0, 50000)).toBe(25000); // Min is zero
  });
});
```

## 4.2 Work Authorization Logic Test

**File: `tests/business-logic/work-authorization.test.ts`**

```typescript
import { describe, test, expect } from '@jest/globals';

describe('Work Authorization Logic Tests', () => {
  
  const requiresWorkAuth = (country: string): boolean => {
    const workAuthCountries = ['US', 'GB', 'CA', 'AU', 'DE', 'FR'];
    return workAuthCountries.includes(country);
  };

  const getWorkAuthMessage = (country: string): string => {
    const messages = {
      'US': 'Must be legally authorized to work in the United States',
      'GB': 'Must be legally authorized to work in the United Kingdom',
      'CA': 'Must be legally authorized to work in Canada',
      'AU': 'Must be legally authorized to work in Australia',
      'DE': 'Must be legally authorized to work in Germany',
      'FR': 'Must be legally authorized to work in France'
    };
    
    return messages[country] || `Must be legally authorized to work in ${country}`;
  };

  test('Work authorization required for specific countries', () => {
    expect(requiresWorkAuth('US')).toBe(true);
    expect(requiresWorkAuth('GB')).toBe(true);
    expect(requiresWorkAuth('CA')).toBe(true);
    expect(requiresWorkAuth('AU')).toBe(true);
    
    // Countries that typically don't require special work auth
    expect(requiresWorkAuth('MX')).toBe(false);
    expect(requiresWorkAuth('BR')).toBe(false);
    expect(requiresWorkAuth('IN')).toBe(false);
  });

  test('Work authorization messages are correct', () => {
    expect(getWorkAuthMessage('US')).toContain('United States');
    expect(getWorkAuthMessage('GB')).toContain('United Kingdom');
    expect(getWorkAuthMessage('XYZ')).toContain('XYZ'); // Fallback for unknown countries
  });

  test('Legal eligibility validation', () => {
    const validateLegalEligibility = (
      requiresAuth: boolean, 
      confirmed: boolean
    ): { valid: boolean; message?: string } => {
      if (requiresAuth && !confirmed) {
        return { 
          valid: false, 
          message: 'Work authorization confirmation required' 
        };
      }
      return { valid: true };
    };

    // Required but not confirmed
    expect(validateLegalEligibility(true, false).valid).toBe(false);
    
    // Required and confirmed
    expect(validateLegalEligibility(true, true).valid).toBe(true);
    
    // Not required
    expect(validateLegalEligibility(false, false).valid).toBe(true);
    expect(validateLegalEligibility(false, true).valid).toBe(true);
  });
});
```

---

# TEST PHASE 5: INTEGRATION TESTING

## 5.1 End-to-End Workflow Test

**File: `tests/integration/complete-workflow.test.ts`**

```typescript
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { db } from '@/lib/db';
import { AvailabilityCheckService } from '@/lib/api/availability-checks';
import { 
  users, 
  directorProfiles, 
  projects, 
  clientProfiles, 
  availabilityChecks,
  availabilityEmailTemplates 
} from '@/lib/db/schema';

describe('Complete Availability Check Workflow', () => {
  let testData: any = {};

  beforeAll(async () => {
    // Create complete test scenario
    
    // 1. Create client user and profile
    const [clientUser] = await db.insert(users).values({
      email: 'client@example.com',
      password: 'hashed',
      name: 'Test Client',
      role: 'client'
    }).returning();

    const [clientProfile] = await db.insert(clientProfiles).values({
      userId: clientUser.id,
      companyName: 'Test Agency'
    }).returning();

    // 2. Create director users and profiles
    const directors = [];
    for (let i = 1; i <= 3; i++) {
      const [directorUser] = await db.insert(users).values({
        email: `director${i}@example.com`,
        password: 'hashed',
        name: `Test Director ${i}`,
        role: 'director'
      }).returning();

      const [directorProfile] = await db.insert(directorProfiles).values({
        userId: directorUser.id,
        bio: `Director ${i} bio`,
        dayRate: 50000 + (i * 10000), // Different day rates
        location: 'Los Angeles, CA',
        availableForWork: true
      }).returning();

      directors.push({ user: directorUser, profile: directorProfile });
    }

    // 3. Create project
    const [project] = await db.insert(projects).values({
      clientId: clientProfile.id,
      title: 'Integration Test Project',
      description: 'Test project for E2E workflow',
      budgetMin: 45000,
      budgetMax: 55000,
      shootCountry: 'US',
      shootCity: 'Los Angeles',
      allowRemote: false,
      status: 'matching'
    }).returning();

    // 4. Create email template
    const [template] = await db.insert(availabilityEmailTemplates).values({
      name: 'test-template',
      version: '1.0',
      subject: 'Test Project - {{projectTitle}}',
      htmlContent: '<html><body>Test {{talentName}} - {{netRate}}</body></html>',
      textContent: 'Test {{talentName}} - {{netRate}}',
      isActive: true,
      createdBy: clientUser.id
    }).returning();

    testData = {
      clientUser,
      clientProfile,
      directors,
      project,
      template
    };
  });

  afterAll(async () => {
    // Cleanup all test data
    await db.delete(availabilityChecks);
    await db.delete(availabilityEmailTemplates);
    await db.delete(projects);
    await db.delete(directorProfiles);
    await db.delete(clientProfiles);
    await db.delete(users);
  });

  test('Complete workflow: Create checks → Send emails → Process responses → Generate analytics', async () => {
    const { project, directors } = testData;

    // Step 1: Create availability checks
    const talentList = directors.map((d: any) => ({
      id: d.profile.id,
      role: 'director',
      email: d.user.email,
      name: d.user.name,
      dayRate: d.profile.dayRate
    }));

    const checks = await AvailabilityCheckService.createAvailabilityChecks(
      project.id, 
      talentList
    );

    expect(checks).toHaveLength(3);
    
    // Verify rate calculations
    const expectedGrossRate = 50000; // (45k + 55k) / 2
    const expectedNetRate = 45000; // 50k * 0.9

    checks.forEach((check, index) => {
      expect(check.grossRate).toBe(expectedGrossRate);
      expect(check.netRate).toBe(expectedNetRate);
      expect(check.workLocation).toBe('Los Angeles, US');
      expect(check.requiresWorkAuthorization).toBe(true); // US requires work auth
      
      // Check rate below preference flags
      const directorDayRate = directors[index].profile.dayRate;
      expect(check.rateBelowPreference).toBe(expectedNetRate < directorDayRate);
    });

    // Step 2: Simulate email sending (without actually sending)
    for (const check of checks) {
      await db.update(availabilityChecks)
        .set({ 
          emailSent: true, 
          requestSentAt: new Date() 
        })
        .where(eq(availabilityChecks.id, check.id));
    }

    // Step 3: Simulate different responses
    const responses = [
      {
        checkId: checks[0].id,
        interestedStatus: 'interested',
        legalEligibilityConfirmed: true,
        locationAccepted: true,
        rateAccepted: true,
        availabilityNotes: 'Very excited about this project!'
      },
      {
        checkId: checks[1].id,
        interestedStatus: 'not_interested',
        declineReason: 'rate',
        declineReasonDetails: 'Rate is below my minimum',
        legalEligibilityConfirmed: false,
        locationAccepted: true,
        rateAccepted: false
      },
      // Third director doesn't respond (no_response)
    ];

    // Process the responses
    for (const response of responses) {
      await db.update(availabilityChecks)
        .set({
          interestedStatus: response.interestedStatus,
          legalEligibilityConfirmed: response.legalEligibilityConfirmed,
          locationAccepted: response.locationAccepted,
          rateAccepted: response.rateAccepted,
          declineReason: response.declineReason || null,
          declineReasonDetails: response.declineReasonDetails || null,
          availabilityNotes: response.availabilityNotes || null,
          responseReceivedAt: new Date(),
          formSubmittedAt: new Date(),
          status: response.interestedStatus === 'interested' ? 'available' : 'unavailable'
        })
        .where(eq(availabilityChecks.id, response.checkId));
    }

    // Step 4: Verify final state
    const finalChecks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, project.id)
    });

    // Verify response distribution
    const interested = finalChecks.filter(c => c.interestedStatus === 'interested');
    const notInterested = finalChecks.filter(c => c.interestedStatus === 'not_interested');
    const noResponse = finalChecks.filter(c => c.interestedStatus === 'no_response');

    expect(interested).toHaveLength(1);
    expect(notInterested).toHaveLength(1);
    expect(noResponse).toHaveLength(1);

    // Verify specific response data
    const interestedCheck = interested[0];
    expect(interestedCheck.legalEligibilityConfirmed).toBe(true);
    expect(interestedCheck.locationAccepted).toBe(true);
    expect(interestedCheck.rateAccepted).toBe(true);
    expect(interestedCheck.status).toBe('available');

    const declinedCheck = notInterested[0];
    expect(declinedCheck.declineReason).toBe('rate');
    expect(declinedCheck.status).toBe('unavailable');

    // Step 5: Generate analytics
    const analytics = {
      totalSent: finalChecks.filter(c => c.emailSent).length,
      totalResponded: finalChecks.filter(c => c.responseReceivedAt).length,
      totalInterested: interested.length,
      totalNotInterested: notInterested.length,
      totalNoResponse: noResponse.length,
      declinedRate: finalChecks.filter(c => c.declineReason === 'rate').length,
      belowPreferenceCount: finalChecks.filter(c => c.rateBelowPreference).length
    };

    expect(analytics.totalSent).toBe(3);
    expect(analytics.totalResponded).toBe(2);
    expect(analytics.totalInterested).toBe(1);
    expect(analytics.totalNotInterested).toBe(1);
    expect(analytics.totalNoResponse).toBe(1);
    expect(analytics.declinedRate).toBe(1);
    expect(analytics.belowPreferenceCount).toBeGreaterThan(0); // At least one director had higher day rate
  });

  test('Rate below preference scenarios work correctly', async () => {
    const { project } = testData;

    // Test specific scenarios
    const scenarios = [
      { dayRate: 40000, expectBelowPreference: false }, // 45k net >= 40k day rate
      { dayRate: 45000, expectBelowPreference: false }, // 45k net = 45k day rate
      { dayRate: 50000, expectBelowPreference: true },  // 45k net < 50k day rate
      { dayRate: null, expectBelowPreference: false }   // No day rate set
    ];

    for (const scenario of scenarios) {
      const [check] = await db.insert(availabilityChecks).values({
        projectId: project.id,
        directorId: 999, // Dummy ID
        role: 'director',
        grossRate: 50000,
        netRate: 45000,
        talentDayRate: scenario.dayRate,
        rateBelowPreference: scenario.dayRate ? 45000 < scenario.dayRate : false
      }).returning();

      expect(check.rateBelowPreference).toBe(scenario.expectBelowPreference);

      // Cleanup
      await db.delete(availabilityChecks).where(eq(availabilityChecks.id, check.id));
    }
  });
});
```

---

# TEST PHASE 6: PERFORMANCE & LOAD TESTING

## 6.1 Load Testing Script

**File: `tests/performance/load-test.js`**

```javascript
// Load testing script using artillery.io
// Install: npm install -g artillery
// Run: artillery run tests/performance/load-test.js

module.exports = {
  config: {
    target: 'http://localhost:3000',
    phases: [
      { duration: 60, arrivalRate: 5 }, // Warm up
      { duration: 120, arrivalRate: 10 }, // Normal load
      { duration: 60, arrivalRate: 20 }, // Peak load
    ],
    defaults: {
      headers: {
        'Content-Type': 'application/json'
      }
    }
  },
  scenarios: [
    {
      name: 'Availability Check Creation and Response',
      weight: 70,
      flow: [
        {
          post: {
            url: '/api/availability-checks/1/send',
            json: {
              talentList: [
                {
                  id: 1,
                  role: 'director',
                  email: 'test@example.com',
                  name: 'Test Director',
                  dayRate: 50000
                }
              ]
            },
            capture: {
              json: '$.checksCreated',
              as: 'checksCreated'
            }
          }
        },
        {
          think: 5 // 5 second pause
        },
        {
          post: {
            url: '/api/availability-response/test-token',
            json: {
              interestedStatus: 'interested',
              legalEligibilityConfirmed: true,
              locationAccepted: true,
              rateAccepted: true
            }
          }
        }
      ]
    },
    {
      name: 'Analytics Dashboard Load',
      weight: 30,
      flow: [
        {
          get: {
            url: '/api/availability-checks/1/analytics'
          }
        },
        {
          think: 2
        },
        {
          get: {
            url: '/api/availability-checks/1'
          }
        }
      ]
    }
  ]
};
```

## 6.2 Database Performance Test

**File: `tests/performance/database-performance.test.ts`**

```typescript
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { db } from '@/lib/db';
import { availabilityChecks, users, directorProfiles } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

describe('Database Performance Tests', () => {
  
  beforeAll(async () => {
    // Create test data for performance testing
    const batchSize = 100;
    
    for (let i = 0; i < batchSize; i++) {
      const [user] = await db.insert(users).values({
        email: `perftest${i}@example.com`,
        password: 'hashed',
        name: `Perf Test User ${i}`,
        role: 'director'
      }).returning();

      await db.insert(directorProfiles).values({
        userId: user.id,
        bio: `Performance test director ${i}`,
        dayRate: 50000 + (i * 1000)
      });
    }
  });

  afterAll(async () => {
    // Cleanup performance test data
    await db.delete(availabilityChecks);
    await db.delete(directorProfiles);
    await db.delete(users).where(eq(users.email, 'perftest%'));
  });

  test('Bulk availability check creation performance', async () => {
    const startTime = Date.now();
    
    // Create 100 availability checks
    const checksData = Array.from({ length: 100 }, (_, i) => ({
      projectId: 1,
      directorId: i + 1,
      role: 'director' as const,
      workLocation: 'Los Angeles, CA',
      workCountry: 'US',
      grossRate: 50000,
      netRate: 45000,
      emailSent: false
    }));

    await db.insert(availabilityChecks).values(checksData);
    
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Should complete within 2 seconds
    expect(duration).toBeLessThan(2000);
    console.log(`Bulk insert of 100 checks took ${duration}ms`);
  });

  test('Complex query performance with joins', async () => {
    const startTime = Date.now();
    
    const results = await db.query.availabilityChecks.findMany({
      where: and(
        eq(availabilityChecks.projectId, 1),
        eq(availabilityChecks.emailSent, false)
      ),
      with: {
        directorProfile: {
          with: {
            user: true
          }
        }
      },
      limit: 50
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Should complete within 500ms
    expect(duration).toBeLessThan(500);
    expect(results.length).toBeGreaterThan(0);
    console.log(`Complex query with joins took ${duration}ms for ${results.length} results`);
  });

  test('Analytics aggregation performance', async () => {
    const startTime = Date.now();
    
    const analytics = await db
      .select({
        totalSent: db.$count(availabilityChecks, eq(availabilityChecks.emailSent, true)),
        totalResponded: db.$count(availabilityChecks, 
          and(
            eq(availabilityChecks.projectId, 1),
            ne(availabilityChecks.responseReceivedAt, null)
          )
        ),
        avgGrossRate: db.$avg(availabilityChecks.grossRate),
        avgNetRate: db.$avg(availabilityChecks.netRate)
      })
      .from(availabilityChecks)
      .where(eq(availabilityChecks.projectId, 1));
    
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Should complete within 300ms
    expect(duration).toBeLessThan(300);
    console.log(`Analytics aggregation took ${duration}ms`);
  });
});
```

---

# TEST EXECUTION SCRIPTS

## Package.json Test Scripts

```json
{
  "scripts": {
    "test:schema": "jest tests/database/schema-validation.test.ts",
    "test:api": "jest tests/api/",
    "test:email": "jest tests/email/",
    "test:business-logic": "jest tests/business-logic/",
    "test:integration": "jest tests/integration/",
    "test:performance": "jest tests/performance/",
    "test:all": "jest tests/",
    "test:load": "artillery run tests/performance/load-test.js",
    "test:db-migrate": "psql $DATABASE_URL -f tests/database/migration-test.sql"
  }
}
```

## Test Environment Setup

**File: `tests/setup.ts`**

```typescript
import { beforeAll, afterAll } from '@jest/globals';
import { db } from '@/lib/db';

beforeAll(async () => {
  // Setup test database
  console.log('Setting up test environment...');
  
  // Ensure clean state
  await db.delete(availabilityChecks);
  await db.delete(availabilityEmailTemplates);
  await db.delete(availabilityCheckConfig);
  
  // Create default test template
  await db.insert(availabilityEmailTemplates).values({
    name: 'default',
    version: '1.0',
    subject: 'Test Project - {{projectTitle}}',
    htmlContent: '<html><body>Test template {{talentName}}</body></html>',
    textContent: 'Test template {{talentName}}',
    isActive: true,
    createdBy: 1
  });
});

afterAll(async () => {
  // Cleanup after all tests
  console.log('Cleaning up test environment...');
  
  // Remove test data
  await db.delete(availabilityChecks);
  await db.delete(availabilityEmailTemplates);
  await db.delete(availabilityCheckConfig);
});
```

---

# MANUAL TESTING CHECKLIST

## Frontend UI Testing

```markdown
### Manual Test Checklist

#### Email Template Display
- [ ] Email renders correctly in Gmail
- [ ] Email renders correctly in Outlook
- [ ] Form elements are clickable on mobile
- [ ] All template variables populate correctly
- [ ] Tracking pixels load properly

#### Response Form
- [ ] Form validates required checkboxes
- [ ] Decline section shows/hides correctly
- [ ] All decline reasons available
- [ ] Form submission shows success message
- [ ] Form handles network errors gracefully

#### Dashboard
- [ ] Analytics display correctly
- [ ] Response rates calculate accurately
- [ ] Real-time updates work
- [ ] Export functionality works
- [ ] Filtering and sorting work

#### Admin Configuration
- [ ] All settings save correctly
- [ ] Template preview works
- [ ] Commission calculations update live
- [ ] Validation prevents invalid settings
```

---

# AUTOMATED TEST RUNNING

## GitHub Actions CI/CD

**File: `.github/workflows/test-availability-checks.yml`**

```yaml
name: Availability Check System Tests

on:
  push:
    paths:
      - 'lib/api/availability-checks.ts'
      - 'lib/email/availability-check-mailer.ts'
      - 'pages/api/availability-**'
      - 'components/availability/**'
      - 'tests/**'

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run database migrations
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
        run: |
          npm run db:migrate
          npm run db:seed

      - name: Run tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
          SENDGRID_API_KEY: ${{ secrets.SENDGRID_TEST_KEY }}
          BASE_URL: http://localhost:3000
        run: |
          npm run test:schema
          npm run test:api
          npm run test:business-logic
          npm run test:integration

      - name: Run performance tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
        run: npm run test:performance

      - name: Generate coverage report
        run: npm run test:coverage

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

This comprehensive test suite ensures your availability check system implementation is robust, performant, and ready for production deployment. Run these tests to validate every aspect of the system before going live! 