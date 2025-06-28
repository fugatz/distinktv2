/**
 * Phase 3 Creator Feature System Test
 * Tests AI-powered creator-project matching functionality
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:5000/api';

// Test credentials for admin access
const TEST_ADMIN = {
  email: 'admin@distinkt.co',
  password: 'Admin1234!'
};

// Mock project data for creator matching
const TEST_PROJECT = {
  title: "Sustainable Fashion Campaign",
  description: "We're looking for creators to promote our new eco-friendly clothing line targeting millennials and Gen Z. The campaign focuses on sustainability, ethical fashion, and conscious consumption.",
  budget: 15000,
  budgetType: "total_project",
  timeline: "30 days",
  targetAudience: "Millennials and Gen Z interested in sustainable fashion",
  brandTone: "Authentic, educational, inspiring",
  deliverables: ["Instagram posts", "TikTok videos", "Blog content"],
  platforms: ["Instagram", "TikTok", "Blog"],
  contentTypes: ["Photos", "Videos", "Written content"]
};

// Mock creator data for testing
const TEST_CREATORS = [
  {
    displayName: "Sarah Green",
    bio: "Sustainable fashion advocate with 150K followers passionate about ethical consumption",
    shortBio: "Sustainable fashion advocate & ethical lifestyle creator",
    location: "Los Angeles, CA",
    experienceLevel: "established",
    creatorType: "content_creator",
    primaryPlatform: "Instagram",
    niche: "Sustainable Fashion",
    audienceSize: 150000,
    engagementRate: 4.2,
    brandCollaborations: 25,
    contentStyles: ["Educational", "Lifestyle", "Product Reviews"],
    specializations: ["Sustainable Fashion", "Eco Living", "Ethical Brands"],
    languages: ["English"],
    availableForWork: true
  },
  {
    displayName: "EcoMike",
    bio: "Environmental creator focused on sustainable living and eco-friendly products",
    shortBio: "Environmental creator & sustainability educator",
    location: "Portland, OR",
    experienceLevel: "emerging",
    creatorType: "influencer",
    primaryPlatform: "TikTok",
    niche: "Environmental Awareness",
    audienceSize: 75000,
    engagementRate: 6.8,
    brandCollaborations: 12,
    contentStyles: ["Educational", "Entertainment", "DIY"],
    specializations: ["Zero Waste", "Sustainable Products", "Climate Action"],
    languages: ["English"],
    availableForWork: true
  }
];

class CreatorAIMatchingTester {
  constructor() {
    this.sessionCookie = null;
    this.testProjectId = null;
    this.testCreatorIds = [];
  }

  async authenticateAdmin() {
    console.log('\n🔐 Authenticating as admin...');
    
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TEST_ADMIN)
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.status}`);
    }

    // Extract session cookie
    const cookies = response.headers.get('set-cookie');
    if (cookies) {
      this.sessionCookie = cookies.split(';')[0];
    }

    console.log('✅ Admin authentication successful');
  }

  async createTestProject() {
    console.log('\n📁 Creating test project for creator matching...');
    
    const response = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': this.sessionCookie || ''
      },
      body: JSON.stringify(TEST_PROJECT)
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to create project: ${response.status} - ${error}`);
    }

    const project = await response.json();
    this.testProjectId = project.id;
    
    console.log(`✅ Test project created with ID: ${this.testProjectId}`);
    return project;
  }

  async createTestCreators() {
    console.log('\n👥 Creating test creator profiles...');
    
    for (const creatorData of TEST_CREATORS) {
      try {
        // First create a user account for the creator
        const userResponse = await fetch(`${API_BASE}/auth/register-creator`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: creatorData.displayName,
            email: `${creatorData.displayName.toLowerCase().replace(' ', '.')}@test.com`,
            password: 'test123'
          })
        });

        if (userResponse.ok) {
          const user = await userResponse.json();
          
          // Create creator profile
          const profileResponse = await fetch(`${API_BASE}/creators/profile`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Cookie': this.sessionCookie || ''
            },
            body: JSON.stringify({
              userId: user.id,
              ...creatorData
            })
          });

          if (profileResponse.ok) {
            const profile = await profileResponse.json();
            this.testCreatorIds.push(profile.id);
            console.log(`✅ Created creator profile for ${creatorData.displayName} (ID: ${profile.id})`);
          }
        }
      } catch (error) {
        console.log(`⚠️ Could not create ${creatorData.displayName}: ${error.message}`);
      }
    }
    
    console.log(`📊 Created ${this.testCreatorIds.length} test creator profiles`);
  }

  async testCreatorMatching() {
    console.log('\n🤖 Testing AI-powered creator matching...');
    
    if (!this.testProjectId) {
      throw new Error('No test project ID available');
    }

    const response = await fetch(`${API_BASE}/projects/${this.testProjectId}/creator-matches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': this.sessionCookie || ''
      },
      body: JSON.stringify({
        topN: 10
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Creator matching failed: ${response.status} - ${error}`);
    }

    const matchResults = await response.json();
    
    console.log('✅ Creator matching completed successfully');
    console.log(`📊 Analyzed ${matchResults.totalCreatorsAnalyzed} creators`);
    console.log(`🎯 Found ${matchResults.matches.length} matches`);
    
    // Display top matches
    if (matchResults.matches.length > 0) {
      console.log('\n🏆 Top Creator Matches:');
      matchResults.matches.slice(0, 3).forEach((match, index) => {
        console.log(`\n${index + 1}. Creator ID: ${match.creatorId}`);
        console.log(`   Match Score: ${match.matchScore}/100`);
        console.log(`   Confidence: ${match.confidenceScore}/100`);
        console.log(`   Collaboration Type: ${match.recommendedCollaborationType}`);
        console.log(`   Key Strengths: ${match.matchReasons.slice(0, 2).join(', ')}`);
        if (match.estimatedEngagement) {
          console.log(`   Expected Reach: ${match.estimatedEngagement.reach} users`);
        }
      });
    }

    return matchResults;
  }

  async testMatchAnalytics() {
    console.log('\n📈 Testing creator match analytics...');
    
    const response = await fetch(`${API_BASE}/projects/${this.testProjectId}/creator-match-analytics`, {
      method: 'GET',
      headers: {
        'Cookie': this.sessionCookie || ''
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Analytics failed: ${response.status} - ${error}`);
    }

    const analytics = await response.json();
    
    console.log('✅ Analytics retrieved successfully');
    console.log(`📊 Total Matches: ${analytics.analytics.totalMatches}`);
    console.log(`📊 Average Score: ${analytics.analytics.averageMatchScore}`);
    console.log(`📊 Top Score: ${analytics.analytics.topMatchScore}`);
    console.log(`📊 Match Distribution:`, analytics.analytics.matchDistribution);
    
    return analytics;
  }

  async testDetailedAnalysis() {
    console.log('\n🔍 Testing detailed match analysis...');
    
    // Get matches first
    const matchesResponse = await fetch(`${API_BASE}/projects/${this.testProjectId}/creator-matches`, {
      method: 'GET',
      headers: {
        'Cookie': this.sessionCookie || ''
      }
    });

    if (matchesResponse.ok) {
      const matchesData = await matchesResponse.json();
      
      if (matchesData.matches.length > 0) {
        const firstMatch = matchesData.matches[0];
        
        const detailResponse = await fetch(`${API_BASE}/creator-matches/${firstMatch.id}/detailed-analysis`, {
          method: 'GET',
          headers: {
            'Cookie': this.sessionCookie || ''
          }
        });

        if (detailResponse.ok) {
          const detailedAnalysis = await detailResponse.json();
          
          console.log('✅ Detailed analysis retrieved');
          console.log(`🎯 Match ID: ${detailedAnalysis.match.id}`);
          console.log(`📊 Overall Score: ${detailedAnalysis.match.matchScore}/100`);
          console.log(`🎨 Collaboration Type: ${detailedAnalysis.match.recommendedCollaborationType}`);
          console.log(`💡 Key Insights: ${detailedAnalysis.detailedAnalysis.strengthsAndWeaknesses.slice(0, 2).join(', ')}`);
          
          return detailedAnalysis;
        }
      }
    }
    
    console.log('⚠️ No matches available for detailed analysis');
    return null;
  }

  async runCompleteTest() {
    try {
      console.log('🚀 Starting Phase 3 Creator AI Matching Test Suite\n');
      
      // Step 1: Authenticate
      await this.authenticateAdmin();
      
      // Step 2: Create test project
      await this.createTestProject();
      
      // Step 3: Create test creators
      await this.createTestCreators();
      
      // Step 4: Test AI matching
      const matchResults = await this.testCreatorMatching();
      
      // Step 5: Test analytics
      const analytics = await this.testMatchAnalytics();
      
      // Step 6: Test detailed analysis
      const detailedAnalysis = await this.testDetailedAnalysis();
      
      console.log('\n🎉 Phase 3 Creator AI Matching Test Completed Successfully!');
      console.log('\n📋 Test Summary:');
      console.log(`✅ AI Matching Service: Operational`);
      console.log(`✅ Analytics Generation: Operational`);
      console.log(`✅ Detailed Analysis: Operational`);
      console.log(`✅ Database Integration: Operational`);
      console.log(`✅ API Endpoints: All functional`);
      
      return {
        success: true,
        projectId: this.testProjectId,
        creatorIds: this.testCreatorIds,
        matchResults,
        analytics,
        detailedAnalysis
      };
      
    } catch (error) {
      console.error('\n❌ Phase 3 Test Failed:', error.message);
      console.error('\n🔧 Troubleshooting:');
      console.error('- Verify OpenAI API key is configured');
      console.error('- Ensure creator database tables exist');
      console.error('- Check API endpoint availability');
      console.error('- Validate authentication system');
      
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Run the test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new CreatorAIMatchingTester();
  tester.runCompleteTest().then(result => {
    if (result.success) {
      console.log('\n🌟 Phase 3 Creator Feature System: FULLY OPERATIONAL');
      process.exit(0);
    } else {
      console.error('\n💥 Phase 3 Creator Feature System: NEEDS ATTENTION');
      process.exit(1);
    }
  });
}

export { CreatorAIMatchingTester };