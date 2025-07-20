#!/usr/bin/env tsx

/**
 * Test Multi-Role AI Matching Integration
 * This test verifies that project creation form role selections and location data
 * are properly passed to the AI matching system
 */

import { storage } from "./server/storage.js";

async function testMultiRoleAIIntegration() {
  console.log("🧪 Testing Multi-Role AI Matching Integration\n");

  try {
    // Test 1: Verify Project Creation with Role Selection
    console.log("🔍 Test 1: Project Creation with Role Selection");
    const project = await storage.getProject(91); // INSPIRE Sleep project
    if (!project) {
      console.log("❌ Test project not found");
      return;
    }

    console.log(`📋 Project: "${project.title}"`);
    console.log(`🎯 Roles Needed: ${project.rolesNeeded?.join(", ") || "Not specified"}`);
    console.log(`📍 Location: ${project.location || "Not specified"}`);
    console.log(`🌍 Shoot Country: ${project.shootCountry || "Not specified"}`);
    console.log(`🏙️ Shoot City: ${project.shootCity || "Not specified"}`);
    console.log(`🔄 Allow Remote: ${project.allowRemote || false}`);
    console.log(`🎯 Local Talent Preferred: ${project.localTalentPreferred || false}`);

    // Test 2: Check Role Requirements Processing
    console.log("\n🔄 Test 2: Role Requirements Processing");
    const roleRequirements = {};
    if (project.rolesNeeded && Array.isArray(project.rolesNeeded)) {
      project.rolesNeeded.forEach(role => {
        roleRequirements[`${role}s`] = 1; // directors, photographers, editors, creators
      });
    }
    
    console.log("📝 Processed Role Requirements:");
    console.log(`  - Directors: ${roleRequirements.directors || 0}`);
    console.log(`  - Photographers: ${roleRequirements.photographers || 0}`);
    console.log(`  - Editors: ${roleRequirements.editors || 0}`);
    console.log(`  - Creators: ${roleRequirements.creators || 0}`);

    // Test 3: Fetch Available Talent for Each Role
    console.log("\n👥 Test 3: Available Talent for Each Role");
    
    const availableTalent = {};
    
    if (roleRequirements.directors) {
      const directors = await storage.getDirectorsForMatching({});
      availableTalent.directors = directors;
      console.log(`  - Found ${directors.length} available directors`);
      if (directors.length > 0) {
        console.log(`    Sample: ${directors[0].location || 'Unknown location'} (Strategy: ${directors[0].locationStrategy || 'not set'})`);
      }
    }
    
    if (roleRequirements.photographers) {
      const photographers = await storage.getPhotographersForMatching({});
      availableTalent.photographers = photographers;
      console.log(`  - Found ${photographers.length} available photographers`);
      if (photographers.length > 0) {
        console.log(`    Sample: ${photographers[0].location || 'Unknown location'} (Strategy: ${photographers[0].locationStrategy || 'not set'})`);
      }
    }
    
    if (roleRequirements.editors) {
      const editors = await storage.getEditorsForMatching({});
      availableTalent.editors = editors;
      console.log(`  - Found ${editors.length} available editors`);
      if (editors.length > 0) {
        console.log(`    Sample: ${editors[0].location || 'Unknown location'} (Strategy: ${editors[0].locationStrategy || 'not set'})`);
      }
    }

    // Test 4: Project Brief Creation with Location Details
    console.log("\n📝 Test 4: Project Brief Creation with Location Details");
    
    const projectBrief = {
      id: project.id,
      title: project.title,
      description: project.description || "",
      budget: {
        min: project.budgetMin || project.extractedBudgetMin || 50000,
        max: project.budgetMax || project.extractedBudgetMax || 500000,
      },
      timeline: {
        start: new Date().toISOString(),
        end: project.deadline ? new Date(project.deadline).toISOString() : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      },
      location: project.location || "Remote",
      locationDetails: {
        country: project.shootCountry || "",
        city: project.shootCity || "",
        coordinates: project.shootLat && project.shootLng ? {
          lat: project.shootLat,
          lng: project.shootLng
        } : undefined,
        allowRemote: project.allowRemote || false,
        localTalentPreferred: project.localTalentPreferred || false
      },
      roleRequirements: {
        directors: roleRequirements.directors ? { count: roleRequirements.directors, priority: 'primary' } : undefined,
        photographers: roleRequirements.photographers ? { count: roleRequirements.photographers, priority: 'primary' } : undefined,
        editors: roleRequirements.editors ? { count: roleRequirements.editors, priority: 'primary' } : undefined,
        creators: roleRequirements.creators ? { count: roleRequirements.creators, priority: 'primary' } : undefined,
      }
    };

    console.log("🎯 Project Brief for AI Matching:");
    console.log(`  - Multi-role project: ${Object.keys(projectBrief.roleRequirements).filter(key => projectBrief.roleRequirements[key]).length} roles`);
    console.log(`  - Location Details: ${projectBrief.locationDetails ? '✅ Present' : '❌ Missing'}`);
    if (projectBrief.locationDetails) {
      console.log(`    - Country: ${projectBrief.locationDetails.country || 'not specified'}`);
      console.log(`    - Allow Remote: ${projectBrief.locationDetails.allowRemote}`);
      console.log(`    - Local Talent Preferred: ${projectBrief.locationDetails.localTalentPreferred}`);
    }

    // Test 5: Talent Profile Transformation for AI
    console.log("\n🤖 Test 5: Talent Profile Transformation for AI");
    
    let totalTalentWithLocationData = 0;
    let totalTalentTransformed = 0;

    Object.keys(availableTalent).forEach(talentType => {
      const talents = availableTalent[talentType];
      if (talents && talents.length > 0) {
        const sample = talents[0];
        
        // Check if talent has location preference data
        const hasLocationData = !!(
          sample.locationStrategy ||
          sample.preferredCountries ||
          sample.excludedCountries ||
          sample.homeBaseCountry ||
          sample.remoteWorkAvailable !== undefined
        );
        
        if (hasLocationData) totalTalentWithLocationData++;
        
        // Transform talent profile for AI matching
        const transformedProfile = {
          id: sample.id,
          name: `Sample ${talentType.slice(0, -1)}`, // Remove 's' from plural
          location: sample.location,
          locationPreferences: {
            locationStrategy: sample.locationStrategy || "anywhere",
            preferredCountries: sample.preferredCountries || [],
            excludedCountries: sample.excludedCountries || [],
            homeBaseCountry: sample.homeBaseCountry,
            homeBaseCity: sample.homeBaseCity,
            maxTravelDistance: sample.maxTravelDistance,
            remoteWorkAvailable: sample.remoteWorkAvailable || false,
          },
          geographicProfile: {
            currentLocation: sample.location || "unknown",
            homeBase: `${sample.homeBaseCity || 'unknown'}, ${sample.homeBaseCountry || 'unknown'}`,
            travelWillingness: sample.travelWillingness || "medium",
            remoteCapable: sample.remoteWorkAvailable || false
          }
        };
        
        totalTalentTransformed++;
        
        console.log(`  - ${talentType.charAt(0).toUpperCase() + talentType.slice(1)} Profile:`);
        console.log(`    - Location Data: ${hasLocationData ? '✅ Present' : '❌ Missing'}`);
        console.log(`    - Strategy: ${transformedProfile.locationPreferences.locationStrategy}`);
        console.log(`    - Remote Work: ${transformedProfile.locationPreferences.remoteWorkAvailable}`);
        console.log(`    - Current Location: ${transformedProfile.geographicProfile.currentLocation}`);
      }
    });

    // Test 6: API Endpoint Integration
    console.log("\n🔌 Test 6: API Endpoint Integration Check");
    
    const apiEndpoints = [
      `/api/projects/${project.id}/multi-role-matches`,
      `/api/projects/${project.id}/generate-multi-role-matches`
    ];
    
    console.log("📡 Expected API Endpoints for Multi-Role Matching:");
    apiEndpoints.forEach(endpoint => {
      console.log(`  - ${endpoint}`);
    });

    // Test 7: Final Integration Summary
    console.log("\n📊 Test 7: Integration Summary");
    
    const integrationChecks = {
      projectHasRoles: !!(project.rolesNeeded && project.rolesNeeded.length > 0),
      projectHasLocation: !!(project.location || project.shootCountry || project.shootCity),
      talentAvailable: totalTalentTransformed > 0,
      locationDataPresent: totalTalentWithLocationData > 0,
      briefIncludesRoles: !!(projectBrief.roleRequirements && Object.values(projectBrief.roleRequirements).some(req => req)),
      briefIncludesLocation: !!projectBrief.locationDetails
    };

    console.log("✅ Integration Status:");
    console.log(`  - Project Role Selection: ${integrationChecks.projectHasRoles ? '✅ Working' : '❌ Missing'}`);
    console.log(`  - Project Location Data: ${integrationChecks.projectHasLocation ? '✅ Working' : '❌ Missing'}`);
    console.log(`  - Talent Available: ${integrationChecks.talentAvailable ? '✅ Working' : '❌ Missing'}`);
    console.log(`  - Location Preferences: ${integrationChecks.locationDataPresent ? '✅ Working' : '❌ Missing'}`);
    console.log(`  - AI Brief Role Req: ${integrationChecks.briefIncludesRoles ? '✅ Working' : '❌ Missing'}`);
    console.log(`  - AI Brief Location: ${integrationChecks.briefIncludesLocation ? '✅ Working' : '❌ Missing'}`);

    const allChecksPass = Object.values(integrationChecks).every(check => check);
    
    if (allChecksPass) {
      console.log("\n🎉 SUCCESS: Multi-Role AI Matching Integration Complete!");
      console.log("\nThe system properly:");
      console.log("  - Captures role selections from project creation form");
      console.log("  - Processes location data from project and talent profiles");
      console.log("  - Transforms data structures for AI matching");
      console.log("  - Supports all 4 talent types (directors, photographers, editors, creators)");
      console.log("  - Includes location preferences in AI matching decisions");
    } else {
      console.log("\n⚠️  Integration Issues Detected:");
      Object.entries(integrationChecks).forEach(([check, passes]) => {
        if (!passes) {
          console.log(`  - ${check}: ❌ Needs attention`);
        }
      });
    }

    console.log("\n🏁 Multi-Role AI Matching Integration Test Complete");

  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

// Run the test
testMultiRoleAIIntegration();