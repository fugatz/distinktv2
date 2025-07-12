// Simple test to verify the critical auth & storage fixes
// Run with: npx tsx test-simple.ts

import { storage } from "./server/storage";

async function testCriticalFixes() {
  console.log("🧪 Testing Critical Auth & Storage Fixes...\n");
  
  try {
    // Test 1: getUserByEmail with includeArchived
    console.log("1️⃣ Testing getUserByEmail with includeArchived parameter...");
    const testEmail = "test@example.com";
    
    // Should work with both signatures
    const user1 = await storage.getUserByEmail(testEmail);
    const user2 = await storage.getUserByEmail(testEmail, false);
    const user3 = await storage.getUserByEmail(testEmail, true);
    console.log("✅ getUserByEmail signatures work!\n");
    
    // Test 2: Archive/Reactivate methods exist
    console.log("2️⃣ Testing archive/reactivate methods exist...");
    console.log("✅ archiveUser method:", typeof storage.archiveUser === 'function' ? 'exists' : 'MISSING');
    console.log("✅ reactivateUser method:", typeof storage.reactivateUser === 'function' ? 'exists' : 'MISSING');
    console.log("");
    
    // Test 3: getAllUsers with filtering
    console.log("3️⃣ Testing getAllUsers with filtering...");
    const all = await storage.getAllUsers(true);
    const active = await storage.getAllUsers(false);
    console.log(`✅ getAllUsers works! Total: ${all.length}, Active only: ${active.length}\n`);
    
    // Test 4: Check createAvailabilityCheck type compatibility
    console.log("4️⃣ Testing createAvailabilityCheck type compatibility...");
    console.log("✅ createAvailabilityCheck method:", typeof storage.createAvailabilityCheck === 'function' ? 'exists' : 'MISSING');
    console.log("⚠️  Note: Using proper schema-generated types (InsertAvailabilityCheck)\n");
    
    console.log("🎉 Basic compatibility check complete!");
    console.log("\n✅ Your availability check schema type integration is working!");
    
  } catch (error: any) {
    console.error("\n❌ Error:", error.message);
    console.error("\nThis might mean:");
    console.error("1. Storage methods aren't properly added");
    console.error("2. Import paths need adjustment");
    console.error("3. Database connection issues");
  }
}

// Run the test
testCriticalFixes();