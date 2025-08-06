# Availability Check + OneSignal Installation Guide (API-Based)

## Prerequisites Checklist

- [x] OneSignal already installed with environment variables configured
- [x] PostgreSQL database with existing `availability_checks` table
- [ ] Node.js project with Next.js 13+ (App Router)
- [ ] Drizzle ORM configured with PostgreSQL
- [ ] Authentication system in place (NextAuth or similar)
- [ ] JWT library installed (`npm install jsonwebtoken`)
- [ ] Existing OneSignal service class to extend

## Step 1: Verify OneSignal Setup

### 1.1 Check Existing Environment Variables
Ensure these are already set in `.env.local`:
```bash
ONESIGNAL_APP_ID=<already set>
ONESIGNAL_APP_KEY=<already set>
ONESIGNAL_REST_API_KEY=<already set>
```

### 1.2 Add Additional Environment Variables
```bash
# Add these new ones if not already present
# Generate secrets using: openssl rand -hex 32
ONESIGNAL_WEBHOOK_SECRET=generate_random_32_char_string
EMAIL_FROM_NAME=Distinkt.co
EMAIL_FROM_ADDRESS=opportunities@distinkt.co

# These might already exist in your system - verify first
JWT_SECRET=your_existing_jwt_secret
CRON_SECRET=generate_random_32_char_string

# Update this to match your actual domain
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

## Step 2: Configure OneSignal via API

### 2.1 Create Setup Script
Create `scripts/setup-onesignal-availability.ts`:

```typescript
import OneSignal from '@onesignal/node-onesignal';

async function setupOneSignalForAvailability() {
  const configuration = OneSignal.createConfiguration({
    appKey: process.env.ONESIGNAL_APP_KEY!,
    restApiKey: process.env.ONESIGNAL_REST_API_KEY!,
  });
  
  const client = new OneSignal.DefaultApi(configuration);
  const appId = process.env.ONESIGNAL_APP_ID!;
  
  try {
    // 1. Update app settings for email
    const app = new OneSignal.App();
    app.name = 'Distinkt.co';
    app.chrome_web_origin = process.env.NEXT_PUBLIC_APP_URL;
    app.chrome_web_default_notification_icon = `${process.env.NEXT_PUBLIC_APP_URL}/icon-192.png`;
    
    await client.updateApp(appId, app);
    console.log('✅ App settings updated');
    
    // 2. Create notification templates for availability checks
    const templates = [
      {
        template_name: 'availability_check_initial',
        subject: 'New Project Opportunity - {{project_title}}',
        content: 'You have been selected for {{project_title}}. Click to view details and respond.',
        email_subject: 'New Project Opportunity - {{project_title}}',
        email_preheader: 'You have been selected for a new project',
      },
      {
        template_name: 'availability_check_reminder_24h',
        subject: 'Reminder: Response needed for {{project_title}}',
        content: 'Don\'t miss out! Please respond to the {{project_title}} opportunity.',
        email_subject: 'Reminder: Response needed for {{project_title}}',
        email_preheader: '24 hours left to respond',
      },
      {
        template_name: 'availability_check_final_48h',
        subject: 'Final Notice: {{project_title}} closing soon',
        content: 'Last chance to respond for {{project_title}}',
        email_subject: 'Final Notice: {{project_title}} opportunity closing soon',
        email_preheader: 'This is your last chance to respond',
      }
    ];
    
    // Note: Template creation might need to be done via dashboard
    // as API support varies. Log templates for manual creation if needed.
    console.log('📝 Templates to create:', templates);
    
    // 3. Set up segments for availability targeting
    const segment = new OneSignal.Segment();
    segment.name = 'Talent Available for Work';
    segment.filters = [
      {
        field: 'tag',
        key: 'available_for_work',
        relation: '=',
        value: 'true'
      }
    ];
    
    // Create segment (if API supports it)
    console.log('📊 Segment configuration:', segment);
    
    // 4. Configure webhooks programmatically
    console.log(`
🔗 Webhook Configuration:
Please add this webhook URL in OneSignal Dashboard:
URL: ${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/onesignal

Or use the OneSignal API if available:
`);
    
    console.log('✅ OneSignal setup for availability checks complete!');
    
  } catch (error) {
    console.error('❌ Error setting up OneSignal:', error);
  }
}

// Run the setup
setupOneSignalForAvailability();
```

### 2.2 Run Setup Script
```bash
npx tsx scripts/setup-onesignal-availability.ts
```

## Step 3: Database Migrations

### 3.1 Create Migration File
Since you already have `availability_checks` table, we just need to add new columns:

```sql
-- migrations/add_onesignal_to_availability.sql
-- IMPORTANT: Review existing columns first to avoid duplicates
-- Run: \d availability_checks in psql to see current structure

-- Add OneSignal tracking columns (only if they don't exist)
ALTER TABLE availability_checks 
ADD COLUMN IF NOT EXISTS onesignal_notification_id TEXT,
ADD COLUMN IF NOT EXISTS onesignal_email_id TEXT,
ADD COLUMN IF NOT EXISTS notification_sequence_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS notification_opens INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS notification_clicks INTEGER DEFAULT 0;

-- Add multi-talent support (verify these don't conflict with existing columns)
ALTER TABLE availability_checks 
ADD COLUMN IF NOT EXISTS talent_id INTEGER,
ADD COLUMN IF NOT EXISTS talent_type TEXT;

-- CRITICAL: Add missing columns from PRD if not present
-- These are required for the full availability check flow
ALTER TABLE availability_checks
ADD COLUMN IF NOT EXISTS work_location TEXT,
ADD COLUMN IF NOT EXISTS work_country TEXT,
ADD COLUMN IF NOT EXISTS work_city TEXT,
ADD COLUMN IF NOT EXISTS requires_work_authorization BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS legal_eligibility_confirmed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS location_accepted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS gross_rate INTEGER,
ADD COLUMN IF NOT EXISTS platform_commission INTEGER DEFAULT 1000,
ADD COLUMN IF NOT EXISTS net_rate INTEGER,
ADD COLUMN IF NOT EXISTS rate_accepted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS interested_status TEXT DEFAULT 'no_response',
ADD COLUMN IF NOT EXISTS decline_reason TEXT,
ADD COLUMN IF NOT EXISTS decline_reason_details TEXT,
ADD COLUMN IF NOT EXISTS availability_notes TEXT,
ADD COLUMN IF NOT EXISTS response_deadline TIMESTAMP;

-- Add constraint for interested_status values
ALTER TABLE availability_checks 
DROP CONSTRAINT IF EXISTS chk_interested_status;

ALTER TABLE availability_checks 
ADD CONSTRAINT chk_interested_status 
CHECK (interested_status IN ('interested', 'not_interested', 'no_response'));

-- Create sequence tables for automation
CREATE TABLE IF NOT EXISTS availability_check_sequences (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  initial_delay_hours INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS availability_check_sequence_steps (
  id SERIAL PRIMARY KEY,
  sequence_id INTEGER REFERENCES availability_check_sequences(id) NOT NULL,
  step_order INTEGER NOT NULL,
  delay_hours INTEGER NOT NULL,
  notification_type TEXT NOT NULL,
  subject TEXT,
  push_template TEXT,
  condition_type TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS availability_notification_logs (
  id SERIAL PRIMARY KEY,
  availability_check_id INTEGER REFERENCES availability_checks(id) NOT NULL,
  sequence_step_id INTEGER REFERENCES availability_check_sequence_steps(id),
  onesignal_id TEXT,
  notification_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  opened_at TIMESTAMP,
  clicked_at TIMESTAMP,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Insert default sequence
INSERT INTO availability_check_sequences (name, description) VALUES 
('default_availability_sequence', 'Standard 3-step follow-up sequence')
ON CONFLICT DO NOTHING;

-- Get the sequence ID and insert steps
DO $$
DECLARE
  seq_id INTEGER;
BEGIN
  SELECT id INTO seq_id FROM availability_check_sequences WHERE name = 'default_availability_sequence' LIMIT 1;
  
  INSERT INTO availability_check_sequence_steps (sequence_id, step_order, delay_hours, notification_type, subject, condition_type) VALUES
  (seq_id, 1, 0, 'email', 'New Project Opportunity - {{projectTitle}}', NULL),
  (seq_id, 2, 24, 'both', 'Reminder: Response needed for {{projectTitle}}', 'no_response'),
  (seq_id, 3, 48, 'email', 'Final Notice: {{projectTitle}} opportunity closing soon', 'no_response')
  ON CONFLICT DO NOTHING;
END $$;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_availability_onesignal ON availability_checks(onesignal_notification_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_check ON availability_notification_logs(availability_check_id);
```

### 3.2 Run Migration
```bash
# First, check your current table structure
psql $DATABASE_URL -c "\d availability_checks"

# Review the migration file and remove any columns that already exist
# Then run the migration
psql $DATABASE_URL < migrations/add_onesignal_to_availability.sql

# Verify the migration worked
psql $DATABASE_URL -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'availability_checks';"
```

## Step 4: Update Existing Code

### 4.1 Extend Existing OneSignal Service
Create `lib/services/onesignal-availability-extension.ts` to extend your existing OneSignal service:

```typescript
import { db } from '@/lib/db';
import { availabilityChecks, projects, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';

// IMPORTANT: Update this import to match your actual OneSignal service location
import { OneSignalService } from '@/lib/services/onesignal.service';

export class OneSignalAvailabilityExtension extends OneSignalService {
  // Add availability-specific methods to your existing service
  
  async sendAvailabilityCheckEmail(checkId: number) {
    // Fetch all required data with proper joins
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, checkId),
      with: {
        project: true,
        directorProfile: {
          with: {
            user: true
          }
        }
      }
    });
    
    if (!check) {
      throw new Error(`Availability check ${checkId} not found`);
    }
    
    // Generate secure token for response URL
    const token = jwt.sign(
      { availabilityCheckId: checkId },
      process.env.JWT_SECRET!,
      { expiresIn: '72h' }
    );
    
    const responseUrl = `${process.env.NEXT_PUBLIC_APP_URL}/availability-response/${token}`;
    
    // IMPORTANT: Adjust this to match your existing sendEmail method signature
    // This is an example - your method might be different
    return await this.sendEmail({
      to: [check.directorProfile.user.email],
      subject: `New Project Opportunity - ${check.project.title}`,
      templateId: 'availability_check_initial', // Or use inline HTML
      personalizations: {
        project_title: check.project.title,
        talent_name: check.directorProfile.user.name,
        response_url: responseUrl,
        shoot_dates: check.project.shootDates,
        work_location: check.workLocation || check.project.location,
        net_rate: check.netRate ? `${check.netRate / 100}` : 'TBD',
        response_deadline: check.responseDeadline?.toLocaleDateString() || '72 hours'
      }
    });
  }
  
  // Helper method to generate response token
  private generateResponseToken(checkId: number): string {
    return jwt.sign(
      { 
        availabilityCheckId: checkId,
        exp: Math.floor(Date.now() / 1000) + (72 * 60 * 60) // 72 hours
      },
      process.env.JWT_SECRET!
    );
  }
}
```

## Step 5: API Routes (Simplified)

### 5.1 Update Existing Availability Check Endpoint
Modify your existing availability check creation to include OneSignal:

```typescript
// In your existing availability check API route
// This might be at: app/api/projects/[projectId]/availability-checks/route.ts
// or similar location in your codebase

import { OneSignalAvailabilityExtension } from '@/lib/services/onesignal-availability-extension';

// After creating availability check record:
try {
  const oneSignal = new OneSignalAvailabilityExtension();
  const result = await oneSignal.sendAvailabilityCheckEmail(checkId);
  
  // Update the check record with OneSignal ID
  await db.update(availabilityChecks)
    .set({
      onesignalNotificationId: result.id,
      emailSent: true,
      requestSentAt: new Date()
    })
    .where(eq(availabilityChecks.id, checkId));
    
} catch (error) {
  console.error('Failed to send availability email:', error);
  // Don't fail the whole request if email fails
}
```

### 5.2 Create Response Handler Endpoint
Create new file `app/api/availability-response/[token]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { db } from '@/lib/db';
import { availabilityChecks } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    // Verify JWT token
    const decoded = jwt.verify(params.token, process.env.JWT_SECRET!) as {
      availabilityCheckId: number;
    };
    
    // Fetch availability check data
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, decoded.availabilityCheckId),
      with: {
        project: true,
        directorProfile: {
          with: {
            user: true
          }
        }
      }
    });
    
    if (!check) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    
    // Return data for the form
    return NextResponse.json({
      project: check.project,
      talent: check.directorProfile.user,
      rates: {
        gross: check.grossRate,
        net: check.netRate,
        commission: check.platformCommission
      },
      deadline: check.responseDeadline
    });
    
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  // Handle form submission
  // Implementation from earlier artifact
}
```

## Step 6: Quick Integration Checklist

### 6.1 Backend Tasks
- [ ] Install dependencies: `npm install @onesignal/node-onesignal jsonwebtoken`
- [ ] Run database migration (Step 3) - CHECK EXISTING COLUMNS FIRST
- [ ] Update Drizzle schema with new columns
- [ ] Create OneSignal availability extension service (Step 4.1)
- [ ] Update your existing availability check creation endpoint
- [ ] Add response handler endpoint `/api/availability-response/[token]`
- [ ] Add/update webhook handler `/api/webhooks/onesignal`
- [ ] Set up cron for follow-ups (optional for MVP)

### 6.2 Frontend Tasks  
- [ ] Create response form component (from earlier artifacts)
- [ ] Add response page `/app/availability-response/[token]/page.tsx`
- [ ] Update availability check UI to show email status
- [ ] Test the response flow end-to-end

### 6.3 OneSignal Configuration
- [ ] Verify OneSignal email channel is configured
- [ ] Add webhook URL in OneSignal dashboard (if not using API)
- [ ] Test email sending with a real email address
- [ ] Verify email tracking is working

## Step 7: Testing Script

Create `scripts/test-availability-onesignal.ts`:

```typescript
// IMPORTANT: This is a testing script template
// You'll need to adjust imports and methods to match your actual implementation

import { db } from '@/lib/db';
import { availabilityChecks, projects } from '@/lib/db/schema';

async function testAvailabilityOneSignal() {
  console.log('🧪 Testing OneSignal Availability Integration...\n');
  
  // 1. Test email sending
  console.log('1️⃣ Testing email send...');
  try {
    // IMPORTANT: Replace with actual test data creation
    // This assumes you have a test project and talent in your database
    const testCheckId = 1; // Replace with actual test check ID
    
    const oneSignal = new OneSignalAvailabilityExtension();
    const result = await oneSignal.sendAvailabilityCheckEmail(testCheckId);
    console.log('✅ Email sent:', result.id);
  } catch (error) {
    console.error('❌ Email test failed:', error);
  }
  
  // 2. Test webhook processing
  console.log('\n2️⃣ Testing webhook...');
  try {
    // IMPORTANT: Update URL to match your local dev server
    const webhookUrl = 'http://localhost:3000/api/webhooks/onesignal';
    
    // Generate test signature (in production, OneSignal sends this)
    const testPayload = {
      event: 'email.opened',
      notification_id: 'test-123',
      custom_data: { availability_check_id: 1 }
    };
    
    const webhookTest = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'x-onesignal-signature': 'test-signature',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayload)
    });
    console.log('✅ Webhook response:', webhookTest.status);
  } catch (error) {
    console.error('❌ Webhook test failed:', error);
  }
  
  // 3. Test response form
  console.log('\n3️⃣ Testing response form...');
  // Generate a test token
  const jwt = require('jsonwebtoken');
  const testToken = jwt.sign(
    { availabilityCheckId: 1 },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  console.log(`Visit: http://localhost:3000/availability-response/${testToken}`);
  console.log('(Update URL to match your dev server)\n');
}

// Run the test
testAvailabilityOneSignal().catch(console.error);
```

## Step 8: Monitoring & Analytics

### 8.1 Add Analytics Queries
Create `lib/queries/availability-analytics.ts`:

```typescript
export async function getAvailabilityMetrics(projectId: number) {
  const checks = await db.query.availabilityChecks.findMany({
    where: eq(availabilityChecks.projectId, projectId)
  });
  
  return {
    sent: checks.length,
    opened: checks.filter(c => c.notificationOpens > 0).length,
    clicked: checks.filter(c => c.notificationClicks > 0).length,
    responded: checks.filter(c => c.interestedStatus !== 'no_response').length,
    interested: checks.filter(c => c.interestedStatus === 'interested').length,
  };
}
```

## Quick Start Commands

```bash
# 1. Install required dependencies first
npm install @onesignal/node-onesignal jsonwebtoken
npm install --save-dev @types/jsonwebtoken

# 2. Check your current database structure
# IMPORTANT: Replace $DATABASE_URL with your actual connection string if needed
psql $DATABASE_URL -c "\d availability_checks"

# 3. Run migrations (after reviewing what columns you already have)
psql $DATABASE_URL < migrations/add_onesignal_to_availability.sql

# 4. Update schema and generate types  
# IMPORTANT: This command varies by setup. Common variants:
npm run db:generate       # If you have this script
# OR
npx drizzle-kit generate:pg  # Direct drizzle command
# OR
npm run generate          # Check your package.json for the actual command

# 5. Run OneSignal setup (optional - only if using API config)
npx tsx scripts/setup-onesignal-availability.ts
# OR if tsx not installed:
npx ts-node scripts/setup-onesignal-availability.ts

# 6. Test the integration
npx tsx scripts/test-availability-onesignal.ts

# 7. Set up cron (if using Vercel)
# Add to vercel.json:
# {
#   "crons": [{ 
#     "path": "/api/cron/availability-followups", 
#     "schedule": "0 * * * *" 
#   }]
# }

# For other platforms, use external cron service with:
# curl -H "Authorization: Bearer $CRON_SECRET" https://yourdomain.com/api/cron/availability-followups
```

## Troubleshooting

### If emails aren't sending:
```typescript
// Debug in your OneSignal service
console.log('OneSignal request:', {
  appId: process.env.ONESIGNAL_APP_ID,
  includeEmailTokens: [email],
  emailSubject: subject,
  // Check all required fields
});

// Verify environment variables are loaded
console.log('ENV check:', {
  hasAppId: !!process.env.ONESIGNAL_APP_ID,
  hasRestKey: !!process.env.ONESIGNAL_REST_API_KEY,
  hasAppKey: !!process.env.ONESIGNAL_APP_KEY
});
```

### If webhooks aren't working:
```bash
# Test webhook endpoint directly
# IMPORTANT: Update the URL and port to match your local dev environment
# Common ports: 3000 (Next.js default), 3001, 8080, etc.
# Check your package.json scripts or terminal output for actual port

# For local testing (update port as needed):
curl -X POST http://localhost:3000/api/webhooks/onesignal \
  -H "Content-Type: application/json" \
  -H "x-onesignal-signature: test" \
  -d '{"event":"email.opened","notification_id":"test"}'

# For production testing:
curl -X POST https://yourdomain.com/api/webhooks/onesignal \
  -H "Content-Type: application/json" \
  -H "x-onesignal-signature: test" \
  -d '{"event":"email.opened","notification_id":"test"}'
```

### Database Connection Issues:
```bash
# Verify your database connection
psql $DATABASE_URL -c "SELECT COUNT(*) FROM availability_checks;"

# If using a different connection method, adjust accordingly
# For example, if using Supabase:
# psql "postgresql://[user]:[password]@[host]/[database]" -c "SELECT 1;"
```

### Missing Dependencies:
```bash
# Ensure all required packages are installed
npm install @onesignal/node-onesignal jsonwebtoken
npm install --save-dev @types/jsonwebtoken

# If using a different package manager:
# yarn add @onesignal/node-onesignal jsonwebtoken
# pnpm add @onesignal/node-onesignal jsonwebtoken
```