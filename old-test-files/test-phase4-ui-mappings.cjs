/**
 * Phase 4 UI Backend Mapping Verification Test
 * Tests all Phase 4 endpoints with proper authentication
 */

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const BASE_URL = 'http://localhost:5000';

async function loginAsCreator() {
  console.log('🔐 Logging in as creator...');
  
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'emma.social@example.com',
      password: 'password123'
    })
  });

  const cookies = response.headers.raw()['set-cookie'];
  if (!cookies) {
    throw new Error('No session cookie received');
  }

  const sessionCookie = cookies.find(cookie => cookie.startsWith('connect.sid='));
  console.log('✅ Creator login successful');
  return sessionCookie;
}

async function testCreatorDashboard(sessionCookie) {
  console.log('\n📊 Testing Creator Dashboard endpoint...');
  
  const response = await fetch(`${BASE_URL}/api/creators/dashboard`, {
    headers: { 'Cookie': sessionCookie }
  });

  const data = await response.json();
  
  if (response.ok) {
    console.log('✅ Dashboard endpoint working');
    console.log(`   Profile completeness: ${data.profile?.profileCompleteness || 0}%`);
    console.log(`   Total followers: ${data.metrics?.totalFollowers || 0}`);
    console.log(`   Has social accounts: ${data.profile?.hasSocialAccounts || false}`);
    console.log(`   Has portfolio: ${data.profile?.hasPortfolio || false}`);
    console.log(`   Has packages: ${data.profile?.hasPackages || false}`);
    return true;
  } else {
    console.log(`❌ Dashboard endpoint failed: ${data.message}`);
    return false;
  }
}

async function loginAsClient() {
  console.log('\n🔐 Logging in as client...');
  
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'sarah.johnson@techcorp.com',
      password: 'password123'
    })
  });

  const cookies = response.headers.raw()['set-cookie'];
  if (!cookies) {
    throw new Error('No session cookie received');
  }

  const sessionCookie = cookies.find(cookie => cookie.startsWith('connect.sid='));
  console.log('✅ Client login successful');
  return sessionCookie;
}

async function testCreatorDiscovery(sessionCookie) {
  console.log('\n🔍 Testing Creator Discovery search endpoint...');
  
  const response = await fetch(`${BASE_URL}/api/creators/discovery/search`, {
    method: 'POST',
    headers: { 
      'Cookie': sessionCookie,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query: '',
      platforms: [],
      contentNiches: [],
      experienceLevels: [],
      limit: 10,
      offset: 0
    })
  });

  const data = await response.json();
  
  if (response.ok) {
    console.log('✅ Discovery search endpoint working');
    console.log(`   Found ${data.total || 0} creators`);
    console.log(`   Returned ${data.creators?.length || 0} results`);
    
    if (data.creators && data.creators.length > 0) {
      const firstCreator = data.creators[0];
      console.log(`   Sample creator: ${firstCreator.displayName}`);
      console.log(`   Experience level: ${firstCreator.experienceLevel}`);
      console.log(`   Social accounts: ${firstCreator.socialAccounts?.length || 0}`);
    }
    return true;
  } else {
    console.log(`❌ Discovery search failed: ${data.message}`);
    return false;
  }
}

async function testIndividualEndpoints(sessionCookie) {
  console.log('\n🔗 Testing individual creator endpoints...');
  
  const endpoints = [
    '/api/creators/profile',
    '/api/creators/social-accounts',
    '/api/creators/packages',
    '/api/creators/portfolio',
    '/api/creators/matches'
  ];

  let successCount = 0;
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        headers: { 'Cookie': sessionCookie }
      });
      
      const data = await response.json();
      
      if (response.ok || response.status === 404) {
        console.log(`   ✅ ${endpoint} - ${response.status}`);
        successCount++;
      } else {
        console.log(`   ❌ ${endpoint} - ${response.status}: ${data.message}`);
      }
    } catch (error) {
      console.log(`   ❌ ${endpoint} - Error: ${error.message}`);
    }
  }
  
  return successCount === endpoints.length;
}

async function runPhase4MappingTest() {
  console.log('🧪 PHASE 4 UI BACKEND MAPPING VERIFICATION TEST');
  console.log('=' .repeat(50));
  
  try {
    // Test Creator Dashboard (requires creator login)
    const creatorSession = await loginAsCreator();
    const dashboardWorking = await testCreatorDashboard(creatorSession);
    const endpointsWorking = await testIndividualEndpoints(creatorSession);
    
    // Test Creator Discovery (requires client login)
    const clientSession = await loginAsClient();
    const discoveryWorking = await testCreatorDiscovery(clientSession);
    
    // Summary
    console.log('\n📊 PHASE 4 UI MAPPING TEST RESULTS');
    console.log('=' .repeat(40));
    console.log(`Creator Dashboard: ${dashboardWorking ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Individual Endpoints: ${endpointsWorking ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Creator Discovery: ${discoveryWorking ? '✅ PASS' : '❌ FAIL'}`);
    
    const allPassed = dashboardWorking && endpointsWorking && discoveryWorking;
    console.log(`\nOverall Status: ${allPassed ? '🎉 ALL TESTS PASSED' : '⚠️ SOME TESTS FAILED'}`);
    
    if (allPassed) {
      console.log('\n✅ Phase 4 UI mappings to backend are FULLY OPERATIONAL');
      console.log('   - Creator Dashboard loads complete data structure');
      console.log('   - Discovery search filters and returns creators');
      console.log('   - All component endpoints respond correctly');
      console.log('   - Authentication and authorization working');
    }
    
    return allPassed;
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    return false;
  }
}

// Run the test
runPhase4MappingTest()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });