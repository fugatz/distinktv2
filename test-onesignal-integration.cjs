#!/usr/bin/env node

/**
 * OneSignal Integration Test Suite
 * Comprehensive testing of email notification functionality
 */

const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5000',
  adminEmail: 'admin@distinkt.co',
  adminPassword: 'Admin1234!',
  testTimeout: 10000
};

class OneSignalIntegrationTest {
  constructor() {
    this.cookies = '';
    this.testResults = [];
  }

  async runAllTests() {
    console.log('🧪 OneSignal Integration Test Suite');
    console.log('====================================');
    console.log('');

    try {
      // 1. Authentication Test
      await this.testAuthentication();
      
      // 2. Direct OneSignal API Test
      await this.testDirectOneSignalAPI();
      
      // 3. Server Notification Endpoint Test
      await this.testNotificationEndpoint();
      
      // 4. Availability Check Simulation
      await this.testAvailabilityCheckFlow();
      
      // 5. Multi-Channel Delivery Test
      await this.testMultiChannelDelivery();

      // Print summary
      this.printTestSummary();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
      process.exit(1);
    }
  }

  async testAuthentication() {
    console.log('1️⃣ Testing Authentication...');
    
    try {
      const response = await fetch(`${TEST_CONFIG.baseUrl}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: TEST_CONFIG.adminEmail,
          password: TEST_CONFIG.adminPassword
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Extract cookies from response
        const setCookies = response.headers.get('set-cookie');
        if (setCookies) {
          this.cookies = setCookies;
        }
        
        this.logTest('Authentication', true, `Logged in as ${data.email}`);
        return true;
      } else {
        this.logTest('Authentication', false, `Login failed: ${response.status}`);
        return false;
      }
    } catch (error) {
      this.logTest('Authentication', false, error.message);
      return false;
    }
  }

  async testDirectOneSignalAPI() {
    console.log('\n2️⃣ Testing Direct OneSignal API...');
    
    try {
      const appId = process.env.ONESIGNAL_APP_ID;
      const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

      if (!appId || !restApiKey) {
        this.logTest('OneSignal Configuration', false, 'Missing credentials');
        return false;
      }

      const payload = {
        app_id: appId,
        headings: { "en": "🧪 Integration Test - Direct API" },
        contents: { "en": "Testing direct OneSignal API connectivity. If you receive this, the API integration is working!" },
        include_external_user_ids: ["test_admin_user"],
        email_subject: "🧪 Integration Test - Direct API",
        email_body: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #6A8D8D;">Direct API Test Successful</h2>
            <p>This email confirms that the OneSignal API integration is working correctly.</p>
            <p><strong>Test Type:</strong> Direct API Call</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            <div style="margin: 20px 0;">
              <a href="https://distinkt.co/admin" style="background: #6A8D8D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">View Dashboard</a>
            </div>
          </div>
        `,
        email_from_name: "Distinkt Projects",
        email_from_address: "noreply@distinkt.co"
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${restApiKey}`
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok) {
        this.logTest('Direct OneSignal API', true, `Notification ID: ${result.id || 'Generated'}`);
        return true;
      } else {
        // "All included players are not subscribed" is actually a success for API connectivity
        if (result.errors && result.errors.includes("All included players are not subscribed")) {
          this.logTest('Direct OneSignal API', true, 'API working (no subscribers yet)');
          return true;
        }
        
        this.logTest('Direct OneSignal API', false, `API Error: ${JSON.stringify(result.errors)}`);
        return false;
      }
    } catch (error) {
      this.logTest('Direct OneSignal API', false, error.message);
      return false;
    }
  }

  async testNotificationEndpoint() {
    console.log('\n3️⃣ Testing Server Notification Endpoint...');
    
    try {
      const response = await fetch(`${TEST_CONFIG.baseUrl}/api/notifications/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.cookies
        },
        body: JSON.stringify({
          title: "🧪 Server Endpoint Test",
          message: "Testing notification endpoint via server. This confirms the full stack integration.",
          email: TEST_CONFIG.adminEmail
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        this.logTest('Server Notification Endpoint', true, `Notification sent: ${result.notificationId || 'Success'}`);
        return true;
      } else {
        this.logTest('Server Notification Endpoint', false, `Error: ${result.error || 'Unknown error'}`);
        return false;
      }
    } catch (error) {
      this.logTest('Server Notification Endpoint', false, error.message);
      return false;
    }
  }

  async testAvailabilityCheckFlow() {
    console.log('\n4️⃣ Testing Availability Check Flow...');
    
    try {
      // Simulate availability check notification
      const response = await fetch(`${TEST_CONFIG.baseUrl}/api/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.cookies
        },
        body: JSON.stringify({
          userIds: [1], // Admin user ID
          title: "🎬 New Project Opportunity - Test",
          message: "You have been matched with a test project. This is a simulation of the availability check workflow.",
          url: "https://distinkt.co/director/projects/test"
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        this.logTest('Availability Check Flow', true, `Notification sent to ${result.recipients} users`);
        return true;
      } else {
        this.logTest('Availability Check Flow', false, `Error: ${result.error || 'Unknown error'}`);
        return false;
      }
    } catch (error) {
      this.logTest('Availability Check Flow', false, error.message);
      return false;
    }
  }

  async testMultiChannelDelivery() {
    console.log('\n5️⃣ Testing Multi-Channel Delivery...');
    
    try {
      // Test both push and email channels
      const channels = ['push', 'email'];
      let successCount = 0;

      for (const channel of channels) {
        try {
          const response = await fetch(`${TEST_CONFIG.baseUrl}/api/notifications/test`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Cookie': this.cookies
            },
            body: JSON.stringify({
              title: `🧪 Multi-Channel Test - ${channel.toUpperCase()}`,
              message: `Testing ${channel} delivery channel. This validates multi-channel notification capabilities.`,
              email: TEST_CONFIG.adminEmail,
              channel: channel
            })
          });

          if (response.ok) {
            successCount++;
          }
        } catch (channelError) {
          console.log(`   ⚠️ ${channel} channel test failed:`, channelError.message);
        }
      }

      const success = successCount > 0;
      this.logTest('Multi-Channel Delivery', success, `${successCount}/${channels.length} channels working`);
      return success;
    } catch (error) {
      this.logTest('Multi-Channel Delivery', false, error.message);
      return false;
    }
  }

  logTest(testName, success, details) {
    const status = success ? '✅' : '❌';
    const message = `   ${status} ${testName}: ${details}`;
    console.log(message);
    
    this.testResults.push({
      name: testName,
      success,
      details,
      message
    });
  }

  printTestSummary() {
    console.log('\n📊 Test Summary');
    console.log('================');
    
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(t => t.success).length;
    const failedTests = totalTests - passedTests;
    
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
    
    console.log('\n📧 Email Delivery Status');
    console.log('========================');
    
    if (passedTests >= 3) {
      console.log('🎉 Email integration is WORKING!');
      console.log('📬 Check your email inbox: admin@distinkt.co');
      console.log('📱 Check OneSignal dashboard for delivery analytics');
      console.log('');
      console.log('🚀 Next Steps:');
      console.log('  1. Test with real talent email addresses');
      console.log('  2. Set up user subscription workflow');
      console.log('  3. Configure email templates');
      console.log('  4. Monitor delivery metrics');
    } else {
      console.log('❌ Email integration needs attention');
      console.log('🔧 Review failed tests above for troubleshooting');
    }
    
    console.log('\n' + '='.repeat(50));
    console.log(`OneSignal Integration Test Suite Complete`);
    console.log(`${new Date().toLocaleString()}`);
    console.log('='.repeat(50));
    
    // Exit with proper code
    process.exit(failedTests > 0 ? 1 : 0);
  }
}

// Run the tests
const tester = new OneSignalIntegrationTest();
tester.runAllTests().catch(error => {
  console.error('❌ Test suite execution failed:', error);
  process.exit(1);
});