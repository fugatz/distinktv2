# Admin Notifications System for OneSignal

## Overview
Admin notifications are critical for maintaining operational efficiency and ensuring timely responses to talent availability. This system provides real-time alerts, aggregated summaries, and actionable insights for project managers and administrators.

## Admin Notification Categories

### 1. Real-Time Alerts

#### 1.1 Talent Response Notifications
```javascript
class AdminNotificationService {
  async notifyTalentResponse(availabilityCheck) {
    const { project, talent, response } = availabilityCheck;
    
    // Determine notification priority
    const priority = this.calculateResponsePriority(response);
    
    // Get relevant admins
    const admins = await this.getProjectAdmins(project.id);
    
    // Create rich notification
    const notification = {
      app_id: process.env.ONESIGNAL_APP_ID,
      include_external_user_ids: admins.map(a => a.userId.toString()),
      
      // Dynamic content based on response
      headings: {
        "en": this.getResponseHeading(response, talent)
      },
      contents: {
        "en": this.getResponseContent(response, talent, project)
      },
      
      // Rich media
      chrome_web_image: talent.avatarUrl,
      firefox_icon: project.thumbnailUrl,
      
      // Deep linking
      url: `${process.env.ADMIN_URL}/projects/${project.id}/responses/${availabilityCheck.id}`,
      
      // Priority handling
      priority: priority.value,
      ttl: priority.ttl,
      
      // Action buttons for quick actions
      web_buttons: this.getAdminActionButtons(response, availabilityCheck),
      
      // Categorization
      data: {
        type: 'talent_response',
        projectId: project.id,
        talentId: talent.id,
        responseType: response.status,
        isHighValue: talent.tier === 'premium'
      },
      
      // Visual indicators
      android_led_color: this.getStatusColor(response.status),
      ios_sound: priority.sound
    };
    
    // Send notification
    const result = await oneSignal.createNotification(notification);
    
    // Log admin notification
    await this.logAdminNotification(result, availabilityCheck);
    
    return result;
  }
  
  calculateResponsePriority(response) {
    if (response.status === 'interested' && response.talentTier === 'premium') {
      return { value: 10, ttl: 86400, sound: 'success.wav' };
    }
    if (response.status === 'interested') {
      return { value: 8, ttl: 86400, sound: 'default' };
    }
    if (response.status === 'declined') {
      return { value: 6, ttl: 43200, sound: 'subtle.wav' };
    }
    return { value: 5, ttl: 43200, sound: 'default' };
  }
  
  getAdminActionButtons(response, check) {
    if (response.status === 'interested') {
      return [
        {
          id: 'view-portfolio',
          text: 'View Portfolio',
          url: `${process.env.ADMIN_URL}/talent/${check.talentId}/portfolio`
        },
        {
          id: 'add-to-shortlist',
          text: 'Add to Shortlist',
          url: `${process.env.ADMIN_URL}/api/shortlist/add/${check.id}`
        }
      ];
    }
    
    return [
      {
        id: 'view-details',
        text: 'View Details',
        url: `${process.env.ADMIN_URL}/projects/${check.projectId}/responses/${check.id}`
      }
    ];
  }
}
```

#### 1.2 Project Milestone Alerts
```javascript
const projectMilestones = {
  // Response rate milestones
  async checkResponseMilestones(projectId) {
    const stats = await this.getProjectResponseStats(projectId);
    
    // 50% response rate achieved
    if (stats.responseRate >= 0.5 && !stats.notified50) {
      await this.sendMilestoneNotification(projectId, {
        type: 'response_rate_50',
        heading: '50% Response Rate Achieved! 📊',
        content: `${stats.responded}/${stats.total} talents have responded to ${stats.projectTitle}`,
        priority: 7
      });
    }
    
    // All responses received
    if (stats.responseRate === 1.0) {
      await this.sendMilestoneNotification(projectId, {
        type: 'all_responses_complete',
        heading: '✅ All Responses Received!',
        content: `All ${stats.total} talents have responded. Ready to create shortlist.`,
        priority: 10,
        actions: ['create-shortlist', 'view-summary']
      });
    }
    
    // High interest rate
    if (stats.interestRate >= 0.8) {
      await this.sendMilestoneNotification(projectId, {
        type: 'high_interest',
        heading: '🔥 High Interest Project!',
        content: `${Math.round(stats.interestRate * 100)}% of talents are interested in ${stats.projectTitle}`,
        priority: 8
      });
    }
  }
};
```

### 2. Aggregated Summaries

#### 2.1 Daily Project Summary
```javascript
class DailySummaryService {
  async sendDailyProjectSummary() {
    const admins = await this.getActiveAdmins();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    for (const admin of admins) {
      const projects = await this.getAdminProjects(admin.id);
      const summary = await this.compileDailySummary(projects, yesterday);
      
      if (summary.hasActivity) {
        await this.sendSummaryNotification(admin, summary);
      }
    }
  }
  
  async compileDailySummary(projects, since) {
    const summary = {
      totalProjects: projects.length,
      activeProjects: 0,
      newResponses: 0,
      pendingResponses: 0,
      projectDetails: [],
      hasActivity: false
    };
    
    for (const project of projects) {
      const stats = await this.getProjectStats(project.id, since);
      
      if (stats.hasActivity) {
        summary.hasActivity = true;
        summary.activeProjects++;
        summary.newResponses += stats.newResponses;
        summary.pendingResponses += stats.pendingResponses;
        
        summary.projectDetails.push({
          projectId: project.id,
          projectTitle: project.title,
          ...stats
        });
      }
    }
    
    return summary;
  }
  
  async sendSummaryNotification(admin, summary) {
    const notification = {
      include_external_user_ids: [admin.userId.toString()],
      
      // Email for summaries
      email_subject: `Daily Summary: ${summary.activeProjects} Active Projects`,
      email_from_name: 'Distinkt Admin',
      email_body: this.generateSummaryEmail(summary),
      
      // Simple push notification
      headings: {"en": "Daily Project Summary 📊"},
      contents: {"en": `${summary.newResponses} new responses across ${summary.activeProjects} projects`},
      
      // Schedule for optimal time
      send_after: this.getOptimalSendTime(admin.timezone, '09:00'),
      
      // Lower priority for summaries
      priority: 5,
      
      // Link to dashboard
      url: `${process.env.ADMIN_URL}/dashboard?date=${new Date().toISOString().split('T')[0]}`
    };
    
    await oneSignal.createNotification(notification);
  }
  
  generateSummaryEmail(summary) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <h2>Daily Project Summary</h2>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; text-align: center;">
            <div>
              <div style="font-size: 32px; font-weight: bold; color: #2196F3;">${summary.activeProjects}</div>
              <div style="color: #666;">Active Projects</div>
            </div>
            <div>
              <div style="font-size: 32px; font-weight: bold; color: #4CAF50;">${summary.newResponses}</div>
              <div style="color: #666;">New Responses</div>
            </div>
            <div>
              <div style="font-size: 32px; font-weight: bold; color: #FF9800;">${summary.pendingResponses}</div>
              <div style="color: #666;">Pending</div>
            </div>
          </div>
        </div>
        
        <h3>Project Details</h3>
        ${summary.projectDetails.map(project => `
          <div style="border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 5px;">
            <h4>${project.projectTitle}</h4>
            <ul>
              <li>New Responses: ${project.newResponses}</li>
              <li>Total Interested: ${project.totalInterested}</li>
              <li>Response Rate: ${Math.round(project.responseRate * 100)}%</li>
              ${project.needsAttention ? '<li style="color: #f44336;">⚠️ Needs Attention</li>' : ''}
            </ul>
            <a href="${process.env.ADMIN_URL}/projects/${project.projectId}" 
               style="color: #2196F3; text-decoration: none;">
              View Project →
            </a>
          </div>
        `).join('')}
        
        <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 14px;">
          <a href="${process.env.ADMIN_URL}/preferences">Manage notification preferences</a>
        </p>
      </div>
    `;
  }
}
```

#### 2.2 Weekly Analytics Report
```javascript
async function sendWeeklyAnalyticsReport() {
  const report = await generateWeeklyReport();
  
  const notification = {
    include_external_user_ids: getAdminUserIds(),
    
    email_subject: 'Weekly Talent Matching Report 📈',
    email_body: `
      <h2>Weekly Performance Report</h2>
      
      <h3>Key Metrics</h3>
      <ul>
        <li>Projects Created: ${report.projectsCreated}</li>
        <li>Availability Checks Sent: ${report.checksSent}</li>
        <li>Average Response Rate: ${report.avgResponseRate}%</li>
        <li>Average Response Time: ${report.avgResponseTime}h</li>
      </ul>
      
      <h3>Top Performing Projects</h3>
      ${report.topProjects.map(p => `
        <div>
          <strong>${p.title}</strong>
          <br>Response Rate: ${p.responseRate}%
          <br>Interest Rate: ${p.interestRate}%
        </div>
      `).join('')}
      
      <h3>Insights</h3>
      <ul>
        ${report.insights.map(insight => `<li>${insight}</li>`).join('')}
      </ul>
      
      <a href="${process.env.ADMIN_URL}/analytics">View Full Analytics</a>
    `,
    
    // Schedule for Monday morning
    send_after: getNextMonday9AM(),
    
    // Include CSV attachment
    attachments: [{
      filename: 'weekly-report.csv',
      content: generateCSVReport(report)
    }]
  };
  
  await oneSignal.createNotification(notification);
}

### 4. Urgent Alerts & Escalations

#### 4.1 Critical Issue Detection
```javascript
class CriticalAlertService {
  async monitorCriticalConditions() {
    // Check for stalled projects
    const stalledProjects = await this.checkStalledProjects();
    for (const project of stalledProjects) {
      await this.sendStalledProjectAlert(project);
    }
    
    // Check for low response rates
    const lowResponseProjects = await this.checkLowResponseRates();
    for (const project of lowResponseProjects) {
      await this.sendLowResponseAlert(project);
    }
    
    // Check approaching deadlines
    const urgentDeadlines = await this.checkApproachingDeadlines();
    for (const deadline of urgentDeadlines) {
      await this.sendDeadlineAlert(deadline);
    }
  }
  
  async sendStalledProjectAlert(project) {
    const admins = await this.getProjectAdmins(project.id);
    const escalationAdmins = await this.getEscalationAdmins();
    
    const notification = {
      include_external_user_ids: [...admins, ...escalationAdmins].map(a => a.toString()),
      
      // Urgent visual indicators
      headings: {"en": "⚠️ Project Stalled - Action Required"},
      contents: {"en": `"${project.title}" has had no responses for ${project.daysSinceLastResponse} days`},
      
      // High priority
      priority: 10,
      
      // Override quiet hours for urgent alerts
      data: { override_quiet_hours: true },
      
      // Multiple channels for urgent alerts
      email_subject: '🚨 Urgent: Project Stalled',
      sms_body: `URGENT: Project "${project.title}" stalled. Check admin dashboard.`,
      
      // Action buttons
      web_buttons: [
        {
          id: 'send-reminders',
          text: 'Send Reminders',
          url: `${process.env.ADMIN_URL}/api/projects/${project.id}/send-reminders`
        },
        {
          id: 'expand-search',
          text: 'Add More Talent',
          url: `${process.env.ADMIN_URL}/projects/${project.id}/expand-search`
        }
      ],
      
      // Visual urgency
      android_accent_color: 'FF5722',
      ios_sound: 'urgent.wav',
      chrome_web_badge: `${process.env.ASSETS_URL}/urgent-badge.png`
    };
    
    await oneSignal.createNotification(notification);
    
    // Log critical alert
    await this.logCriticalAlert('project_stalled', project.id);
  }
  
  async sendDeadlineAlert(deadline) {
    const notification = {
      include_external_user_ids: deadline.adminIds,
      
      headings: {"en": `⏰ Deadline in ${deadline.hoursRemaining}h`},
      contents: {"en": `${deadline.pendingCount} talents haven't responded to "${deadline.projectTitle}"`},
      
      // Escalating priority based on time remaining
      priority: deadline.hoursRemaining < 12 ? 10 : 8,
      
      // Quick actions
      web_buttons: [
        {
          id: 'view-pending',
          text: `View ${deadline.pendingCount} Pending`,
          url: `${process.env.ADMIN_URL}/projects/${deadline.projectId}/pending`
        },
        {
          id: 'send-final-reminder',
          text: 'Send Final Reminder',
          url: `${process.env.ADMIN_URL}/api/projects/${deadline.projectId}/final-reminder`
        }
      ],
      
      // Ensure delivery
      ttl: deadline.hoursRemaining * 3600,
      android_visibility: 1, // Public visibility
      ios_interruption_level: 'time-sensitive'
    };
    
    await oneSignal.createNotification(notification);
  }
}
```

#### 4.2 Escalation Chains
```javascript
class EscalationManager {
  async handleEscalation(issue) {
    const escalationChain = await this.getEscalationChain(issue.type);
    
    for (const [index, level] of escalationChain.entries()) {
      const resolved = await this.notifyEscalationLevel(issue, level, index);
      
      if (resolved) {
        break;
      }
      
      // Wait before escalating to next level
      await this.wait(level.escalationDelay);
    }
  }
  
  async notifyEscalationLevel(issue, level, levelIndex) {
    const recipients = await this.getLevelRecipients(level);
    
    const notification = {
      include_external_user_ids: recipients,
      
      headings: {"en": `${level.prefix} ${issue.title}`},
      contents: {"en": issue.description},
      
      // Escalation metadata
      data: {
        escalation_level: levelIndex,
        issue_id: issue.id,
        issue_type: issue.type,
        created_at: issue.createdAt,
        escalated_at: new Date().toISOString()
      },
      
      // Increasing urgency
      priority: Math.min(10, 7 + levelIndex),
      
      // Level-specific channels
      ...(levelIndex >= 2 && { sms_body: `ESCALATION: ${issue.title}` }),
      
      // Acknowledgment tracking
      web_buttons: [
        {
          id: 'acknowledge',
          text: 'Acknowledge & Handle',
          url: `${process.env.ADMIN_URL}/api/escalations/${issue.id}/acknowledge`
        },
        {
          id: 'escalate',
          text: 'Escalate Further',
          url: `${process.env.ADMIN_URL}/api/escalations/${issue.id}/escalate`
        }
      ]
    };
    
    const result = await oneSignal.createNotification(notification);
    
    // Track notification
    await this.trackEscalation(issue.id, levelIndex, result.id);
    
    // Check if acknowledged within timeout
    return await this.waitForAcknowledgment(issue.id, level.acknowledgmentTimeout);
  }
}
```

### 5. Dashboard Integration

#### 5.1 Real-time Dashboard Updates
```javascript
class AdminDashboardService {
  async initializeDashboard(adminId) {
    // Set up WebSocket connection
    const ws = new WebSocket(`${process.env.WS_URL}/admin/${adminId}`);
    
    // Subscribe to relevant OneSignal events
    await this.subscribeToNotifications(adminId, ws);
    
    // Send initial state
    const dashboardData = await this.getDashboardData(adminId);
    ws.send(JSON.stringify({ type: 'initial_state', data: dashboardData }));
    
    return ws;
  }
  
  async subscribeToNotifications(adminId, ws) {
    // OneSignal webhook handler
    oneSignalWebhooks.on('notification.clicked', async (event) => {
      if (event.userId === adminId.toString()) {
        ws.send(JSON.stringify({
          type: 'notification_clicked',
          data: event
        }));
      }
    });
    
    // Real-time updates
    eventEmitter.on('talent.responded', async (data) => {
      if (await this.isAdminForProject(adminId, data.projectId)) {
        // Update dashboard
        ws.send(JSON.stringify({
          type: 'talent_response',
          data: {
            projectId: data.projectId,
            talentId: data.talentId,
            response: data.response,
            timestamp: new Date().toISOString()
          }
        }));
        
        // Send push notification
        await this.sendResponseNotification(adminId, data);
      }
    });
  }
}
```

#### 5.2 Notification Center
```javascript
class NotificationCenterService {
  async getAdminNotifications(adminId, options = {}) {
    const { page = 1, limit = 20, unreadOnly = false } = options;
    
    const notifications = await db.query.adminNotifications.findMany({
      where: and(
        eq(adminNotifications.adminId, adminId),
        unreadOnly ? eq(adminNotifications.read, false) : undefined
      ),
      orderBy: desc(adminNotifications.createdAt),
      limit,
      offset: (page - 1) * limit,
      with: {
        project: true,
        talent: true
      }
    });
    
    // Group by category
    const grouped = this.groupNotifications(notifications);
    
    // Add OneSignal delivery status
    const withDeliveryStatus = await this.addDeliveryStatus(grouped);
    
    return {
      notifications: withDeliveryStatus,
      unreadCount: await this.getUnreadCount(adminId),
      pagination: {
        page,
        limit,
        total: await this.getTotalCount(adminId)
      }
    };
  }
  
  groupNotifications(notifications) {
    return {
      urgent: notifications.filter(n => n.priority >= 9),
      today: notifications.filter(n => isToday(n.createdAt) && n.priority < 9),
      earlier: notifications.filter(n => !isToday(n.createdAt) && n.priority < 9)
    };
  }
  
  async markAsRead(adminId, notificationIds) {
    await db.update(adminNotifications)
      .set({ read: true, readAt: new Date() })
      .where(and(
        eq(adminNotifications.adminId, adminId),
        inArray(adminNotifications.id, notificationIds)
      ));
    
    // Update OneSignal badge count
    const unreadCount = await this.getUnreadCount(adminId);
    await oneSignal.updateUser(adminId.toString(), {
      badge_count: unreadCount
    });
  }
}
```

### 6. Performance Monitoring

#### 6.1 Notification Analytics
```javascript
class NotificationAnalytics {
  async trackNotificationPerformance() {
    const metrics = {
      delivery: await this.getDeliveryMetrics(),
      engagement: await this.getEngagementMetrics(),
      response: await this.getResponseMetrics()
    };
    
    // Store metrics
    await db.insert(notificationMetrics).values({
      timestamp: new Date(),
      ...metrics
    });
    
    // Alert on anomalies
    if (metrics.delivery.rate < 0.95) {
      await this.alertLowDeliveryRate(metrics.delivery);
    }
    
    if (metrics.engagement.clickRate < 0.2) {
      await this.alertLowEngagement(metrics.engagement);
    }
    
    return metrics;
  }
  
  async getDeliveryMetrics() {
    const sent = await oneSignal.getNotifications({
      app_id: process.env.ONESIGNAL_APP_ID,
      limit: 1000,
      offset: 0
    });
    
    const delivered = sent.filter(n => n.delivered > 0);
    const failed = sent.filter(n => n.failed > 0);
    
    return {
      total: sent.length,
      delivered: delivered.length,
      failed: failed.length,
      rate: delivered.length / sent.length,
      avgDeliveryTime: this.calculateAvgDeliveryTime(delivered)
    };
  }
}
```

## Admin Notification Best Practices

### 1. Notification Hygiene
- Batch similar notifications to prevent spam
- Use appropriate channels based on urgency
- Respect admin quiet hours unless critical
- Provide clear, actionable information

### 2. Channel Selection
- **Push**: Immediate actions, real-time updates
- **Email**: Summaries, reports, non-urgent updates
- **SMS**: Critical alerts, system failures only
- **In-app**: All notifications, persistent record

### 3. Customization Options
- Role-based notification routing
- Project-specific preferences
- Threshold-based alerts
- Custom escalation chains
```

### 3. Alert Configuration

#### 3.1 Admin Preference Management
```javascript
const adminPreferenceSchema = {
  userId: 'number',
  notifications: {
    realTimeAlerts: {
      talentResponses: { enabled: true, channels: ['push', 'email'] },
      projectMilestones: { enabled: true, channels: ['push'] },
      urgentIssues: { enabled: true, channels: ['push', 'email', 'sms'] },
      systemAlerts: { enabled: true, channels: ['email'] }
    },
    summaries: {
      dailySummary: { enabled: true, time: '09:00', timezone: 'America/Los_Angeles' },
      weeklyReport: { enabled: true, dayOfWeek: 'monday', time: '09:00' },
      monthlyAnalytics: { enabled: false }
    },
    thresholds: {
      lowResponseRate: { enabled: true, threshold: 0.3 },
      highDeclineRate: { enabled: true, threshold: 0.5 },
      approachingDeadline: { enabled: true, hoursBeforeDeadline: 24 },
      stalledProject: { enabled: true, daysWithoutActivity: 3 }
    }
  },
  quietHours: {
    enabled: true,
    start: '22:00',
    end: '08:00',
    timezone: 'America/Los_Angeles',
    overrideForUrgent: true
  }
};

class AdminPreferenceManager {
  async updatePreferences(adminId, preferences) {
    // Validate preferences
    const validated = this.validatePreferences(preferences);
    
    // Update in database
    await db.upsert(adminNotificationPreferences)
      .values({ adminId, ...validated })
      .onConflictUpdate(['adminId']);
    
    // Update OneSignal tags
    await this.updateOneSignalTags(adminId, validated);
    
    return validated;
  }
  
  async updateOneSignalTags(adminId, preferences) {
    const tags = {
      admin_role: 'project_manager',
      daily_summary: preferences.notifications.summaries.dailySummary.enabled,
      weekly_report: preferences.notifications.summaries.weeklyReport.enabled,
      urgent_alerts: preferences.notifications.realTimeAlerts.urgentIssues.enabled,
      quiet_hours: preferences.quietHours.enabled,
      timezone: preferences.quietHours.timezone
    };
    
    await oneSignal.updateUser(adminId.toString(), { tags });
  }
}