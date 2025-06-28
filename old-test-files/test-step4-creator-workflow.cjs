const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

async function testStep4CreatorWorkflow() {
  console.log('🔍 STEP 4: Complete Creator Workflow Verification\n');

  try {
    // Test 4.1: Admin Authentication
    console.log('4.1 Authenticating as admin...');
    const loginResponse = await axiosInstance.post('/api/auth/login', {
      email: 'admin@distinkt.co',
      password: 'Admin1234!'
    });

    if (loginResponse.status !== 200) {
      console.log('❌ Admin login failed');
      return false;
    }
    console.log('✅ Admin authentication successful');

    // Test 4.2: Create Test Creator User
    console.log('\n4.2 Creating test creator user...');
    
    const testEmail = `testcreator${Date.now()}@example.com`;
    try {
      const userResponse = await axiosInstance.post('/api/auth/register', {
        email: testEmail,
        password: 'TestPassword123!',
        name: 'Test Creator',
        role: 'creator'
      });

      if (userResponse.status === 201) {
        console.log('✅ Test creator user created successfully');
      } else {
        console.log(`❌ User creation failed with status ${userResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ User creation error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.3: Login as Creator
    console.log('\n4.3 Logging in as creator...');
    
    try {
      const creatorLoginResponse = await axiosInstance.post('/api/auth/login', {
        email: testEmail,
        password: 'TestPassword123!'
      });

      if (creatorLoginResponse.status === 200) {
        console.log('✅ Creator login successful');
        console.log(`   - Creator ID: ${creatorLoginResponse.data.id}`);
      } else {
        console.log(`❌ Creator login failed with status ${creatorLoginResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Creator login error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.4: Create Creator Profile
    console.log('\n4.4 Creating creator profile...');
    
    try {
      const profileData = {
        displayName: 'Test Creator Pro',
        bio: 'Professional content creator specializing in lifestyle and fashion',
        location: 'Los Angeles, CA',
        website: 'https://testcreator.com',
        primaryPlatform: 'instagram',
        contentNiche: ['fashion', 'lifestyle'],
        experienceLevel: 'emerging',
        availableForWork: true
      };

      const profileResponse = await axiosInstance.post('/api/creators/profile', profileData);

      if (profileResponse.status === 201) {
        console.log('✅ Creator profile created successfully');
        console.log(`   - Profile ID: ${profileResponse.data.id}`);
      } else {
        console.log(`❌ Profile creation failed with status ${profileResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Profile creation error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.5: Add Social Account
    console.log('\n4.5 Adding social media account...');
    
    try {
      const socialData = {
        platform: 'instagram',
        username: 'testcreator_insta',
        followers: 50000,
        isVerified: false,
        isPrimary: true
      };

      const socialResponse = await axiosInstance.post('/api/creators/social-accounts', socialData);

      if (socialResponse.status === 201) {
        console.log('✅ Social account added successfully');
      } else {
        console.log(`❌ Social account creation failed with status ${socialResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Social account error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.6: Create Content Package
    console.log('\n4.6 Creating content package...');
    
    try {
      const packageData = {
        title: 'Fashion Lifestyle Package',
        description: 'Complete fashion and lifestyle content package including posts and stories',
        packageType: 'custom',
        platforms: ['instagram'],
        price: 500,
        deliverables: ['3 feed posts', '5 stories', '1 reel'],
        turnaroundTime: '7 days'
      };

      const packageResponse = await axiosInstance.post('/api/creators/content-packages', packageData);

      if (packageResponse.status === 201) {
        console.log('✅ Content package created successfully');
      } else {
        console.log(`❌ Content package creation failed with status ${packageResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Content package error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.7: Add Portfolio Item
    console.log('\n4.7 Adding portfolio item...');
    
    try {
      const portfolioData = {
        title: 'Summer Fashion Campaign',
        description: 'Successful summer fashion collaboration with major brand',
        mediaType: 'image',
        mediaUrl: 'https://example.com/portfolio1.jpg',
        clientName: 'Fashion Brand XYZ',
        featured: true,
        tags: ['fashion', 'summer', 'lifestyle']
      };

      const portfolioResponse = await axiosInstance.post('/api/creators/portfolio', portfolioData);

      if (portfolioResponse.status === 201) {
        console.log('✅ Portfolio item added successfully');
      } else {
        console.log(`❌ Portfolio creation failed with status ${portfolioResponse.status}`);
        return false;
      }
    } catch (error) {
      console.log(`❌ Portfolio error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    // Test 4.8: Verify Data Retrieval
    console.log('\n4.8 Verifying data retrieval...');
    
    try {
      const profileCheck = await axiosInstance.get('/api/creators/profile');
      const socialCheck = await axiosInstance.get('/api/creators/social-accounts');
      const packageCheck = await axiosInstance.get('/api/creators/content-packages');
      const portfolioCheck = await axiosInstance.get('/api/creators/portfolio');

      if (profileCheck.status === 200 && socialCheck.status === 200 && 
          packageCheck.status === 200 && portfolioCheck.status === 200) {
        console.log('✅ All creator data retrieved successfully');
        console.log(`   - Profile: ${profileCheck.data.displayName}`);
        console.log(`   - Social accounts: ${Array.isArray(socialCheck.data) ? socialCheck.data.length : 'unknown'}`);
        console.log(`   - Content packages: ${Array.isArray(packageCheck.data) ? packageCheck.data.length : 'unknown'}`);
        console.log(`   - Portfolio items: ${Array.isArray(portfolioCheck.data) ? portfolioCheck.data.length : 'unknown'}`);
      } else {
        console.log('❌ Data retrieval verification failed');
        return false;
      }
    } catch (error) {
      console.log(`❌ Data retrieval error: ${error.response?.data?.message || error.message}`);
      return false;
    }

    console.log('\n🎉 STEP 4 COMPLETE CREATOR WORKFLOW VERIFICATION COMPLETE');
    console.log('✅ Creator user registration working');
    console.log('✅ Creator authentication functional');
    console.log('✅ Profile creation operational');
    console.log('✅ Social media integration working');
    console.log('✅ Content package system functional');
    console.log('✅ Portfolio management operational');
    console.log('✅ Data persistence and retrieval verified');
    
    return true;

  } catch (error) {
    console.error('❌ Creator workflow test failed:', error.message);
    return false;
  }
}

// Run the test
testStep4CreatorWorkflow()
  .then(success => {
    if (success) {
      console.log('\n✅ STEP 4: PASSED - Complete creator workflow verification successful');
      process.exit(0);
    } else {
      console.log('\n❌ STEP 4: FAILED - Creator workflow issues detected');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });