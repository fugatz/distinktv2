# OneSignal SDK Email Integration Checklist for Replit AI

## Prerequisites

### 1. Account Setup
- [ ] Create OneSignal account at https://onesignal.com
- [ ] Create new app in OneSignal dashboard
- [ ] Obtain OneSignal App ID from Keys & IDs section
- [ ] Enable Email channel in OneSignal dashboard settings

### 2. Project Requirements
- [ ] Ensure project has necessary SDK dependencies installed
- [ ] Verify minimum SDK version requirements are met
- [ ] Set up proper authentication if using backend server

## Core Integration Steps

### 3. SDK Initialization
- [ ] Import OneSignal SDK in your project
- [ ] Initialize OneSignal with your App ID
  ```javascript
  // Example for JavaScript/React Native
  OneSignal.initialize("YOUR_ONESIGNAL_APP_ID");
  ```

### 4. User Context Setup
- [ ] Implement user login flow
- [ ] Call `login()` method with external user ID before adding email
  ```javascript
  OneSignal.login("external_user_id");
  ```
- [ ] Verify user context is properly established

### 5. Email Subscription Implementation

#### Add Email Address
- [ ] Implement `addEmail()` method after user login
  ```javascript
  // JavaScript/React Native
  OneSignal.User.addEmail("user@example.com");
  
  // Android (Java)
  OneSignal.getUser().addEmail("user@example.com");
  
  // iOS (Swift)
  OneSignal.User.addEmail("user@example.com")
  ```

#### Remove Email Address
- [ ] Implement `removeEmail()` method for unsubscribe functionality
  ```javascript
  // JavaScript/React Native
  OneSignal.User.removeEmail("user@example.com");
  
  // Android (Java)
  OneSignal.getUser().removeEmail("user@example.com");
  
  // iOS (Swift)
  OneSignal.User.removeEmail("user@example.com")
  ```

### 6. Security Implementation
- [ ] Set up backend server for Identity Verification (strongly recommended)
- [ ] Generate Email Authentication Tokens on backend
- [ ] Pass authentication tokens to SDK when adding emails
- [ ] Implement proper error handling for authentication failures

### 7. User State Management
- [ ] Add user state observer to track changes
  ```javascript
  OneSignal.User.addEventListener("change", (event) => {
    console.log("User state changed:", event);
  });
  ```
- [ ] Handle email subscription state changes
- [ ] Update UI based on subscription status

### 8. Error Handling
- [ ] Implement try-catch blocks for email operations
- [ ] Handle network connectivity issues
- [ ] Provide user feedback for success/failure states
- [ ] Log errors for debugging

### 9. Testing & Validation

#### Development Testing
- [ ] Test email addition with valid email formats
- [ ] Test email removal functionality
- [ ] Verify emails appear in OneSignal dashboard
- [ ] Test with multiple email addresses per user
- [ ] Test offline/online scenarios

#### Edge Cases
- [ ] Test with invalid email formats
- [ ] Test duplicate email additions
- [ ] Test removing non-existent emails
- [ ] Test rapid add/remove operations
- [ ] Test with user logout/login scenarios

### 10. Analytics & Monitoring
- [ ] Set up email engagement tracking
- [ ] Monitor email delivery rates in dashboard
- [ ] Track opt-out rates
- [ ] Set up alerts for delivery issues

### 11. Compliance & Best Practices
- [ ] Implement double opt-in flow if required
- [ ] Add unsubscribe links in emails
- [ ] Ensure GDPR/privacy compliance
- [ ] Store consent records
- [ ] Implement rate limiting for API calls

### 12. UI/UX Considerations
- [ ] Create email preference center
- [ ] Add loading states during API calls
- [ ] Provide clear success/error messages
- [ ] Allow users to manage multiple emails
- [ ] Show current subscription status

### 13. Documentation
- [ ] Document API integration steps
- [ ] Create troubleshooting guide
- [ ] Document error codes and solutions
- [ ] Add code comments for maintenance

## Platform-Specific Considerations

### Web/JavaScript
- [ ] Handle async/await properly
- [ ] Manage promises correctly
- [ ] Consider browser compatibility

### React Native
- [ ] Test on both iOS and Android
- [ ] Handle platform-specific permissions
- [ ] Manage app state transitions

### Native Mobile (iOS/Android)
- [ ] Follow platform-specific patterns
- [ ] Handle app lifecycle events
- [ ] Manage memory properly

## Code Examples

### Complete Email Integration Flow
```javascript
// 1. Initialize OneSignal
OneSignal.initialize("YOUR_APP_ID");

// 2. Login user
OneSignal.login("user_123");

// 3. Add observer for state changes
OneSignal.User.addEventListener("change", (event) => {
  console.log("User state changed:", event);
});

// 4. Add email with error handling
try {
  await OneSignal.User.addEmail("user@example.com");
  console.log("Email added successfully");
} catch (error) {
  console.error("Failed to add email:", error);
}

// 5. Remove email when needed
try {
  await OneSignal.User.removeEmail("user@example.com");
  console.log("Email removed successfully");
} catch (error) {
  console.error("Failed to remove email:", error);
}
```

## Debug Checklist
- [ ] Enable debug logging: `OneSignal.Debug.setLogLevel(6);`
- [ ] Check console for error messages
- [ ] Verify network requests in browser/app inspector
- [ ] Confirm email appears in OneSignal dashboard
- [ ] Test email delivery with test campaign

## Post-Integration
- [ ] Monitor email performance metrics
- [ ] Set up A/B testing for email campaigns
- [ ] Create email templates in OneSignal
- [ ] Configure email sender settings
- [ ] Set up email automation workflows

## Resources
- OneSignal Email Documentation: https://documentation.onesignal.com/docs/email-overview
- SDK Reference: https://documentation.onesignal.com/docs/mobile-sdk-reference
- REST API Reference: https://documentation.onesignal.com/reference
- Support: https://support.onesignal.com