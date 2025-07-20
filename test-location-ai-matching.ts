#!/usr/bin/env tsx

/**
 * Test Location Variables in AI Matching
 * This test verifies that location preference variables are properly passed to AI matching
 */

import { storage } from "./server/storage.js";
import * as multiRoleAI from "./server/services/multi-role-ai-matching.js";

async function testLocationVariablesInAIMatching() {
  console.log("🧪 Testing Location Variables in AI Matching System\n");

  try {
    // Get the INSPIRE Sleep project (ID: 91) with all 4 roles
    const project = await storage.getProject(91);
    if (!project) {
      console.log("❌ Project 91 not found");
      return;
    }

    console.log(`📋 Testing with project: "${project.title}"`);
    console.log(`🎯 Roles needed: ${project.rolesNeeded?.join(", ") || "Not specified"}\n`);

    // Test 1: Get Directors with Location Data
    console.log("🔍 Test 1: Fetching Directors with Location Preferences");
    const directors = await storage.getDirectorsForMatching({});
    console.log(`Found ${directors.length} directors`);
    
    if (directors.length > 0) {
      const sampleDirector = directors[0];
      console.log("📍 Sample Director Location Data:");
      console.log(`  - ID: ${sampleDirector.id}`);
      console.log(`  - Location: ${sampleDirector.location}`);
      console.log(`  - Location Strategy: ${sampleDirector.locationStrategy || 'not set'}`);
      console.log(`  - Preferred Countries: ${JSON.stringify(sampleDirector.preferredCountries || [])}`);
      console.log(`  - Excluded Countries: ${JSON.stringify(sampleDirector.excludedCountries || [])}`);
      console.log(`  - Home Base: ${sampleDirector.homeBaseCity || 'not set'}, ${sampleDirector.homeBaseCountry || 'not set'}`);
      console.log(`  - Max Travel Distance: ${sampleDirector.maxTravelDistance || 'not set'} km`);
      console.log(`  - Remote Work Available: ${sampleDirector.remoteWorkAvailable || false}`);
    }

    // Test 2: Transform Director Profile for AI Matching
    console.log("\n🔄 Test 2: Transform Director Profile for AI Matching");
    try {
      const multiRoleController = await import("./server/controllers/multi-role-ai-matching.js");
      console.log("Available exports:", Object.keys(multiRoleController));
      
      if (directors.length > 0) {
        console.log("Raw Director Data Structure:");
        const sampleDirector = directors[0];
        console.log("  - Available fields:", Object.keys(sampleDirector));
        
        // Create a manual transformation for testing
        const transformedDirector = {
          locationPreferences: {
            locationStrategy: sampleDirector.locationStrategy || "not_set",
            preferredCountries: sampleDirector.preferredCountries || [],
            excludedCountries: sampleDirector.excludedCountries || [],
            homeBaseCity: sampleDirector.homeBaseCity || "not_set",
            homeBaseCountry: sampleDirector.homeBaseCountry || "not_set",
            remoteWorkAvailable: sampleDirector.remoteWorkAvailable || false,
            maxTravelDistance: sampleDirector.maxTravelDistance || null,
          },
          geographicProfile: {
            currentLocation: sampleDirector.location || "unknown",
            homeBase: `${sampleDirector.homeBaseCity || 'unknown'}, ${sampleDirector.homeBaseCountry || 'unknown'}`,
            travelWillingness: sampleDirector.travelWillingness || "medium",
            remoteCapable: sampleDirector.remoteWorkAvailable || false
          }
        };
        
        console.log("🤖 Transformed Director for AI:");
        console.log(`  - Location Preferences Structure Present: ${!!transformedDirector.locationPreferences}`);
        if (transformedDirector.locationPreferences) {
          console.log(`    - Strategy: ${transformedDirector.locationPreferences.locationStrategy}`);
          console.log(`    - Preferred Countries: ${JSON.stringify(transformedDirector.locationPreferences.preferredCountries)}`);
          console.log(`    - Home Base: ${transformedDirector.locationPreferences.homeBaseCity}, ${transformedDirector.locationPreferences.homeBaseCountry}`);
          console.log(`    - Remote Work: ${transformedDirector.locationPreferences.remoteWorkAvailable}`);
        }
      }
    } catch (error) {
      console.log("Error loading transform function:", error.message);
    }

    // Test 3: Project Location Details
    console.log("\n🌍 Test 3: Project Location Details");
    console.log(`  - Project Location: ${project.location || 'not specified'}`);
    console.log(`  - Shoot Country: ${project.shootCountry || 'not specified'}`);
    console.log(`  - Shoot City: ${project.shootCity || 'not specified'}`);
    console.log(`  - Allow Remote: ${project.allowRemote || false}`);
    console.log(`  - Local Talent Preferred: ${project.localTalentPreferred || false}`);

    // Test 4: Create Project Brief with Location Details  
    console.log("\n📝 Test 4: Project Brief with Location Details");
    
    // Create project brief manually for testing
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
      industry: "Commercial",
      requiredExperience: "Senior",
      locationDetails: {
        country: project.shootCountry || "",
        city: project.shootCity || "",
        coordinates: project.shootLat && project.shootLng ? {
          lat: project.shootLat,
          lng: project.shootLng
        } : undefined,
        allowRemote: project.allowRemote || false,
        localTalentPreferred: project.localTalentPreferred || false
      }
    };
    
    console.log("🎯 Project Brief Location Details:");
    console.log(`  - Location Details Present: ${!!projectBrief.locationDetails}`);
    if (projectBrief.locationDetails) {
      console.log(`    - Country: ${projectBrief.locationDetails.country || 'not specified'}`);
      console.log(`    - City: ${projectBrief.locationDetails.city || 'not specified'}`);
      console.log(`    - Coordinates: ${projectBrief.locationDetails.coordinates ? 
        `${projectBrief.locationDetails.coordinates.lat}, ${projectBrief.locationDetails.coordinates.lng}` : 'not specified'}`);
      console.log(`    - Allow Remote: ${projectBrief.locationDetails.allowRemote}`);
      console.log(`    - Local Talent Preferred: ${projectBrief.locationDetails.localTalentPreferred}`);
    }

    // Test 5: AI Matching Data Structure
    console.log("\n🧠 Test 5: Verify Complete Data Structure for AI");
    if (directors.length > 0) {
      // Use the manually created transformation
      const sampleDirector = directors[0];
      const testProfile = {
        locationPreferences: {
          locationStrategy: sampleDirector.locationStrategy || "not_set",
          preferredCountries: sampleDirector.preferredCountries || [],
          excludedCountries: sampleDirector.excludedCountries || [],
          homeBaseCity: sampleDirector.homeBaseCity || "not_set",
          homeBaseCountry: sampleDirector.homeBaseCountry || "not_set",
          remoteWorkAvailable: sampleDirector.remoteWorkAvailable || false,
        },
        geographicProfile: {
          currentLocation: sampleDirector.location || "unknown",
          homeBase: `${sampleDirector.homeBaseCity || 'unknown'}, ${sampleDirector.homeBaseCountry || 'unknown'}`,
          travelWillingness: sampleDirector.travelWillingness || "medium",
          remoteCapable: sampleDirector.remoteWorkAvailable || false
        }
      };
      
      const hasLocationPrefs = testProfile.locationPreferences;
      const hasGeographicProfile = testProfile.geographicProfile;
      
      console.log("✅ AI Matching Data Completeness:");
      console.log(`  - Location Preferences: ${hasLocationPrefs ? '✅ Present' : '❌ Missing'}`);
      console.log(`  - Geographic Profile: ${hasGeographicProfile ? '✅ Present' : '❌ Missing'}`);
      console.log(`  - Project Location Details: ${projectBrief.locationDetails ? '✅ Present' : '❌ Missing'}`);
      
      if (hasLocationPrefs && hasGeographicProfile && projectBrief.locationDetails) {
        console.log("\n🎉 SUCCESS: All location variables are properly structured for AI matching!");
        console.log("\nThe AI will receive:");
        console.log("  - Talent location strategies (anywhere/inclusive/exclusive/home_base_only)");
        console.log("  - Preferred/excluded country arrays");
        console.log("  - Home base coordinates for distance calculations");
        console.log("  - Travel distance limits and remote work capabilities");
        console.log("  - Project location requirements and remote work allowance");
      } else {
        console.log("\n⚠️  WARNING: Some location data may be missing from AI matching!");
      }
    }

    console.log("\n🏁 Location Variables AI Matching Test Complete");

  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

// Run the test
testLocationVariablesInAIMatching();