/**
 * Section 6 AI Matching System - Comprehensive Test Suite
 * Tests enhanced AI-powered creator-project matching functionality with portfolio analysis
 */

import fetch from 'node-fetch';

class Section6AIMatchingTester {
  constructor() {
    this.baseUrl = 'http://localhost:5173';
    this.authCookie = null;
    this.testResults = {
      passed: 0,
      failed: 0,
      errors: []
    };
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const prefix = isError ? '❌' : '✅';
    console.log(`${prefix} [${timestamp}] ${message}`);
    
    if (isError) {
      this.testResults.failed++;
      this.testResults.errors.push(message);
    } else {
      this.testResults.passed++;
    }
  }

  async authenticateAdmin() {
    try {
      const response = await fetch(`${this.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@distinkt.co',
          password: 'Admin1234!'
        })
      });

      if (response.ok) {
        const cookies = response.headers.get('set-cookie');
        if (cookies) {
          this.authCookie = cookies.split(';')[0];
          this.log('Admin authentication successful');
          return true;
        }
      }
      
      throw new Error(`Authentication failed: ${response.status}`);
    } catch (error) {
      this.log(`Authentication error: ${error.message}`, true);
      return false;
    }
  }

  async createTestProject() {
    try {
      const projectData = {
        title: 'Section 6 AI Test - Premium Brand Campaign',
        description: 'Test project for Section 6 AI matching algorithm with comprehensive creator analysis requirements.',
        industry: 'Fashion & Beauty',
        budget: 75000,
        timeframe: '6-8 weeks',
        targetAudience: 'Gen Z and Millennial women, ages 18-35, interested in sustainable fashion and beauty',
        brandValues: 'Sustainability, authenticity, inclusivity, innovation',
        contentRequirements: 'Instagram Reels, TikTok videos, YouTube shorts, product styling content',
        creativeDirection: 'Authentic, relatable content showcasing product in everyday scenarios with focus on sustainability messaging',
        status: 'matching'
      };

      const response = await fetch(`${this.baseUrl}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.authCookie
        },
        body: JSON.stringify(projectData)
      });

      if (response.ok) {
        const project = await response.json();
        this.log(`Test project created: ID ${project.id} - "${project.title}"`);
        return project;
      }
      
      throw new Error(`Project creation failed: ${response.status}`);
    } catch (error) {
      this.log(`Test project creation error: ${error.message}`, true);
      return null;
    }
  }

  async testSection6AIMatching(projectId) {
    try {
      this.log('Testing Section 6 AI Matching Algorithm...');
      
      const response = await fetch(`${this.baseUrl}/api/projects/${projectId}/creator-matches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.authCookie
        },
        body: JSON.stringify({
          topN: 8
        })
      });

      if (!response.ok) {
        throw new Error(`AI matching request failed: ${response.status}`);
      }

      const result = await response.json();
      
      // Validate response structure
      if (!result.matches || !Array.isArray(result.matches)) {
        throw new Error('Invalid response structure: missing matches array');
      }

      this.log(`Section 6 AI matching found ${result.matches.length} creators`);
      this.log(`Total creators analyzed: ${result.totalCreatorsAnalyzed || 'N/A'}`);
      this.log(`Matching algorithm: ${result.matchingAlgorithm}`);

      // Validate each match has required Section 6 enhancements
      for (const match of result.matches) {
        this.validateSection6MatchStructure(match);
      }

      // Test detailed analysis
      if (result.matches.length > 0) {
        await this.testDetailedMatchAnalysis(projectId, result.matches[0].creatorId);
      }

      return result.matches;
    } catch (error) {
      this.log(`Section 6 AI matching error: ${error.message}`, true);
      return [];
    }
  }

  validateSection6MatchStructure(match) {
    try {
      // Validate core match structure
      const requiredFields = ['creatorId', 'matchScore', 'reasoning', 'categoryScores', 'strengths', 'concerns', 'recommendations'];
      
      for (const field of requiredFields) {
        if (!(field in match)) {
          throw new Error(`Missing required field: ${field}`);
        }
      }

      // Validate Section 6 enhanced category scores
      const requiredCategories = [
        'audienceAlignment',
        'contentStyle', 
        'platformExpertise',
        'brandFit',
        'portfolioQuality',      // Section 6 enhancement
        'performanceMetrics',    // Section 6 enhancement
        'budgetAlignment',
        'experienceLevel'
      ];

      for (const category of requiredCategories) {
        if (!(category in match.categoryScores)) {
          throw new Error(`Missing enhanced category score: ${category}`);
        }
        
        const score = match.categoryScores[category];
        if (typeof score !== 'number' || score < 0 || score > 100) {
          throw new Error(`Invalid score for ${category}: ${score}`);
        }
      }

      // Validate match score is within range
      if (typeof match.matchScore !== 'number' || match.matchScore < 0 || match.matchScore > 100) {
        throw new Error(`Invalid match score: ${match.matchScore}`);
      }

      // Validate arrays
      if (!Array.isArray(match.strengths) || !Array.isArray(match.concerns) || !Array.isArray(match.recommendations)) {
        throw new Error('Strengths, concerns, and recommendations must be arrays');
      }

      this.log(`Match validation passed for creator ${match.creatorId} (Score: ${match.matchScore})`);
      
      // Log Section 6 enhancements
      this.log(`  Portfolio Quality: ${match.categoryScores.portfolioQuality}/100`);
      this.log(`  Performance Metrics: ${match.categoryScores.performanceMetrics}/100`);
      
    } catch (error) {
      this.log(`Match validation error: ${error.message}`, true);
    }
  }

  async testDetailedMatchAnalysis(projectId, creatorId) {
    try {
      this.log(`Testing detailed analysis for creator ${creatorId}...`);
      
      const response = await fetch(`${this.baseUrl}/api/projects/${projectId}/creator-matches/${creatorId}`, {
        method: 'GET',
        headers: {
          'Cookie': this.authCookie
        }
      });

      if (!response.ok) {
        throw new Error(`Detailed analysis request failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.analysis) {
        throw new Error('Missing analysis in detailed response');
      }

      this.validateSection6MatchStructure(result.analysis);
      this.log(`Detailed analysis validated for creator ${creatorId}`);
      
      return result.analysis;
    } catch (error) {
      this.log(`Detailed analysis error: ${error.message}`, true);
      return null;
    }
  }

  async testMatchStatusUpdates(projectId) {
    try {
      this.log('Testing match status updates...');
      
      // Get existing matches
      const matchesResponse = await fetch(`${this.baseUrl}/api/projects/${projectId}/creator-match-history`, {
        method: 'GET',
        headers: {
          'Cookie': this.authCookie
        }
      });

      if (!matchesResponse.ok) {
        throw new Error(`Failed to get match history: ${matchesResponse.status}`);
      }

      const matchHistory = await matchesResponse.json();
      
      if (!matchHistory.matchHistory || matchHistory.matchHistory.length === 0) {
        this.log('No match history found, skipping status update test');
        return;
      }

      const firstMatch = matchHistory.matchHistory[0];
      
      // Test status update
      const updateResponse = await fetch(`${this.baseUrl}/api/creator-matches/${firstMatch.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Cookie': this.authCookie
        },
        body: JSON.stringify({
          status: 'shortlisted',
          notes: 'Section 6 test - shortlisted based on enhanced portfolio analysis'
        })
      });

      if (!updateResponse.ok) {
        throw new Error(`Status update failed: ${updateResponse.status}`);
      }

      const updateResult = await updateResponse.json();
      this.log(`Match status updated: ${updateResult.message}`);
      
    } catch (error) {
      this.log(`Match status update error: ${error.message}`, true);
    }
  }

  async testMatchAnalytics(projectId) {
    try {
      this.log('Testing match analytics...');
      
      const response = await fetch(`${this.baseUrl}/api/projects/${projectId}/creator-match-analytics`, {
        method: 'GET',
        headers: {
          'Cookie': this.authCookie
        }
      });

      if (!response.ok) {
        throw new Error(`Analytics request failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.analytics) {
        throw new Error('Missing analytics in response');
      }

      this.log(`Match analytics retrieved for project ${projectId}`);
      this.log(`Analytics data structure validated`);
      
    } catch (error) {
      this.log(`Match analytics error: ${error.message}`, true);
    }
  }

  async testPerformanceMetrics() {
    try {
      this.log('Testing Section 6 performance enhancements...');
      
      // Test portfolio quality calculation
      const { calculatePortfolioQualityScore } = await import('./server/services/section6-ai-matching.js');
      
      const samplePortfolio = [
        {
          title: 'Sustainable Fashion Haul',
          description: 'Showcasing eco-friendly fashion brands',
          views: 150000,
          likes: 8500,
          comments: 1200,
          shares: 450,
          publishedDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
        },
        {
          title: 'Morning Skincare Routine',
          description: 'My daily sustainable skincare routine',
          views: 89000,
          likes: 5200,
          comments: 890,
          shares: 230,
          publishedDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) // 60 days ago
        }
      ];
      
      const qualityScore = calculatePortfolioQualityScore(samplePortfolio);
      
      if (typeof qualityScore === 'number' && qualityScore >= 0 && qualityScore <= 100) {
        this.log(`Portfolio quality calculation working: ${qualityScore}/100`);
      } else {
        throw new Error(`Invalid portfolio quality score: ${qualityScore}`);
      }
      
    } catch (error) {
      this.log(`Performance metrics test error: ${error.message}`, true);
    }
  }

  async runComprehensiveTest() {
    console.log('🎯 Section 6 AI Matching System - Comprehensive Test Suite');
    console.log('===========================================================\n');

    // Step 1: Authentication
    const authSuccess = await this.authenticateAdmin();
    if (!authSuccess) {
      console.log('\n❌ Test suite aborted - authentication failed');
      return this.generateReport();
    }

    // Step 2: Create test project
    const testProject = await this.createTestProject();
    if (!testProject) {
      console.log('\n❌ Test suite aborted - project creation failed');
      return this.generateReport();
    }

    // Step 3: Test Section 6 AI matching algorithm
    const matches = await this.testSection6AIMatching(testProject.id);

    // Step 4: Test match status updates
    await this.testMatchStatusUpdates(testProject.id);

    // Step 5: Test match analytics
    await this.testMatchAnalytics(testProject.id);

    // Step 6: Test performance metrics
    await this.testPerformanceMetrics();

    // Generate final report
    return this.generateReport();
  }

  generateReport() {
    console.log('\n📊 Section 6 AI Matching Test Results');
    console.log('=====================================');
    console.log(`✅ Passed: ${this.testResults.passed}`);
    console.log(`❌ Failed: ${this.testResults.failed}`);
    console.log(`📈 Success Rate: ${Math.round((this.testResults.passed / (this.testResults.passed + this.testResults.failed)) * 100)}%`);
    
    if (this.testResults.errors.length > 0) {
      console.log('\n🔍 Error Summary:');
      this.testResults.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }

    console.log('\n🎉 Section 6 AI Matching System Test Complete');
    
    if (this.testResults.failed === 0) {
      console.log('🚀 All tests passed! Section 6 is ready for production.');
    } else {
      console.log('⚠️ Some tests failed. Please review the errors above.');
    }

    return {
      passed: this.testResults.passed,
      failed: this.testResults.failed,
      errors: this.testResults.errors,
      success: this.testResults.failed === 0
    };
  }
}

// Run the comprehensive test suite
async function runTest() {
  const tester = new Section6AIMatchingTester();
  return await tester.runComprehensiveTest();
}

// Export for use in other tests
export { Section6AIMatchingTester };

// Run if called directly
if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  runTest().catch(console.error);
}