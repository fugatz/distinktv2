# OneSignal Screenshot Capture Guide
## Required Visual Documentation for Email Activation

**Document Created:** July 31, 2025  
**Purpose:** Guide for capturing required screenshots to submit to OneSignal support  
**Platform:** Distinkt.co Creative Talent Matching Platform  

---

## Screenshot Requirements Overview

OneSignal requires visual proof of our opt-in/opt-out implementation. This guide details exactly what screenshots to capture and how to present them for OneSignal review.

---

## 1. Registration Page Email Consent

### Screenshot 1A: Default Registration Form (Desktop)
**URL:** `https://distinkt.co/register`
**Requirements:**
- Show email consent checkbox in **unchecked** state
- Full registration form visible
- Clear consent language displayed
- Browser URL bar visible

**Elements to Highlight:**
- Red circle around unchecked consent checkbox
- Red arrow pointing to consent text
- Annotation: "Default unchecked state - explicit opt-in required"

### Screenshot 1B: Registration Form (Mobile)
**URL:** `https://distinkt.co/register` (mobile view)
**Requirements:**
- Same form on mobile device/responsive view
- Consent checkbox clearly visible
- Readable consent text
- Mobile browser interface shown

---

## 2. Email Consent Text Implementation

### Screenshot 2A: Consent Language Close-up
**Focus:** Email consent checkbox and surrounding text
**Requirements:**
- High-resolution capture of consent area
- Full consent text readable: "I would like to receive marketing emails about opportunities, platform updates, and industry insights from Distinkt.co"
- Show checkbox in both checked and unchecked states (two separate screenshots)

**Annotations Needed:**
- "Explicit consent language"
- "User must actively check box"
- "Specific purpose clearly stated"

---

## 3. Welcome Email Template

### Screenshot 3A: Welcome Email (OneSignal Delivered)
**Source:** Actual email received from OneSignal
**Requirements:**
- Full email visible in email client
- Subject line: "Welcome to Distinkt.co"
- OneSignal delivery headers visible
- Unsubscribe link clearly shown in footer

**Key Elements to Highlight:**
- OneSignal sender information
- Role-specific welcome content
- Preference management link
- Unsubscribe option in footer

### Screenshot 3B: Email Source/Headers
**Requirements:**
- Email headers showing OneSignal as sender
- Delivery authentication (SPF/DKIM)
- Timestamp of delivery
- Recipient information (masked for privacy)

---

## 4. Newsletter Double Opt-in Process

### Screenshot 4A: Newsletter Signup Form
**URL:** Newsletter subscription area on website
**Requirements:**
- Email input field
- Subscribe button
- Clear purpose statement
- Form submission confirmation

### Screenshot 4B: Confirmation Email
**Source:** Email from OneSignal
**Requirements:**
- Subject: "Please confirm your newsletter subscription"
- Confirmation link clearly visible
- Sender information (OneSignal)
- Expiration notice (24 hours)

### Screenshot 4C: Confirmation Success Page
**URL:** Post-confirmation landing page
**Requirements:**
- "Subscription confirmed" message
- Welcome content
- Next steps for user
- Preference management link

---

## 5. Email Preference Center

### Screenshot 5A: Preference Center (Desktop)
**URL:** `https://distinkt.co/account/preferences` or preference center URL
**Requirements:**
- All preference options visible
- Frequency settings (Weekly, Bi-weekly, Monthly)
- Content type selections (checkboxes)
- Save preferences button
- Unsubscribe option

**Key Areas to Highlight:**
- Granular control options
- Save functionality
- Individual list management
- Temporary pause option

### Screenshot 5B: Preference Center (Mobile)
**Requirements:**
- Same preference center on mobile
- All options accessible
- Touch-friendly interface
- Readable text and buttons

---

## 6. Marketing Email Examples

### Screenshot 6A: Opportunity Notification Email
**Source:** OneSignal-delivered marketing email
**Requirements:**
- Subject line visible
- OneSignal delivery information
- Professional content
- Clear unsubscribe footer
- Preference management link

### Screenshot 6B: Platform Update Email
**Source:** OneSignal-delivered newsletter
**Requirements:**
- Newsletter content visible
- Distinkt.co branding
- Multiple content sections
- Footer with all required links

---

## 7. Unsubscribe Process

### Screenshot 7A: Email Footer Close-up
**Source:** Marketing email footer
**Requirements:**
- Unsubscribe link clearly visible
- Update preferences link
- Physical address (compliance)
- OneSignal branding/powered by

**Annotations:**
- "One-click unsubscribe"
- "Preference management option"
- "Compliance information"

### Screenshot 7B: Unsubscribe Confirmation Page
**URL:** Post-unsubscribe landing page
**Requirements:**
- "Successfully unsubscribed" message
- Option to update preferences instead
- Contact information for support
- No re-subscription prompts

### Screenshot 7C: Preference Update Alternative
**URL:** Alternative to complete unsubscribe
**Requirements:**
- Preference modification options
- Frequency reduction choices
- Content type filtering
- "Update instead of unsubscribe" workflow

---

## 8. Account Dashboard Integration

### Screenshot 8A: User Dashboard Email Settings
**URL:** `https://distinkt.co/dashboard` (user account area)
**Requirements:**
- Email preference section in user settings
- Current subscription status
- Quick links to manage preferences
- Integration with OneSignal lists

### Screenshot 8B: Email History/Consent Records
**URL:** User account email history (if available)
**Requirements:**
- Consent timestamp
- List memberships
- Email engagement history
- Privacy controls

---

## 9. Administrative/Backend Views

### Screenshot 9A: OneSignal Dashboard
**Source:** OneSignal admin interface
**Requirements:**
- List management interface
- User segmentation
- Consent tracking capabilities
- Email campaign creation

### Screenshot 9B: Consent Database Records
**Source:** Database/admin view (anonymized)
**Requirements:**
- Consent tracking records
- Timestamp information
- IP address logging (anonymized)
- Opt-in method tracking

---

## Screenshot Specifications

### Technical Requirements
- **Resolution:** Minimum 1920x1080 (desktop), 375x667 (mobile)
- **Format:** PNG with high compression
- **Browser:** Chrome or Firefox latest version
- **Quality:** High DPI/Retina quality

### Annotation Requirements
- **Tool:** Use annotation software (Snagit, Skitch, or similar)
- **Colors:** Red for highlights, blue for informational
- **Text:** Clear, readable annotations
- **Arrows:** Point to specific elements
- **Boxes:** Highlight important sections

### Privacy Considerations
- **Email Addresses:** Use test@distinkt.co or mask real addresses
- **Personal Data:** Anonymize any personal information
- **IP Addresses:** Mask or use example IPs
- **Names:** Use "Test User" or similar placeholders

---

## Screenshot Organization

### File Naming Convention
```
ONESIGNAL_01A_Registration_Desktop.png
ONESIGNAL_01B_Registration_Mobile.png
ONESIGNAL_02A_Consent_Language.png
ONESIGNAL_03A_Welcome_Email.png
ONESIGNAL_03B_Email_Headers.png
... (continue pattern)
```

### Submission Package Structure
```
OneSignal_Compliance_Package/
├── Screenshots/
│   ├── 01_Registration_Process/
│   ├── 02_Email_Templates/
│   ├── 03_Preference_Management/
│   ├── 04_Unsubscribe_Process/
│   └── 05_Administrative_Views/
├── Documentation/
│   ├── ONESIGNAL_OPT_IN_OUT_PROCESS_DOCUMENTATION.md
│   └── ONESIGNAL_SCREENSHOT_GUIDE.md
└── README.md
```

---

## Submission Checklist

### Before Capturing Screenshots
- [ ] Test all opt-in processes work correctly
- [ ] Verify OneSignal integration is functional
- [ ] Confirm email delivery works
- [ ] Test unsubscribe processes
- [ ] Clear browser cache for clean captures

### Screenshot Quality Check
- [ ] All text is clearly readable
- [ ] Important elements are highlighted
- [ ] Annotations are professional and clear
- [ ] No personal data is exposed
- [ ] Consistent styling across screenshots

### Documentation Package
- [ ] All required screenshots captured
- [ ] Documentation is complete and accurate
- [ ] File naming convention followed
- [ ] Package structure organized properly
- [ ] README file explains submission contents

---

## OneSignal Submission Process

### Email Support Request
**To:** support@onesignal.com  
**Subject:** Email Sending Activation Request - Distinkt.co  
**Attachments:** Complete screenshot package and documentation  

**Email Template:**
```
Dear OneSignal Support Team,

We are requesting activation of email sending capabilities for our account:
- Platform: Distinkt.co
- Account ID: [Your OneSignal Account ID]
- Domain: distinkt.co

Please find attached our complete opt-in/opt-out implementation documentation including:
1. Detailed process documentation
2. Screenshot evidence of all consent workflows
3. Email template examples
4. Preference management interfaces
5. Unsubscribe process documentation

Our implementation includes:
- Explicit opt-in during registration (unchecked by default)
- Double opt-in for newsletter subscriptions
- OneSignal-powered email delivery
- Comprehensive preference management
- One-click unsubscribe functionality
- GDPR/CCPA/CAN-SPAM compliance

Please review our submission and activate email sending for our account.

Best regards,
Distinkt.co Team
support@distinkt.co
```

---

*This guide provides the framework for creating the visual documentation OneSignal requires to activate email sending capabilities for the Distinkt.co platform.*