# OneSignal Content Templates & Implementation Details

## Detailed Communication Templates

### 1. Availability Check Communications

#### 1.1 Initial Availability Check Email
```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>New Project Opportunity</title>
    <style>
        .email-container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
        .header { background: #1a1a1a; color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; background: #f5f5f5; }
        .project-details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .cta-button { 
            display: inline-block; 
            padding: 15px 30px; 
            background: #ff6b6b; 
            color: white; 
            text-decoration: none; 
            border-radius: 5px;
            font-weight: bold;
        }
        .detail-row { padding: 10px 0; border-bottom: 1px solid #eee; }
        .label { font-weight: bold; color: #666; }
        .value { color: #333; }
    </style>
</head>
<body>
    <div class="email-container">
        <div class="header">
            <h1>You've Been Matched! 🎬</h1>
            <p>A new project opportunity awaits</p>
        </div>
        
        <div class="content">
            <p>Hi {{talent.firstName}},</p>
            
            <p>Great news! Based on your portfolio and expertise, you've been matched with an exciting project that we think would be perfect for you.</p>
            
            <div class="project-details">
                <h2>{{project.title}}</h2>
                
                <div class="detail-row">
                    <span class="label">Client:</span>
                    <span class="value">{{client.company}}</span>
                </div>
                
                <div class="detail-row">
                    <span class="label">Project Type:</span>
                    <span class="value">{{project.type}}</span>
                </div>
                
                <div class="detail-row">
                    <span class="label">Shoot Dates:</span>
                    <span class="value">{{project.shootDates}}</span>
                </div>
                
                <div class="detail-row">
                    <span class="label">Location:</span>
                    <span class="value">{{project.location}}</span>
                </div>
                
                <div class="detail-row">
                    <span class="label">Your Net Rate:</span>
                    <span class="value">${{talent.netRate}}/day</span>
                    <small>(This is your payment after our 10% platform fee)</small>
                </div>
                
                <div class="detail-row">
                    <span class="label">Work Authorization Required:</span>
                    <span class="value">{{project.workAuthRequirements}}</span>
                </div>
            </div>
            
            <h3>Project Brief</h3>
            <p>{{project.brief}}</p>
            
            <h3>Why You're a Great Match</h3>
            <p>{{match.reasoning}}</p>
            
            <p style="text-align: center; margin: 30px 0;">
                <a href="{{responseFormUrl}}" class="cta-button">
                    View Details & Confirm Availability
                </a>
            </p>
            
            <p style="color: #666; font-size: 14px;">
                ⏰ Please respond within {{responseDeadlineHours}} hours (by {{responseDeadline}})
            </p>
        </div>
    </div>
</body>
</html>
```

#### 1.2 Push Notification Sequence
```javascript
// Initial notification
{
  app_id: ONESIGNAL_APP_ID,
  include_external_user_ids: [talentUserId],
  headings: {
    "en": "New Project Match! 🎬"
  },
  contents: {
    "en": `${clientCompany} wants you for "${projectTitle}"`
  },
  subtitle: {
    "en": `$${netRate}/day • ${location}`
  },
  url: responseFormUrl,
  web_url: responseFormUrl,
  app_url: `distinkt://project/${projectId}`,
  
  // Rich media
  chrome_web_image: projectHeroImage,
  firefox_icon: projectHeroImage,
  
  // Action buttons
  web_buttons: [
    {
      "id": "view-details",
      "text": "View Details",
      "url": responseFormUrl
    },
    {
      "id": "quick-available",
      "text": "I'm Available",
      "url": `${apiUrl}/availability/quick-confirm/${checkId}`
    }
  ],
  
  // Delivery options
  priority: 10,
  ttl: 259200, // 3 days
  
  // Tracking
  data: {
    "type": "availability_check",
    "project_id": projectId,
    "check_id": checkId,
    "talent_id": talentId
  }
}
```

### 2. Response & Status Updates

#### 2.1 Response Confirmation (Talent)
```javascript
// Email confirmation
{
  email_subject: "Response Recorded: {{project.title}} ✅",
  email_body: `
    <h2>Thank you for your response!</h2>
    <p>We've recorded your {{response.status}} for {{project.title}}.</p>
    
    {{#if response.interested}}
    <h3>What Happens Next?</h3>
    <ol>
      <li>The client will review all responses (typically 24-48 hours)</li>
      <li>If shortlisted, you may be asked to submit a treatment</li>
      <li>Final selection usually happens within 5-7 days</li>
    </ol>
    <p>We'll notify you as soon as there's an update!</p>
    {{else}}
    <p>Thank you for letting us know. We'll keep you in mind for future opportunities that better match your availability.</p>
    {{/if}}
  `
}
```

#### 2.2 Admin Alert (Real-time)
```javascript
// Slack + OneSignal notification
{
  headings: {"en": "New Response 📥"},
  contents: {"en": `${talentName} is ${status} for "${projectTitle}"`},
  
  // Admin segment
  included_segments: ["Project Managers", "Account Managers"],
  filters: [
    {"field": "tag", "key": "manages_project", "relation": "=", "value": projectId}
  ],
  
  // Deep link to response
  url: `${adminUrl}/projects/${projectId}/responses/${checkId}`,
  
  // High priority for admins
  priority: 10,
  android_led_color: "00FF00", // Green for positive response
  ios_sound: "notification.wav"
}
```

### 3. Shortlist Communications

#### 3.1 Client Shortlist Notification
```html
Subject: Your Talent Shortlist is Ready | {{project.title}}

<div class="shortlist-summary">
  <h2>{{availableCount}} Talented Professionals Are Interested!</h2>
  
  <div class="stats-grid">
    <div class="stat">
      <span class="number">{{stats.totalResponded}}</span>
      <span class="label">Total Responses</span>
    </div>
    <div class="stat">
      <span class="number">{{stats.interestedCount}}</span>
      <span class="label">Available & Interested</span>
    </div>
    <div class="stat">
      <span class="number">{{stats.avgResponseTime}}h</span>
      <span class="label">Avg Response Time</span>
    </div>
  </div>
  
  <h3>Top Matches</h3>
  {{#each topMatches}}
  <div class="talent-preview">
    <img src="{{this.avatar}}" alt="{{this.name}}">
    <div class="talent-info">
      <h4>{{this.name}}</h4>
      <p>{{this.tagline}}</p>
      <div class="match-score">{{this.matchScore}}% Match</div>
    </div>
  </div>
  {{/each}}
  
  <a href="{{shortlistUrl}}" class="cta-button">
    View Complete Shortlist
  </a>
</div>
```

### 4. Selection Notifications

#### 4.1 Selection Winner
```javascript
// Multi-channel notification for selected talent
{
  // Email
  email_subject: "🎉 Congratulations! You've Been Selected for {{project.title}}",
  email_from_name: "Distinkt Success Team",
  
  // Push
  headings: {"en": "🎉 You're Selected!"},
  contents: {"en": "Congratulations! You've been chosen for {{project.title}}"},
  
  // SMS (if enabled)
  sms_body: "Congrats! You're selected for {{project.title}}. Check email for next steps.",
  
  // Rich content
  big_picture: projectHeroImage,
  chrome_web_image: celebrationGraphic,
  
  // Calendar integration
  attachments: {
    data: icsCalendarFile,
    filename: "project_kickoff.ics"
  },
  
  // Next steps
  email_body: `
    <div class="celebration-header">
      <h1>🎉 Congratulations {{talent.firstName}}!</h1>
      <p>You've been selected for {{project.title}}</p>
    </div>
    
    <h3>Next Steps:</h3>
    <ol>
      <li>Contract will be sent within 24 hours via BoldSign</li>
      <li>Kickoff call scheduled for {{kickoffDate}}</li>
      <li>First day of shooting: {{firstShootDate}}</li>
    </ol>
    
    <div class="important-details">
      <h4>Confirmed Details:</h4>
      <ul>
        <li>Rate: ${{confirmedRate}}/day</li>
        <li>Duration: {{projectDuration}}</li>
        <li>Location: {{projectLocation}}</li>
      </ul>
    </div>
    
    <p>Your project manager {{pm.name}} will reach out shortly with additional details.</p>
  `
}
```

#### 4.2 Non-Selection (Thoughtful)
```javascript
{
  email_subject: "Update on {{project.title}}",
  email_body: `
    <p>Hi {{talent.firstName}},</p>
    
    <p>Thank you for your interest in {{project.title}} and for taking the time to respond to our availability check.</p>
    
    <p>After careful consideration, the client has decided to move forward with another creative professional for this particular project. This decision was incredibly difficult given the high caliber of talent that expressed interest.</p>
    
    {{#if feedback}}
    <p><strong>Client Feedback:</strong> {{feedback}}</p>
    {{/if}}
    
    <p>We were impressed by your portfolio and would love to keep you in mind for future opportunities. In fact, we have several similar projects coming up that might be an even better fit.</p>
    
    <div class="cta-section">
      <a href="{{profileUpdateUrl}}" class="button">Update Your Availability</a>
      <a href="{{upcomingProjectsUrl}}" class="button secondary">View Upcoming Projects</a>
    </div>
    
    <p>Thank you for being part of the Distinkt community.</p>
  `,
  
  // Gentle push notification
  headings: {"en": "Project Update"},
  contents: {"en": "Thanks for your interest in {{project.title}}. New opportunities coming soon!"},
  
  // No SMS for non-selection
}
```

### 5. Reminder Sequences

#### 5.1 Smart Reminder Logic
```javascript
class ReminderService {
  async sendAvailabilityReminder(checkId, reminderNumber) {
    const check = await getAvailabilityCheck(checkId);
    
    // Skip if already responded
    if (check.status !== 'pending') return;
    
    // Calculate urgency
    const hoursRemaining = getHoursUntilDeadline(check.responseDeadline);
    const urgencyLevel = hoursRemaining < 24 ? 'high' : 'medium';
    
    // Select template based on reminder number and urgency
    const template = getReminderTemplate(reminderNumber, urgencyLevel);
    
    // Send via OneSignal
    await OneSignal.createNotification({
      include_external_user_ids: [check.talentUserId],
      
      // Dynamic content based on urgency
      headings: {"en": template.heading},
      contents: {"en": template.content},
      
      // Visual urgency indicators
      android_accent_color: urgencyLevel === 'high' ? 'FF5722' : 'FF9800',
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
      
      // Delivery
      priority: urgencyLevel === 'high' ? 10 : 8,
      ttl: hoursRemaining * 3600,
      
      // Quick actions
      web_buttons: [
        {
          "id": "respond-now",
          "text": "Respond Now",
          "url": check.responseFormUrl
        },
        {
          "id": "not-interested",
          "text": "Pass on This",
          "url": `${apiUrl}/quick-decline/${checkId}`
        }
      ]
    });
    
    // Update reminder count
    await updateReminderCount(checkId, reminderNumber);
  }
}

// Reminder templates
const reminderTemplates = {
  1: {
    medium: {
      heading: "Reminder: Project Response Needed 📋",
      content: "You have {{hours}} hours left to respond to {{project}}"
    },
    high: {
      heading: "⏰ Response Needed Soon",
      content: "Less than 24 hours to respond to {{project}}"
    }
  },
  2: {
    medium: {
      heading: "Final Reminder 🔔",
      content: "Last chance to express interest in {{project}}"
    },
    high: {
      heading: "🚨 Deadline Approaching",
      content: "Only {{hours}} hours left for {{project}}"
    }
  }
};
```

### 6. Admin Dashboard Notifications

#### 6.1 Real-time Status Board
```javascript
// WebSocket + OneSignal for admin dashboard
{
  // Project status change
  event: "project.responses.updated",
  data: {
    projectId: projectId,
    metrics: {
      sent: 25,
      responded: 18,
      interested: 15,
      declined: 3,
      pending: 7,
      responseRate: "72%"
    }
  },
  
  // OneSignal notification for key milestones
  notifications: [
    {
      trigger: "response_rate > 50%",
      message: "Great engagement! {{project}} has 50%+ response rate"
    },
    {
      trigger: "all_responded",
      message: "All talent have responded to {{project}}. Ready for shortlist!"
    },
    {
      trigger: "deadline_approaching && pending > 0",
      message: "{{pending}} talents haven't responded to {{project}} (deadline in {{hours}}h)"
    }
  ]
}
```

## Implementation Architecture

### OneSignal Service Layer
```javascript
// services/oneSignalService.js
import OneSignal from '@onesignal/node-onesignal';

class OneSignalService {
  constructor() {
    const configuration = OneSignal.createConfiguration({
      appKey: process.env.ONESIGNAL_APP_KEY,
      restApiKey: process.env.ONESIGNAL_REST_API_KEY,
    });
    
    this.client = new OneSignal.DefaultApi(configuration);
    this.appId = process.env.ONESIGNAL_APP_ID;
  }
  
  async sendAvailabilityCheck(check, template) {
    // Prepare notification
    const notification = new OneSignal.Notification();
    notification.app_id = this.appId;
    
    // Target specific user
    notification.include_external_user_ids = [check.talentUserId.toString()];
    
    // Email settings
    notification.email_subject = this.parseTemplate(template.email.subject, check);
    notification.email_body = this.parseTemplate(template.email.body, check);
    notification.email_from_name = "Distinkt Projects";
    notification.email_from_address = "projects@distinkt.co";
    
    // Push settings
    notification.headings = {"en": this.parseTemplate(template.push.heading, check)};
    notification.contents = {"en": this.parseTemplate(template.push.content, check)};
    notification.url = check.responseFormUrl;
    
    // Delivery settings
    notification.delayed_option = "timezone";
    notification.delivery_time_of_day = "10:00AM";
    notification.ttl = 259200; // 3 days
    notification.priority = 10;
    
    // Send notification
    const response = await this.client.createNotification(notification);
    
    // Log delivery
    await this.logNotification(check.id, response.id, 'availability_check');
    
    return response;
  }
  
  parseTemplate(template, data) {
    return template.replace(/{{([^}]+)}}/g, (match, key) => {
      return _.get(data, key, match);
    });
  }
  
  async logNotification(checkId, notificationId, type) {
    await db.insert(notificationLogs).values({
      checkId,
      notificationId,
      type,
      sentAt: new Date(),
      status: 'sent'
    });
  }
}

export const oneSignalService = new OneSignalService();
```

### Integration Points
```javascript
// In your availability check service
async function sendAvailabilityChecks(projectId, talentList) {
  const checks = await createAvailabilityChecks(projectId, talentList);
  
  // Send notifications via OneSignal
  const results = await Promise.all(
    checks.map(check => 
      oneSignalService.sendAvailabilityCheck(check, templates.availabilityCheck)
    )
  );
  
  // Update check status
  await markChecksSent(checks.map(c => c.id));
  
  // Notify admins
  await notifyAdmins({
    type: 'availability_checks_sent',
    projectId,
    count: checks.length
  });
  
  return results;
}
```