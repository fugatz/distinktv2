# OneSignal Communication Flow for Talent Matching

## Overview
This document outlines the complete communication flow using OneSignal for the 8-step talent matching process, integrating email and push notifications at each critical stage.

## Communication Touchpoints by Phase

### 1. AI Matching Phase
**No direct talent communication**
- Internal admin notifications when AI matching completes
- Admin dashboard alert via OneSignal in-app message

### 2. Expert Curation Phase  
**No direct talent communication**
- Admin notification when curation is ready for review
- Slack/internal team notifications for collaboration

### 3. Calendar & Conflict Check
**Automated System Checks**
- No direct talent communication at this stage
- System flags conflicts for admin review

### 4. Enhanced Availability Check ✉️ 🔔
**Primary Communication Point**

#### Initial Availability Request
- **Channel**: Email (Primary) + Push Notification
- **Trigger**: Admin clicks "Send Availability Check"
- **OneSignal Implementation**:
  ```javascript
  // Email via OneSignal
  {
    app_id: ONESIGNAL_APP_ID,
    include_external_user_ids: [talent.userId],
    email_subject: "New Project Opportunity: {{project.title}}",
    email_body: availabilityCheckEmailTemplate,
    email_from_name: "Distinkt Projects",
    email_from_address: "projects@distinkt.co",
    
    // Push notification backup
    headings: {"en": "New Project Match! 🎬"},
    contents: {"en": "You've been matched with '{{project.title}}'. Check availability"},
    url: "{{responseFormUrl}}",
    buttons: [
      {"id": "view", "text": "View Project"},
      {"id": "quick_response", "text": "I'm Available"}
    ],
    
    // Delivery options
    delayed_option: "timezone",
    delivery_time_of_day: "10:00AM",
    ttl: 259200, // 3 days
    priority: 10
  }
  ```

#### Follow-up Reminders
- **Timing**: 24h, 48h, 72h (configurable)
- **Channels**: 
  - 24h: Push notification only
  - 48h: Email + Push
  - 72h: Email + Push + SMS (if enabled)
- **Smart Delivery**: Skip if already responded

### 5. Response Management 📱
**Real-time Response Handling**

#### Talent Submits Response
- **Immediate Acknowledgment**:
  - In-app confirmation message
  - Email receipt (if requested)
  - Push notification: "Response recorded ✅"

#### Admin Notifications
- **Real-time Push**: "{{talent.name}} responded to {{project.title}}"
- **Email Digest**: Hourly summary of all responses
- **Dashboard Update**: Live response counter

### 6. Client Shortlist Generation 📋
**Client Communication**

#### Shortlist Ready Notification
- **Channel**: Email + Push + SMS (for premium clients)
- **Content**: 
  ```javascript
  {
    email_subject: "Your Shortlist is Ready: {{project.title}}",
    headings: {"en": "Talent Shortlist Ready! 🎯"},
    contents: {"en": "{{availableCount}} talented professionals are interested in your project"},
    url: "{{clientDashboardUrl}}/projects/{{projectId}}/shortlist",
    
    // Rich content
    attachments: {
      "data": shortlistPDFUrl,
      "filename": "{{project.title}}_shortlist.pdf"
    }
  }
  ```

### 7. Treatment & Selection Phase 📝
**Multi-stage Communication**

#### Treatment Request to Talent
- **Channel**: Email + Push
- **Includes**: Guidelines, deadline, submission link
- **Reminder**: 24h before deadline

#### Submission Confirmation
- **To Talent**: "Treatment received ✅"
- **To Client**: "New treatment from {{talent.name}}"
- **To Admin**: Dashboard notification

#### Selection Results
- **Winner Notification**:
  - Email + Push + SMS
  - Calendar invite for kick-off
  - Contract preparation notice
  
- **Non-selected Talent**:
  - Thoughtful email with feedback
  - Future opportunity opt-in

### 8. Contract & Onboarding ✅
**Document Management Flow**

#### Contract Ready
- **Channel**: Email + Push
- **Integration**: BoldSign webhook triggers OneSignal
- **Content**: "Your contract is ready to sign"

#### Signed Contract
- **All Parties**: Confirmation with PDF copy
- **Finance Team**: Payment setup trigger
- **Project Manager**: Onboarding checklist activation

## Notification Templates by Type

### 1. Availability Check Email
```html
Subject: Exciting Project Match: {{project.title}} 🎬

Hi {{talent.firstName}},

Great news! You've been matched with an exciting project that aligns perfectly with your expertise.

**Project**: {{project.title}}
**Client**: {{client.company}}
**Dates**: {{project.shootDates}}
**Location**: {{project.location}}
**Your Rate**: ${{talent.netRate}}/day (after {{platformFeePercentage}}% platform fee) <!-- EXAMPLE: Configure platform fee percentage -->

[View Full Details & Respond] {{responseFormUrl}}

This opportunity expires in {{hoursRemaining}} hours.
```

### 2. Push Notification Variants
```javascript
// Initial match
{
  headings: {"en": "New Project Match! 🎬"},
  contents: {"en": "{{client.company}} wants you for '{{project.title}}'"},
  ios_badgeType: "Increase",
  ios_badgeCount: 1
}

// Reminder
{
  headings: {"en": "Response Needed ⏰"},
  contents: {"en": "{{hoursRemaining}}h left to respond to {{project.title}}"},
  android_accent_color: "FF9800" // Orange for urgency
}

// Selected
{
  headings: {"en": "🎉 You're Selected!"},
  contents: {"en": "Congratulations! You've been chosen for {{project.title}}"},
  big_picture: "{{project.heroImage}}",
  ios_sound: "success.wav"
}
```

### 3. SMS Templates (High-Priority Only)
```
DISTINKT: You're selected for {{project.title}}! 
Check your email for next steps.
Reply STOP to opt out.
```

## User Preference Management

### Notification Categories
```javascript
const notificationPreferences = {
  // Always sent (transactional)
  contractUpdates: { email: true, push: true, sms: true },
  paymentNotices: { email: true, push: true, sms: false },
  
  // User configurable
  projectMatches: { email: true, push: true, sms: false },
  deadlineReminders: { email: true, push: true, sms: false },
  platformUpdates: { email: false, push: false, sms: false },
  marketingOffers: { email: false, push: false, sms: false }
}
```

### Quiet Hours Configuration
```javascript
{
  enabled: true,
  timezone: "America/Los_Angeles",
  quietStart: "21:00", // 9 PM
  quietEnd: "09:00",   // 9 AM
  overrideForUrgent: true // Allows critical notifications
}
```

## Analytics & Tracking

### Key Metrics to Track
1. **Delivery Metrics**
   - Email open rates by template type
   - Push notification CTR
   - Time to first open
   - Device/platform breakdown

2. **Engagement Metrics**
   - Response rates by channel
   - Time from notification to response
   - Drop-off points in the flow
   - Channel preference patterns

3. **Business Metrics**
   - Availability check → Response conversion
   - Response → Selection conversion
   - Channel ROI analysis
   - User lifetime value by notification engagement

### OneSignal Tags for Segmentation
```javascript
OneSignal.sendTags({
  user_type: "director", // director/photographer/editor/creator
  experience_level: "senior",
  location: "los-angeles",
  day_rate_range: "1000-2000",
  last_project_date: "2024-12-15",
  total_projects: 15,
  response_rate: 0.85,
  preferred_channel: "push"
});
```

## Implementation Priority

### Phase 1 (Week 1-2)
1. Availability check emails
2. Basic push notifications
3. Response confirmations
4. Admin notifications

### Phase 2 (Week 3-4)
1. Automated reminders
2. Shortlist notifications
3. Selection announcements
4. Basic analytics

### Phase 3 (Week 5-6)
1. SMS integration
2. Advanced segmentation
3. A/B testing framework
4. Full analytics dashboard

### Phase 4 (Week 7-8)
1. Contract integration
2. Calendar integrations
3. Preference center
4. Advanced automation rules