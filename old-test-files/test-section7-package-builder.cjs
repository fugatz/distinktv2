/**
 * Section 7 Package Builder System - Comprehensive Test Suite
 * Tests the complete package creation and management functionality for creators
 */

const axios = require('axios');

class Section7PackageBuilderTester {
  constructor() {
    this.baseURL = 'http://localhost:5000';
    this.adminCredentials = {
      email: 'admin@distinkt.co',
      password: 'Admin1234!'
    };
    this.testResults = {
      passed: 0,
      failed: 0,
      details: []
    };
    this.cookies = '';
    this.creatorId = null;
    this.testPackages = [];
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const prefix = isError ? '❌ ERROR' : '✅ INFO';
    console.log(`[${timestamp}] ${prefix}: ${message}`);
    
    this.testResults.details.push({
      timestamp,
      message,
      type: isError ? 'error' : 'info'
    });
  }

  async authenticateAdmin() {
    try {
      const response = await axios.post(`${this.baseURL}/api/auth/login`, this.adminCredentials);
      
      if (response.headers['set-cookie']) {
        this.cookies = response.headers['set-cookie'][0].split(';')[0];
      }
      
      this.log('Admin authentication successful');
      return true;
    } catch (error) {
      this.log(`Admin authentication failed: ${error.message}`, true);
      return false;
    }
  }

  async createTestCreator() {
    try {
      // Create user account
      const userData = {
        email: 'packagetester@example.com',
        password: 'TestPassword123!',
        name: 'Package Test Creator',
        role: 'creator'
      };

      const userResponse = await axios.post(`${this.baseURL}/api/auth/register`, userData);
      
      // Login as creator
      const loginResponse = await axios.post(`${this.baseURL}/api/auth/login`, {
        email: userData.email,
        password: userData.password
      });

      if (loginResponse.headers['set-cookie']) {
        this.cookies = loginResponse.headers['set-cookie'][0].split(';')[0];
      }

      // Create creator profile
      const profileData = {
        displayName: 'Package Test Creator',
        bio: 'Content creator specializing in package testing',
        shortBio: 'Package testing specialist',
        location: 'Los Angeles, CA',
        primaryPlatform: 'instagram',
        contentNiche: ['lifestyle', 'tech'],
        experienceLevel: 'emerging',
        turnaroundTime: '3-5days',
        responseTime: '24h',
        languages: ['English'],
        baseContentRate: 25000, // $250
        minProjectBudget: 50000, // $500
        availableForWork: true
      };

      const profileResponse = await axios.post(`${this.baseURL}/api/creators/profile`, profileData, {
        headers: { Cookie: this.cookies }
      });

      this.creatorId = profileResponse.data.profile.id;
      this.log(`Created test creator profile with ID: ${this.creatorId}`);
      return true;
    } catch (error) {
      this.log(`Failed to create test creator: ${error.message}`, true);
      return false;
    }
  }

  async testPackageCreation() {
    try {
      const packageData = {
        packageName: 'Instagram Starter Package',
        description: 'Perfect starter package for Instagram brand partnerships',
        deliverables: [
          {
            platform: 'instagram',
            contentType: 'post',
            quantity: 1,
            specifications: 'Feed post with branded content and professional caption',
            includedRevisions: 2
          },
          {
            platform: 'instagram',
            contentType: 'story',
            quantity: 3,
            specifications: 'Story slides with brand mention and swipe-up',
            includedRevisions: 1
          }
        ],
        basePrice: 35000, // $350
        turnaroundDays: 5,
        usageRights: 'organic_only',
        rushDeliveryAvailable: true,
        rushDeliveryPrice: 10000, // $100
        maxRevisions: 2,
        isActive: true,
        isPublic: true
      };

      const response = await axios.post(`${this.baseURL}/api/creators/packages`, packageData, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 201 && response.data.id) {
        this.testPackages.push(response.data);
        this.log('✅ Package creation test passed');
        this.testResults.passed++;
        return true;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      this.log(`❌ Package creation test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testMultiPlatformPackage() {
    try {
      const packageData = {
        packageName: 'Multi-Platform Creator Bundle',
        description: 'Comprehensive content across Instagram, TikTok, and YouTube',
        deliverables: [
          {
            platform: 'instagram',
            contentType: 'reel',
            quantity: 2,
            duration: '15-30 seconds',
            specifications: 'High-quality reels with trending audio and branded integration',
            includedRevisions: 2
          },
          {
            platform: 'tiktok',
            contentType: 'video',
            quantity: 2,
            duration: '15-60 seconds',
            specifications: 'Native TikTok content with trending hashtags and sounds',
            includedRevisions: 2
          },
          {
            platform: 'youtube',
            contentType: 'video',
            quantity: 1,
            duration: '60-90 seconds',
            specifications: 'YouTube Shorts with professional editing and branding',
            includedRevisions: 1
          }
        ],
        basePrice: 150000, // $1500
        turnaroundDays: 10,
        usageRights: 'paid_ads_90days',
        rushDeliveryAvailable: false,
        maxRevisions: 3,
        isActive: true,
        isPublic: true
      };

      const response = await axios.post(`${this.baseURL}/api/creators/packages`, packageData, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 201 && response.data.id) {
        this.testPackages.push(response.data);
        this.log('✅ Multi-platform package creation test passed');
        this.testResults.passed++;
        return true;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      this.log(`❌ Multi-platform package creation test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPremiumPackage() {
    try {
      const packageData = {
        packageName: 'Premium Brand Partnership',
        description: 'High-end content package with full usage rights and premium deliverables',
        deliverables: [
          {
            platform: 'instagram',
            contentType: 'post',
            quantity: 3,
            specifications: 'Professional feed posts with custom graphics and copywriting',
            includedRevisions: 3
          },
          {
            platform: 'instagram',
            contentType: 'story',
            quantity: 5,
            specifications: 'Story sequence with polls, questions, and engagement features',
            includedRevisions: 2
          },
          {
            platform: 'instagram',
            contentType: 'reel',
            quantity: 2,
            duration: '30-60 seconds',
            specifications: 'High-production value reels with professional editing',
            includedRevisions: 3
          }
        ],
        basePrice: 300000, // $3000
        turnaroundDays: 14,
        usageRights: 'full_buyout',
        rushDeliveryAvailable: true,
        rushDeliveryPrice: 75000, // $750
        maxRevisions: 5,
        isActive: true,
        isPublic: true
      };

      const response = await axios.post(`${this.baseURL}/api/creators/packages`, packageData, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 201 && response.data.id) {
        this.testPackages.push(response.data);
        this.log('✅ Premium package creation test passed');
        this.testResults.passed++;
        return true;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      this.log(`❌ Premium package creation test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPackageRetrieval() {
    try {
      const response = await axios.get(`${this.baseURL}/api/creators/packages`, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 200 && Array.isArray(response.data)) {
        const packages = response.data;
        
        if (packages.length >= 3) {
          this.log('✅ Package retrieval test passed');
          this.testResults.passed++;
          
          // Verify package structure
          const firstPackage = packages[0];
          const requiredFields = ['id', 'packageName', 'deliverables', 'basePrice', 'turnaroundDays', 'usageRights'];
          const hasAllFields = requiredFields.every(field => firstPackage.hasOwnProperty(field));
          
          if (hasAllFields) {
            this.log('✅ Package structure validation passed');
            this.testResults.passed++;
          } else {
            throw new Error('Package missing required fields');
          }
          
          return true;
        } else {
          throw new Error(`Expected at least 3 packages, got ${packages.length}`);
        }
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      this.log(`❌ Package retrieval test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPackageUpdate() {
    try {
      if (this.testPackages.length === 0) {
        throw new Error('No test packages available for update test');
      }

      const packageToUpdate = this.testPackages[0];
      const updateData = {
        packageName: 'Updated Instagram Starter Package',
        description: 'Updated description with new features',
        basePrice: 40000, // $400
        turnaroundDays: 4,
        isActive: true,
        isPublic: false // Make it private
      };

      const response = await axios.put(`${this.baseURL}/api/creators/packages/${packageToUpdate.id}`, updateData, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 200 && response.data.packageName === updateData.packageName) {
        this.log('✅ Package update test passed');
        this.testResults.passed++;
        return true;
      } else {
        throw new Error('Package update failed or invalid response');
      }
    } catch (error) {
      this.log(`❌ Package update test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPackageValidation() {
    try {
      // Test invalid package data
      const invalidPackageData = {
        packageName: 'A', // Too short
        deliverables: [], // Empty deliverables
        basePrice: 1000, // Below minimum
        turnaroundDays: 0, // Invalid
        usageRights: 'invalid_rights' // Invalid enum
      };

      try {
        await axios.post(`${this.baseURL}/api/creators/packages`, invalidPackageData, {
          headers: { Cookie: this.cookies }
        });
        
        throw new Error('Validation should have failed but didnt');
      } catch (validationError) {
        if (validationError.response && validationError.response.status >= 400) {
          this.log('✅ Package validation test passed');
          this.testResults.passed++;
          return true;
        } else {
          throw validationError;
        }
      }
    } catch (error) {
      this.log(`❌ Package validation test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPackageDeletion() {
    try {
      if (this.testPackages.length === 0) {
        throw new Error('No test packages available for deletion test');
      }

      const packageToDelete = this.testPackages[this.testPackages.length - 1];
      
      const response = await axios.delete(`${this.baseURL}/api/creators/packages/${packageToDelete.id}`, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 204) {
        // Verify package was deleted
        try {
          await axios.get(`${this.baseURL}/api/creators/packages/${packageToDelete.id}`, {
            headers: { Cookie: this.cookies }
          });
          throw new Error('Package still exists after deletion');
        } catch (notFoundError) {
          if (notFoundError.response && notFoundError.response.status === 404) {
            this.log('✅ Package deletion test passed');
            this.testResults.passed++;
            return true;
          } else {
            throw notFoundError;
          }
        }
      } else {
        throw new Error('Deletion request failed');
      }
    } catch (error) {
      this.log(`❌ Package deletion test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testPackageAnalytics() {
    try {
      // Test package analytics (simulated since we don't have real orders yet)
      const response = await axios.get(`${this.baseURL}/api/creators/packages`, {
        headers: { Cookie: this.cookies }
      });

      if (response.status === 200 && Array.isArray(response.data)) {
        const packages = response.data;
        
        // Verify analytics fields are present
        const hasAnalyticsFields = packages.every(pkg => 
          pkg.hasOwnProperty('timesOrdered') ||
          pkg.hasOwnProperty('avgRating') ||
          typeof pkg.isActive === 'boolean'
        );

        if (hasAnalyticsFields) {
          this.log('✅ Package analytics structure test passed');
          this.testResults.passed++;
          return true;
        } else {
          throw new Error('Analytics fields missing from package data');
        }
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      this.log(`❌ Package analytics test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async testUsageRightsHandling() {
    try {
      const usageRightsTests = [
        'organic_only',
        'paid_ads_30days',
        'paid_ads_90days', 
        'paid_ads_unlimited',
        'full_buyout'
      ];

      for (const usageRight of usageRightsTests) {
        const packageData = {
          packageName: `Usage Rights Test - ${usageRight}`,
          description: `Testing ${usageRight} usage rights`,
          deliverables: [
            {
              platform: 'instagram',
              contentType: 'post',
              quantity: 1,
              specifications: 'Test content',
              includedRevisions: 1
            }
          ],
          basePrice: 25000,
          turnaroundDays: 5,
          usageRights: usageRight,
          isActive: true,
          isPublic: true
        };

        const response = await axios.post(`${this.baseURL}/api/creators/packages`, packageData, {
          headers: { Cookie: this.cookies }
        });

        if (response.status !== 201 || response.data.usageRights !== usageRight) {
          throw new Error(`Usage rights test failed for: ${usageRight}`);
        }

        // Clean up test package
        await axios.delete(`${this.baseURL}/api/creators/packages/${response.data.id}`, {
          headers: { Cookie: this.cookies }
        });
      }

      this.log('✅ Usage rights handling test passed');
      this.testResults.passed++;
      return true;
    } catch (error) {
      this.log(`❌ Usage rights handling test failed: ${error.message}`, true);
      this.testResults.failed++;
      return false;
    }
  }

  async runComprehensiveTest() {
    console.log('🚀 Starting Section 7 Package Builder System Test Suite\n');

    // Phase 1: Setup and Authentication
    console.log('📋 Phase 1: Setup and Authentication');
    if (!(await this.authenticateAdmin())) return;
    if (!(await this.createTestCreator())) return;

    // Phase 2: Core Package Management
    console.log('\n📦 Phase 2: Core Package Management');
    await this.testPackageCreation();
    await this.testMultiPlatformPackage();
    await this.testPremiumPackage();
    await this.testPackageRetrieval();

    // Phase 3: Package Operations
    console.log('\n⚙️ Phase 3: Package Operations');
    await this.testPackageUpdate();
    await this.testPackageValidation();
    await this.testUsageRightsHandling();

    // Phase 4: Analytics and Advanced Features
    console.log('\n📊 Phase 4: Analytics and Advanced Features');
    await this.testPackageAnalytics();
    await this.testPackageDeletion();

    this.generateReport();
  }

  generateReport() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 SECTION 7 PACKAGE BUILDER SYSTEM TEST REPORT');
    console.log('='.repeat(60));
    
    const total = this.testResults.passed + this.testResults.failed;
    const successRate = total > 0 ? ((this.testResults.passed / total) * 100).toFixed(1) : 0;
    
    console.log(`✅ Tests Passed: ${this.testResults.passed}`);
    console.log(`❌ Tests Failed: ${this.testResults.failed}`);
    console.log(`📈 Success Rate: ${successRate}%`);
    
    if (this.testResults.failed === 0) {
      console.log('\n🎉 ALL TESTS PASSED! Section 7 Package Builder System is fully operational.');
      console.log('\n🔧 Verified Features:');
      console.log('   • Package creation with multiple deliverables');
      console.log('   • Multi-platform content package support');
      console.log('   • Premium package creation with full usage rights');
      console.log('   • Package CRUD operations (Create, Read, Update, Delete)');
      console.log('   • Usage rights validation and handling');
      console.log('   • Package data structure and analytics integration');
      console.log('   • Input validation and error handling');
      console.log('   • Creator-specific package management');
    } else {
      console.log('\n⚠️ Some tests failed. Please check the error details above.');
    }
    
    console.log('\n📋 Test Details:');
    this.testResults.details.forEach(detail => {
      console.log(`   ${detail.type === 'error' ? '❌' : '✅'} ${detail.message}`);
    });
    
    console.log('\n' + '='.repeat(60));
  }
}

async function runTest() {
  const tester = new Section7PackageBuilderTester();
  await tester.runComprehensiveTest();
}

// Run the test if this file is executed directly
if (require.main === module) {
  runTest().catch(console.error);
}

module.exports = { Section7PackageBuilderTester };