# OneSignal Email Opt-in and Opt-out Process Documentation
## Distinkt.co Platform Implementation

**Document Created:** January 29, 2025  
**Platform:** Distinkt.co Creative Talent Matching Platform  
**Email Service Provider:** OneSignal  

---

## Table of Contents
1. [Opt-in Process Overview](#opt-in-process-overview)
2. [Account Registration Email Consent](#account-registration-email-consent)
3. [Newsletter Subscription Process](#newsletter-subscription-process)
4. [Preference Management](#preference-management)
5. [Opt-out Process Overview](#opt-out-process-overview)
6. [Unsubscribe Methods](#unsubscribe-methods)
7. [Technical Implementation](#technical-implementation)
8. [Compliance Documentation](#compliance-documentation)

---

## Opt-in Process Overview

### 1. Account Registration Email Consent

**Step 1: Account Creation Page**
- User navigates to registration page (/register)
- Email consent checkbox is presented as **unchecked by default**
- Clear labeling: "I would like to receive marketing emails about opportunities, platform updates, and industry insights"
- Checkbox must be actively selected by user (explicit opt-in)

**Visual Elements:**
```
┌─────────────────────────────────────────────────────────┐
│ Create Your Account                                     │
│                                                         │
│ Name: [________________]                                │
│ Email: [________________]                               │
│ Password: [________________]                            │
│                                                         │
│ ☐ I would like to receive marketing emails about       │
│   opportunities, platform updates, and industry        │
│   insights from Distinkt.co                            │
│                                                         │
│ [Create Account]                                        │
└─────────────────────────────────────────────────────────┘
```

**Step 2: Consent Processing**
- If checkbox is checked: User automatically added to appropriate OneSignal lists
- Consent timestamp and IP address recorded for compliance
- Welcome email sent immediately upon registration (transactional)
- User directed to role-specific dashboard

**Step 3: Welcome Email Delivery**
- Automated welcome email sent via OneSignal (transactional - sent to all users)
- Email contains role-specific dashboard link
- Includes preference management link for those who opted in
- Clear unsubscribe option provided for marketing recipients

### 2. Newsletter Subscription Process

**Step 1: Newsletter Sign-up (Double Opt-in)**
- User enters email address on newsletter form
- Initial subscription request submitted

**Step 2: Confirmation Email**
- OneSignal sends confirmation email immediately
- Subject: "Please confirm your newsletter subscription"
- Contains unique confirmation link
- Link expires after 24 hours for security

**Step 3: Subscription Confirmation**
- User clicks confirmation link
- Subscription activated in OneSignal
- User added to newsletter list
- Confirmation page displayed

**Visual Confirmation Flow:**
```
Enter Email → Confirmation Email → Click Link → Subscription Active
    ↓              ↓                   ↓            ↓
[email@example]   "Confirm your     [Confirm]    "Welcome! You're
                  subscription"                   subscribed"
```

### 3. Preference Management

**Access Methods:**
- Link in every marketing email footer
- Account settings page (/account/preferences)
- Direct preference center URL

**Available Options:**
- Communication frequency (Weekly, Bi-weekly, Monthly)
- Content types (Opportunities, Platform News, Industry Insights)
- Pause emails temporarily (30-day increments)
- Complete unsubscribe

**Visual Preference Center:**
```
┌─────────────────────────────────────────────────────────┐
│ Email Preferences                                       │
│                                                         │
│ Communication Frequency:                                │
│ ○ Weekly    ○ Bi-weekly    ● Monthly                   │
│                                                         │
│ Content Types:                                          │
│ ☑ Job Opportunities                                    │
│ ☑ Platform Updates                                     │
│ ☐ Industry Insights                                    │
│                                                         │
│ ☐ Pause all emails for 30 days                        │
│                                                         │
│ [Save Preferences]  [Unsubscribe from All]            │
└─────────────────────────────────────────────────────────┘
```

---

## Opt-out Process Overview

### 1. One-Click Unsubscribe (Primary Method)

**Step 1: Email Footer Link**
- Every marketing email contains unsubscribe link
- Link positioned prominently in footer
- Text: "Unsubscribe | Update Preferences"

**Step 2: Immediate Processing**
- Click triggers instant unsubscribe in OneSignal
- No additional confirmation required
- User redirected to confirmation page

**Step 3: Unsubscribe Confirmation**
- Page confirms successful unsubscribe
- Option to update preferences instead
- Email suppression list updated permanently

**Visual Unsubscribe Flow:**
```
Email Footer → Click Unsubscribe → Immediate Removal → Confirmation Page
     ↓              ↓                    ↓               ↓
"Unsubscribe"   [Process]          [Removed from     "Successfully
                                    all lists]        unsubscribed"
```

### 2. Account Settings Method

**Step 1: Dashboard Navigation**
- User logs into account dashboard
- Navigates to Account Settings
- Selects Email Preferences tab

**Step 2: Preference Modification**
- User can modify individual preferences
- Complete unsubscribe option available
- Changes saved immediately

**Step 3: Confirmation**
- Settings updated in real-time
- OneSignal lists synchronized
- Confirmation message displayed

### 3. Email Support Method

**Step 1: Email Request**
- User emails privacy@distinkt.co
- Subject line: "Email Unsubscribe Request"
- Must include registered email address

**Step 2: Manual Processing**
- Support team processes within 48 hours
- User removed from all marketing lists
- Confirmation email sent

**Step 3: Verification**
- User receives unsubscribe confirmation
- Account notes updated
- Preference recorded permanently

---

## Technical Implementation

### OneSignal Integration Points

**1. User Registration Flow**
```javascript
// Account creation with email consent
if (emailConsent) {
  await oneSignalService.addToLists(userEmail, {
    lists: ['sitewide', `role-${userRole}`, 'new-users'],
    consent: {
      timestamp: new Date(),
      ipAddress: req.ip,
      method: 'registration_checkbox'
    }
  });
}
```

**2. Unsubscribe Processing**
```javascript
// One-click unsubscribe
app.get('/unsubscribe/:token', async (req, res) => {
  const email = await decodeUnsubscribeToken(req.params.token);
  await oneSignalService.removeFromAllLists(email);
  await addToSuppressionList(email);
  res.render('unsubscribe-success');
});
```

### Database Consent Tracking

**Consent Records Table:**
- User ID
- Email address
- Consent type (registration, newsletter, preferences)
- Consent timestamp
- IP address
- Method (checkbox, double-optin, etc.)
- Status (active, revoked)

### OneSignal List Management

**Marketing Email Lists:**
- `sitewide` - All users who consented to marketing
- `role-talent` - Talent-specific opportunities
- `role-client` - Client-focused updates
- `newsletter` - Newsletter subscribers
- `new-users` - Marketing onboarding sequence (opted-in users only)

**Transactional Email Categories (No opt-in required):**
- Account verification
- Password resets
- Payment confirmations
- Security alerts
- Service updates

**Note:** The platform supports granular role-based segmentation (creators, photographers, directors, editors) for more targeted communications within the Talent category.

---

## Compliance Documentation

### GDPR Compliance Elements

**1. Explicit Consent**
- Unchecked checkboxes by default
- Clear, specific consent language
- Separate consent for different purposes
- Easy withdrawal mechanisms

**2. Consent Records**
- Detailed consent logging
- Proof of opt-in methods
- Timestamp and IP tracking
- Audit trail maintenance

**3. Data Subject Rights**
- Access to consent history
- Right to withdraw consent
- Data portability options
- Deletion capabilities

### CAN-SPAM Compliance

**1. Clear Identification**
- Sender clearly identified in emails
- Physical address included
- Subject lines not misleading

**2. Easy Unsubscribe**
- Prominent unsubscribe link
- One-click removal process
- 10-day processing maximum (we process immediately)
- No fees for unsubscribing

### CASL Compliance (Canada)

**1. Express Consent**
- Explicit opt-in required
- Clear purpose statement
- Contact information provided
- Unsubscribe mechanism

**2. Implied Consent Limitations**
- Business relationship basis
- Limited timeframes
- Clear unsubscribe options

---

## Screenshot Documentation Requirements

### Required Visual Documentation

**1. Registration Page Screenshots**
- Account creation form with email consent checkbox
- Checkbox in unchecked default state
- Clear consent language visible
- Mobile and desktop views

**2. Email Template Screenshots**
- Welcome email with preference links
- Marketing email with unsubscribe footer
- Confirmation email for newsletter signup
- Unsubscribe confirmation email

**3. Preference Center Screenshots**
- Email preference management interface
- Granular control options
- Save/update confirmation
- Mobile responsive view

**4. Unsubscribe Process Screenshots**
- Unsubscribe confirmation page
- "Successfully unsubscribed" message
- Option to update preferences instead
- Error handling pages

### Screenshot Specifications

**Technical Requirements:**
- Resolution: Minimum 1920x1080 for desktop
- Mobile: 375x667 (iPhone) and 414x896 (iPhone Plus)
- Format: PNG with transparent backgrounds where applicable
- Annotations: Red arrows/circles highlighting key elements
- Text: All text must be clearly readable

**Content Requirements:**
- Real interface elements (no mockups)
- Actual email templates from OneSignal
- Live preference center functionality
- Authentic unsubscribe workflows

---

## Verification Checklist

### Pre-Submission Verification

**Technical Testing:**
- [ ] Registration email consent checkbox functions
- [ ] OneSignal lists updated on registration
- [ ] Welcome emails delivered successfully
- [ ] Newsletter double opt-in workflow tested
- [ ] Preference center saves changes correctly
- [ ] One-click unsubscribe works immediately
- [ ] Suppression list prevents re-addition
- [ ] Mobile responsive design verified

**Compliance Testing:**
- [ ] Default checkboxes are unchecked
- [ ] Consent timestamps recorded accurately
- [ ] Unsubscribe processes within required timeframes
- [ ] All required legal text included in emails
- [ ] GDPR consent withdrawal options available
- [ ] Database consent records complete

**Documentation Completeness:**
- [ ] All screenshots captured and annotated
- [ ] Process flows documented step-by-step
- [ ] Technical implementation details included
- [ ] Compliance elements clearly explained
- [ ] Contact information for support provided

---

## Contact Information

**For Technical Questions:**
- Email: support@distinkt.co
- Subject: "OneSignal Integration Support"

**For Privacy/Compliance Questions:**
- Email: privacy@distinkt.co
- Subject: "Email Consent Documentation"

**For OneSignal Account Management:**
- Email: admin@distinkt.co
- Subject: "OneSignal Account Access"

---

*This documentation satisfies OneSignal's requirements for detailed opt-in/opt-out process explanation and provides the foundation for screenshot creation and submission to OneSignal support for email sending activation.*