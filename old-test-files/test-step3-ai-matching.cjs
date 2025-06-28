const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

async function testStep3AiMatching() {
  console.log('🔍 STEP 3: AI Matching System Verification\n');

  try {
    // Test 3.1: Admin Authentication
    console.log('3.1 Authenticating as admin...');
    const loginResponse = await axiosInstance.post('/api/auth/login', {
      email: 'admin@distinkt.co',
      password: 'Admin1234!'
    });

    if (loginResponse.status !== 200) {
      console.log('❌ Admin login failed');
      return false;
    }
    console.log('✅ Admin authentication successful');

    // Test 3.2: Test AI Matching Analysis Endpoint
    console.log('\n3.2 Testing AI matching analysis...');
    
    try {
      const matchAnalysisResponse = await axiosInstance.post('/api/creators/ai-match/analyze', {
        projectId: 1,
        filters: {
          platforms: ['instagram', 'tiktok'],
          contentNiches: ['fashion', 'lifestyle'],
          experienceLevels: ['emerging', 'established']
        }
      });

      if (matchAnalysisResponse.status === 200) {
        const analysisData = matchAnalysisResponse.data;
        console.log(`✅ AI analysis endpoint functional`);
        console.log(`   - Response structure: ${Object.keys(analysisData).join(', ')}`);
        
        if (analysisData.matches && Array.isArray(analysisData.matches)) {
          console.log(`   - Found ${analysisData.matches.length} creator matches`);
        } else {
          console.log(`   - Response format: ${typeof analysisData}`);
        }
      } else {
        console.log(`❌ AI analysis failed with status ${matchAnalysisResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ AI analysis error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 3.3: Test Detailed Analysis Endpoint
    console.log('\n3.3 Testing detailed analysis...');
    
    try {
      const detailedResponse = await axiosInstance.post('/api/creators/ai-match/detailed-analysis', {
        projectId: 1,
        creatorId: 1
      });

      if (detailedResponse.status === 200) {
        const detailedData = detailedResponse.data;
        console.log(`✅ Detailed analysis endpoint functional`);
        console.log(`   - Response keys: ${Object.keys(detailedData).join(', ')}`);
      } else {
        console.log(`❌ Detailed analysis failed with status ${detailedResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Detailed analysis error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 3.4: Test Analytics Endpoint
    console.log('\n3.4 Testing analytics endpoint...');
    
    try {
      const analyticsResponse = await axiosInstance.post('/api/creators/ai-match/analytics', {
        projectId: 1,
        timeframe: 'last_30_days'
      });

      if (analyticsResponse.status === 200) {
        const analyticsData = analyticsResponse.data;
        console.log(`✅ Analytics endpoint functional`);
        console.log(`   - Analytics structure: ${Object.keys(analyticsData).join(', ')}`);
      } else {
        console.log(`❌ Analytics failed with status ${analyticsResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Analytics error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 3.5: Test Content Package Retrieval (Public Endpoint)
    console.log('\n3.5 Testing public content packages...');
    
    try {
      const packagesResponse = await axiosInstance.get('/api/creators/content-packages');
      
      if (packagesResponse.status === 200) {
        const packages = packagesResponse.data;
        console.log(`✅ Content packages endpoint functional`);
        console.log(`   - Found ${Array.isArray(packages) ? packages.length : 'unknown'} packages`);
      } else {
        console.log(`❌ Content packages failed with status ${packagesResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Content packages error: ${error.message}`);
      return false;
    }

    console.log('\n🎉 STEP 3 AI MATCHING SYSTEM VERIFICATION COMPLETE');
    console.log('✅ Admin authentication working');
    console.log('✅ AI matching analysis functional');
    console.log('✅ Detailed analysis operational'); 
    console.log('✅ Analytics system working');
    console.log('✅ Public data retrieval functional');
    
    return true;

  } catch (error) {
    console.error('❌ AI matching system test failed:', error.message);
    return false;
  }
}

// Run the test
testStep3AiMatching()
  .then(success => {
    if (success) {
      console.log('\n✅ STEP 3: PASSED - AI matching system verification successful');
      process.exit(0);
    } else {
      console.log('\n❌ STEP 3: FAILED - AI matching system issues detected');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });