const axios = require('axios');

async function testNewClientDashboard() {
  try {
    console.log('Testing new client dashboard data...');
    
    // First register a new client
    const registerResponse = await axios.post('http://localhost:5000/api/auth/register', {
      email: `test-client-${Date.now()}@example.com`,
      password: 'testpassword123',
      role: 'client',
      firstName: 'Test',
      lastName: 'Client'
    });
    
    console.log('✓ New client registered:', registerResponse.data.email);
    
    // Extract session cookie
    const cookies = registerResponse.headers['set-cookie'];
    const sessionCookie = cookies.find(cookie => cookie.startsWith('connect.sid='));
    
    // Test dashboard data for new client
    const dashboardResponse = await axios.get('http://localhost:5000/api/client/dashboard', {
      headers: {
        'Cookie': sessionCookie
      }
    });
    
    console.log('Dashboard data for new client:');
    console.log(JSON.stringify(dashboardResponse.data, null, 2));
    
    // Verify all stats are zero
    const stats = dashboardResponse.data.stats;
    const allZero = stats.totalProjects === 0 && 
                   stats.activeProjects === 0 && 
                   stats.completedProjects === 0 && 
                   stats.pendingResponses === 0 && 
                   stats.totalDirectorsMatched === 0 && 
                   stats.messageCount === 0;
    
    if (allZero && dashboardResponse.data.projects.length === 0) {
      console.log('✅ SUCCESS: New client shows empty dashboard data');
    } else {
      console.log('❌ FAILED: New client still showing existing data');
    }
    
  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

testNewClientDashboard();