/**
 * Section 3-4-5 Integration Test
 * Tests the complete data flow between Content Portfolio System (Section 5),
 * Creator AI Matching System (Section 3), and Brand Discovery Interface (Section 4)
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5173';

class Section345IntegrationTester {
  constructor() {
    this.cookie = '';
    this.adminUserId = null;
    this.creatorUserId = null;
    this.creatorProfileId = null;
    this.testProjectId = null;
  }

  async authenticateAdmin() {
    console.log('🔐 Authenticating as admin...');
    
    const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@distinkt.co',
        password: 'Admin1234!'
      })
    });

    const setCookieHeader = loginResponse.headers.get('set-cookie');
    if (setCookieHeader) {
      this.cookie = setCookieHeader.split(';')[0];
    }

    const result = await loginResponse.json();
    this.adminUserId = result.user?.id;
    
    console.log(`✅ Admin authenticated: User ID ${this.adminUserId}`);
    return result.success;
  }

  async createTestCreatorWithPortfolio() {
    console.log('👤 Creating test creator with portfolio...');

    // Create creator user
    const userResponse = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Integration Test Creator',
        email: 'integration.creator@test.com',
        password: 'TestPass123!',
        role: 'creator'
      })
    });

    const user = await userResponse.json();
    this.creatorUserId = user.user?.id;

    // Login as creator to get session
    const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'integration.creator@test.com',
        password: 'TestPass123!'
      })
    });

    const setCookieHeader = loginResponse.headers.get('set-cookie');
    const creatorCookie = setCookieHeader ? setCookieHeader.split(';')[0] : '';

    // Create creator profile
    const profileResponse = await fetch(`${BASE_URL}/api/creators/profile`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': creatorCookie
      },
      body: JSON.stringify({
        displayName: 'Integration Test Creator',
        bio: 'A test creator for integration testing with amazing portfolio',
        shortBio: 'Integration test creator',
        location: 'Los Angeles, CA',
        website: 'https://testcreator.com',
        primaryPlatform: 'instagram',
        contentNiche: ['lifestyle', 'tech'],
        audienceSize: 125000,
        experienceLevel: 'established',
        creatorType: 'content_creator'
      })
    });

    const profile = await profileResponse.json();
    this.creatorProfileId = profile.id;

    // Add social accounts
    await fetch(`${BASE_URL}/api/creators/social-accounts`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': creatorCookie
      },
      body: JSON.stringify({
        platform: 'instagram',
        username: 'integration_test_creator',
        followersCount: 125000,
        engagementRate: 5.2,
        verified: true
      })
    });

    // Add content packages
    await fetch(`${BASE_URL}/api/creators/content-packages`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': creatorCookie
      },
      body: JSON.stringify({
        name: 'Premium Brand Partnership',
        type: 'brand_partnership',
        description: 'Full brand partnership with multiple posts',
        price: 5000,
        deliverables: ['2 Instagram posts', '4 Stories', '1 Reel']
      })
    });

    // Add portfolio items with performance data
    const portfolioItems = [
      {
        title: 'Tech Product Launch Campaign',
        description: 'Launched major tech product with viral content',
        platform: 'instagram',
        contentType: 'sponsored_post',
        format: 'photo_carousel',
        views: 450000,
        likes: 23500,
        comments: 1200,
        shares: 890,
        brandName: 'TechCorp',
        featured: true,
        contentCategories: ['tech', 'lifestyle']
      },
      {
        title: 'Lifestyle Brand Collaboration',
        description: 'Authentic lifestyle content with high engagement',
        platform: 'instagram',
        contentType: 'brand_partnership',
        format: 'video_reel',
        views: 320000,
        likes: 18900,
        comments: 850,
        shares: 420,
        brandName: 'LifestyleCo',
        featured: true,
        contentCategories: ['lifestyle', 'fashion']
      },
      {
        title: 'Product Review Series',
        description: 'Comprehensive product review with detailed analysis',
        platform: 'youtube',
        contentType: 'organic_content',
        format: 'long_form_video',
        views: 180000,
        likes: 8900,
        comments: 650,
        shares: 210,
        featured: false,
        contentCategories: ['tech', 'review']
      }
    ];

    for (const item of portfolioItems) {
      await fetch(`${BASE_URL}/api/creators/portfolio-items`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Cookie': creatorCookie
        },
        body: JSON.stringify(item)
      });
    }

    console.log(`✅ Created test creator with portfolio: Profile ID ${this.creatorProfileId}`);
    return this.creatorProfileId;
  }

  async createTestProject() {
    console.log('📋 Creating test project for matching...');

    const projectResponse = await fetch(`${BASE_URL}/api/projects`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': this.cookie
      },
      body: JSON.stringify({
        title: 'Tech Product Launch Campaign',
        description: 'Launch our new tech product with authentic creator content focusing on lifestyle integration',
        budget: 8000,
        budgetType: 'fixed',
        timeline: '4 weeks',
        targetAudience: 'Tech-savvy millennials and Gen Z, ages 22-35',
        brandTone: 'Modern, authentic, innovative',
        deliverables: ['Instagram posts', 'Stories', 'Reels'],
        platforms: ['instagram', 'youtube'],
        contentTypes: ['sponsored_post', 'brand_partnership'],
        projectType: 'brand_campaign',
        location: 'Los Angeles, CA'
      })
    });

    const project = await projectResponse.json();
    this.testProjectId = project.id;

    console.log(`✅ Created test project: ID ${this.testProjectId}`);
    return this.testProjectId;
  }

  async testCreatorDiscoveryWithPortfolio() {
    console.log('🔍 Testing creator discovery with portfolio data...');

    const discoveryResponse = await fetch(`${BASE_URL}/api/creators/discovery/search`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': this.cookie
      },
      body: JSON.stringify({
        query: 'tech',
        contentNiches: ['tech', 'lifestyle'],
        platforms: ['instagram'],
        minFollowers: 100000
      })
    });

    const discoveryResults = await discoveryResponse.json();
    
    console.log(`📊 Discovery Results: Found ${discoveryResults.length} creators`);
    
    // Verify portfolio data is included
    const testCreator = discoveryResults.find(c => c.id === this.creatorProfileId);
    if (testCreator) {
      console.log('✅ Test creator found in discovery');
      console.log(`   - Portfolio items: ${testCreator.portfolioItems?.length || 0}`);
      console.log(`   - Social accounts: ${testCreator.socialAccounts?.length || 0}`);
      console.log(`   - Content packages: ${testCreator.packages?.length || 0}`);
      console.log(`   - Engagement rate: ${testCreator.engagementRate || 'N/A'}%`);
      console.log(`   - Average views: ${testCreator.averageViews || 'N/A'}`);
      
      return testCreator.portfolioItems?.length > 0;
    } else {
      console.log('❌ Test creator not found in discovery results');
      return false;
    }
  }

  async testAIMatchingWithPortfolioAnalysis() {
    console.log('🤖 Testing AI matching with portfolio analysis...');

    const matchingResponse = await fetch(`${BASE_URL}/api/projects/${this.testProjectId}/creator-matches`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Cookie': this.cookie
      },
      body: JSON.stringify({
        topN: 5
      })
    });

    if (!matchingResponse.ok) {
      const error = await matchingResponse.text();
      console.log(`❌ AI matching failed: ${error}`);
      return false;
    }

    const matchingResults = await matchingResponse.json();
    
    console.log(`🎯 AI Matching Results: Found ${matchingResults.matches?.length || 0} matches`);
    
    // Find our test creator in the matches
    const testCreatorMatch = matchingResults.matches?.find(m => m.creatorId === this.creatorProfileId);
    
    if (testCreatorMatch) {
      console.log('✅ Test creator found in AI matches');
      console.log(`   - Overall match score: ${testCreatorMatch.matchScore}`);
      console.log(`   - Confidence score: ${testCreatorMatch.confidenceScore}`);
      console.log('   - Category scores:');
      console.log(`     * Audience alignment: ${testCreatorMatch.categoryScores?.audienceAlignment || 'N/A'}`);
      console.log(`     * Content style: ${testCreatorMatch.categoryScores?.contentStyle || 'N/A'}`);
      console.log(`     * Platform expertise: ${testCreatorMatch.categoryScores?.platformExpertise || 'N/A'}`);
      console.log(`     * Brand fit: ${testCreatorMatch.categoryScores?.brandFit || 'N/A'}`);
      console.log(`     * Portfolio quality: ${testCreatorMatch.categoryScores?.portfolioQuality || 'N/A'}`);
      console.log(`     * Performance metrics: ${testCreatorMatch.categoryScores?.performanceMetrics || 'N/A'}`);
      console.log(`   - Match reasons: ${testCreatorMatch.matchReasons?.join(', ') || 'N/A'}`);
      
      // Verify portfolio analysis is included
      const hasPortfolioScoring = testCreatorMatch.categoryScores?.portfolioQuality !== undefined &&
                                   testCreatorMatch.categoryScores?.performanceMetrics !== undefined;
      
      if (hasPortfolioScoring) {
        console.log('✅ Portfolio analysis included in AI matching');
        return true;
      } else {
        console.log('❌ Portfolio analysis missing from AI matching');
        return false;
      }
    } else {
      console.log('⚠️ Test creator not found in AI matches (may be filtered out)');
      return false;
    }
  }

  async testCreatorDashboardIntegration() {
    console.log('📊 Testing creator dashboard integration...');

    // Login as creator to access dashboard
    const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'integration.creator@test.com',
        password: 'TestPass123!'
      })
    });

    const setCookieHeader = loginResponse.headers.get('set-cookie');
    const creatorCookie = setCookieHeader ? setCookieHeader.split(';')[0] : '';

    const dashboardResponse = await fetch(`${BASE_URL}/api/creators/dashboard`, {
      method: 'GET',
      headers: { 'Cookie': creatorCookie }
    });

    const dashboardData = await dashboardResponse.json();
    
    console.log('📈 Dashboard Data:');
    console.log(`   - Profile completeness: ${dashboardData.profile?.profileCompleteness || 'N/A'}%`);
    console.log(`   - Has portfolio: ${dashboardData.profile?.hasPortfolio || false}`);
    console.log(`   - Top content items: ${dashboardData.topContent?.length || 0}`);
    console.log(`   - Total followers: ${dashboardData.metrics?.totalFollowers || 'N/A'}`);
    console.log(`   - Avg engagement rate: ${dashboardData.metrics?.avgEngagementRate || 'N/A'}%`);

    const hasPortfolioIntegration = dashboardData.profile?.hasPortfolio === true &&
                                    dashboardData.topContent?.length > 0;

    if (hasPortfolioIntegration) {
      console.log('✅ Dashboard portfolio integration working');
      return true;
    } else {
      console.log('❌ Dashboard portfolio integration failed');
      return false;
    }
  }

  async runCompleteIntegrationTest() {
    console.log('🚀 Starting Section 3-4-5 Integration Test\n');

    try {
      // Setup
      await this.authenticateAdmin();
      await this.createTestCreatorWithPortfolio();
      await this.createTestProject();

      // Test integration points
      const discoveryTest = await this.testCreatorDiscoveryWithPortfolio();
      const aiMatchingTest = await this.testAIMatchingWithPortfolioAnalysis();
      const dashboardTest = await this.testCreatorDashboardIntegration();

      // Results summary
      console.log('\n📋 Integration Test Results:');
      console.log(`   🔍 Creator Discovery + Portfolio: ${discoveryTest ? '✅ PASS' : '❌ FAIL'}`);
      console.log(`   🤖 AI Matching + Portfolio Analysis: ${aiMatchingTest ? '✅ PASS' : '❌ FAIL'}`);
      console.log(`   📊 Dashboard + Portfolio Integration: ${dashboardTest ? '✅ PASS' : '❌ FAIL'}`);

      const allTestsPassed = discoveryTest && aiMatchingTest && dashboardTest;
      
      console.log(`\n🎯 Overall Integration Status: ${allTestsPassed ? '✅ FULLY INTEGRATED' : '⚠️ PARTIAL INTEGRATION'}`);

      if (allTestsPassed) {
        console.log('\n🏆 Section 3-4-5 Integration SUCCESSFUL!');
        console.log('   - Portfolio data flows correctly through discovery');
        console.log('   - AI matching includes portfolio analysis');
        console.log('   - Dashboard displays portfolio metrics');
        console.log('   - All data connections verified');
      } else {
        console.log('\n⚠️ Integration issues detected. Review failed tests above.');
      }

      return allTestsPassed;

    } catch (error) {
      console.error('\n❌ Integration test failed:', error.message);
      return false;
    }
  }
}

// Run the test
async function runTest() {
  const tester = new Section345IntegrationTester();
  await tester.runCompleteIntegrationTest();
}

runTest().catch(console.error);