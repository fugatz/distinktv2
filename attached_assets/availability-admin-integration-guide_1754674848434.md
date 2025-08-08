# Availability Check Admin Dashboard Integration Guide

## Overview

This guide covers the implementation of a comprehensive admin dashboard for managing availability checks with full OneSignal integration.

## Features Implemented

### 1. **Dashboard Overview**
- Real-time statistics (sent, opened, clicked, responded)
- Response funnel visualization
- Recent activity feed
- Campaign performance metrics

### 2. **Availability Checks Management**
- View all checks with status
- Bulk actions (resend, cancel, reset)
- Individual check details
- Filter by status (no response, interested, not interested)
- Email tracking status

### 3. **Analytics & Insights**
- Response rate analysis
- Decline reason breakdown
- Response time distribution
- Rate acceptance analysis
- Location and legal issue tracking

### 4. **Email Performance**
- Email funnel metrics
- Sequence performance by step
- OneSignal integration status
- Open and click tracking

### 5. **Configuration Management**
- Customizable response deadlines
- Email reminder settings
- Rate display options
- Tracking preferences
- Requirement toggles

## File Structure

```
app/
├── admin/
│   └── projects/
│       └── [projectId]/
│           └── availability/
│               └── page.tsx          # Main admin page
├── api/
│   └── admin/
│       ├── projects/
│       │   └── [projectId]/
│       │       ├── availability-dashboard/
│       │       │   └── route.ts     # Dashboard data endpoint
│       │       ├── available-talent/
│       │       │   └── route.ts     # Get unchecked talent
│       │       └── availability-config/
│       │           └── route.ts     # Config management
│       └── availability-checks/
│           └── bulk-action/
│               └── route.ts         # Bulk operations
components/
└── admin/
    └── AvailabilityCheckDashboard.tsx  # Dashboard component
```

## Installation Steps

### 1. Add Dashboard Component

Copy the `AvailabilityCheckDashboard` component to your components directory:
```bash
# Create directory if needed
mkdir -p components/admin

# Copy the dashboard component from the artifact
```

### 2. Create API Endpoints

Create all the API endpoints from the artifacts:
- Dashboard data endpoint
- Available talent endpoint
- Bulk action endpoint
- Configuration endpoint

### 3. Create Admin Page

Create the admin page at:
```
app/admin/projects/[projectId]/availability/page.tsx
```

### 4. Update Navigation

Add a link to the availability dashboard from your project admin page:

```tsx
// In your project admin page
<Link 
  href={`/admin/projects/${projectId}/availability`}
  className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
>
  <Users className="w-4 h-4 mr-2" />
  Manage Availability Checks
</Link>
```

## Usage Guide

### Accessing the Dashboard

1. Navigate to `/admin/projects/[projectId]/availability`
2. You must be logged in as an admin user

### Sending New Availability Checks

1. Click "Send New Checks" button
2. Select talent from the modal
3. Click "Send X Checks" to send emails via OneSignal

### Managing Existing Checks

1. Use filters to view specific check statuses
2. Select multiple checks for bulk actions
3. Click on individual checks for details

### Monitoring Performance

1. **Overview Tab**: Quick stats and funnel visualization
2. **Analytics Tab**: Detailed breakdowns and insights
3. **Email Performance Tab**: Email-specific metrics
4. **Configuration Tab**: Adjust settings as needed

## Key Features Explained

### Response Funnel
Shows the progression from emails sent → opened → clicked → responded → interested

### Decline Reason Analysis
Visualizes why talent declined opportunities:
- Location constraints
- Rate concerns
- Timing conflicts
- Legal/work authorization issues
- Already booked
- Project fit
- Other reasons

### Email Sequence Performance
Tracks performance of each email in the sequence:
- Initial email
- 24-hour follow-up
- 48-hour final notice

### Bulk Actions
- **Resend**: Re-send emails to selected talent
- **Cancel**: Cancel pending checks
- **Reset**: Reset checks to allow re-sending

## Configuration Options

### Email Settings
- `responseDeadlineHours`: Time limit for responses (default: 72)
- `sendReminderAfterHours`: When to send first reminder (default: 24)
- `maxReminders`: Maximum number of reminders (default: 2)

### Display Settings
- `showNetRate`: Show talent's net payment
- `showGrossRate`: Show client's gross payment
- `showRateComparison`: Compare to talent's standard rate

### Requirements
- `requireLocationConfirmation`: Talent must confirm location
- `requireLegalConfirmation`: Talent must confirm work authorization
- `requireRateConfirmation`: Talent must accept proposed rate

### Tracking
- `trackEmailOpens`: Enable open tracking
- `trackEmailClicks`: Enable click tracking
- `generateAnalyticsReport`: Generate analytics reports

## Troubleshooting

### Dashboard Not Loading
- Check admin authentication
- Verify project ID exists
- Check console for API errors

### Emails Not Sending
- Verify OneSignal integration
- Check talent email addresses
- Review OneSignal logs

### Analytics Not Updating
- Analytics cache updates hourly
- Use refresh button for immediate update
- Check for JavaScript errors

## API Reference

### Get Dashboard Data
```
GET /api/admin/projects/{projectId}/availability-dashboard
```

### Get Available Talent
```
GET /api/admin/projects/{projectId}/available-talent
```

### Bulk Actions
```
POST /api/admin/availability-checks/bulk-action
Body: { checkIds: number[], action: 'resend' | 'cancel' | 'reset' }
```

### Update Configuration
```
PUT /api/admin/projects/{projectId}/availability-config
Body: { ...configuration options }
```

## Security Considerations

- All endpoints require admin authentication
- Project access is verified
- Bulk actions are logged
- Sensitive data (emails, rates) are protected

## Future Enhancements

1. **Export Functionality**
   - CSV export of all checks
   - PDF reports generation

2. **Advanced Filtering**
   - Date range filters
   - Multi-criteria search
   - Saved filter presets

3. **Automation Rules**
   - Auto-cancel after X days
   - Auto-remind based on rules
   - Smart follow-up timing

4. **Template Management**
   - Custom email templates
   - A/B testing templates
   - Template performance tracking

5. **Integration Expansion**
   - Slack notifications
   - Calendar integration
   - CRM sync