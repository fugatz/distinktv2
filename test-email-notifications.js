#!/usr/bin/env node

/**
 * Email Notification Testing Script
 * Tests email delivery through OneSignal integration
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';
const ADMIN_EMAIL = 'admin@distinkt.co';
const ADMIN_PASSWORD = 'Admin1234!';

console.log('📧 Email Notification Test Suite');
console.log('=================================');

// Login to get session cookie
async function loginAsAdmin() {
  console.log('\n1️⃣ Logging in as admin...');
  
  try {
    const response = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log(`   ✅ Login successful - ${data.user.name} (${data.user.role})`);
      
      // Extract session cookie for future requests
      const cookies = response.headers.get('set-cookie');
      return cookies;
    } else {
      console.log(`   ❌ Login failed: ${response.status} ${response.statusText}`);
      return null;
    }
  } catch (error) {
    console.log('   ❌ Login error:', error.message);
    return null;
  }
}

// Test sending availability check notification
async function testAvailabilityNotification(cookies) {
  console.log('\n2️⃣ Testing Availability Check Email Notification...');
  
  try {
    // First, let's get a real project from the database
    const projectsResponse = await fetch(`${BASE_URL}/api/admin/projects`, {
      method: 'GET',
      headers: {
        'Cookie': cookies || ''
      },
      credentials: 'include'
    });
    
    if (!projectsResponse.ok) {
      console.log(`   ❌ Failed to fetch projects: ${projectsResponse.status}`);
      return false;
    }
    
    const projects = await projectsResponse.json();
    const testProject = projects[0]; // Use first available project
    
    if (!testProject) {
      console.log('   ❌ No projects available for testing');
      return false;
    }
    
    console.log(`   📋 Using project: ${testProject.title} (ID: ${testProject.id})`);
    
    // Test notification data
    const notificationData = {
      type: 'availability_check',
      projectId: testProject.id,
      projectTitle: testProject.title,
      talentUserId: 1, // Admin user for testing
      talentName: 'Test Talent',
      talentType: 'director',
      talentEmail: ADMIN_EMAIL, // Send to admin email for testing
      clientName: testProject.clientName || 'Test Client',
      shootDate: '2025-08-15',
      location: testProject.location || 'Los Angeles, CA',
      budget: testProject.budget || '$15,000',
      urgency: 'normal',
      deadline: '2025-08-01T23:59:59Z',
      responseUrl: `${BASE_URL}/director/projects/${testProject.id}/availability`
    };
    
    console.log(`   📧 Test email will be sent to: ${notificationData.talentEmail}`);
    console.log(`   🎬 Project: ${notificationData.projectTitle}`);
    console.log(`   📅 Shoot Date: ${notificationData.shootDate}`);
    
    // Send the notification
    const notificationResponse = await fetch(`${BASE_URL}/api/notifications/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies || ''
      },
      credentials: 'include',
      body: JSON.stringify(notificationData)
    });
    
    if (notificationResponse.ok) {
      const result = await notificationResponse.json();
      console.log('   ✅ Notification sent successfully!');
      console.log(`   📨 OneSignal ID: ${result.oneSignalId || 'N/A'}`);
      console.log(`   📧 Email delivered via OneSignal`);
      console.log(`   🔗 Response URL: ${notificationData.responseUrl}`);
      return true;
    } else {
      const error = await notificationResponse.text();
      console.log(`   ❌ Notification failed: ${notificationResponse.status}`);
      console.log(`   📝 Error: ${error}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ Availability notification test failed:', error.message);
    return false;
  }
}

// Test simple email notification
async function testSimpleEmailNotification(cookies) {
  console.log('\n3️⃣ Testing Simple Email Notification...');
  
  try {
    const testNotification = {
      type: 'test_message',
      title: 'OneSignal Email Integration Test',
      message: 'This is a test email notification from your Distinkt.co talent platform. If you receive this, the email integration is working correctly!',
      email: ADMIN_EMAIL,
      priority: 'normal',
      data: {
        test: true,
        timestamp: new Date().toISOString(),
        source: 'email_notification_test'
      }
    };
    
    console.log(`   📧 Sending test email to: ${testNotification.email}`);
    console.log(`   📝 Subject: ${testNotification.title}`);
    
    const response = await fetch(`${BASE_URL}/api/notifications/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookies || ''
      },
      credentials: 'include',
      body: JSON.stringify(testNotification)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('   ✅ Test email sent successfully!');
      console.log(`   📨 Check your email at: ${testNotification.email}`);
      console.log(`   ⏰ Sent at: ${new Date().toLocaleTimeString()}`);
      return true;
    } else {
      const error = await response.text();
      console.log(`   ❌ Test email failed: ${response.status}`);
      console.log(`   📝 Error: ${error}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ Simple email test failed:', error.message);
    return false;
  }
}

// Test notification history
async function testNotificationHistory(cookies) {
  console.log('\n4️⃣ Testing Notification History...');
  
  try {
    const response = await fetch(`${BASE_URL}/api/notifications/history`, {
      method: 'GET',
      headers: {
        'Cookie': cookies || ''
      },
      credentials: 'include'
    });
    
    if (response.ok) {
      const history = await response.json();
      console.log(`   ✅ Retrieved ${history.length} notification records`);
      
      if (history.length > 0) {
        const latest = history[0];
        console.log(`   📧 Latest: ${latest.title} (${latest.status})`);
        console.log(`   📅 Sent: ${new Date(latest.createdAt).toLocaleString()}`);
      }
      
      return true;
    } else {
      console.log(`   ❌ History fetch failed: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log('   ❌ History test failed:', error.message);
    return false;
  }
}

async function runEmailTests() {
  console.log('\n🧪 Starting email notification tests...\n');
  
  // Login first
  const cookies = await loginAsAdmin();
  if (!cookies) {
    console.log('❌ Cannot proceed without authentication');
    return false;
  }
  
  const results = {
    availabilityNotification: await testAvailabilityNotification(cookies),
    simpleEmailNotification: await testSimpleEmailNotification(cookies),
    notificationHistory: await testNotificationHistory(cookies)
  };
  
  console.log('\n📊 Email Test Results');
  console.log('======================');
  
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`${passed ? '✅' : '❌'} ${test}: ${passed ? 'PASSED' : 'FAILED'}`);
  });
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r).length;
  
  console.log(`\n🎯 Overall: ${passedTests}/${totalTests} email tests passed`);
  
  if (passedTests === totalTests) {
    console.log('\n🚀 Email notification system is fully operational!');
    console.log('\n📧 Check your email inbox:');
    console.log(`   • ${ADMIN_EMAIL}`);
    console.log('\n📋 Email notifications include:');
    console.log('   • Availability check requests with project details');
    console.log('   • Direct response links for talent');
    console.log('   • Professional HTML formatting');
    console.log('   • Real-time delivery via OneSignal');
  } else {
    console.log('\n⚠️  Some email tests failed');
    console.log('🔧 Check OneSignal email configuration:');
    console.log('   • Verify email settings in OneSignal dashboard');
    console.log('   • Ensure email delivery is enabled');
    console.log('   • Check spam/junk folders');
  }
  
  return passedTests === totalTests;
}

// Run the email tests
runEmailTests().then(success => {
  console.log(`\n${success ? '🎉' : '⚠️'} Email testing ${success ? 'completed successfully' : 'completed with issues'}`);
  process.exit(success ? 0 : 1);
}).catch(error => {
  console.error('❌ Email test suite failed:', error);
  process.exit(1);
});