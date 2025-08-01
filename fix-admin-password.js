/**
 * Fix Admin Password Hash
 * Updates admin user with proper bcrypt hash for consistent authentication
 */

import bcrypt from 'bcrypt';
import { storage } from './server/storage.js';

async function fixAdminPassword() {
  console.log("🔑 Fixing admin password hash...");
  
  try {
    // Generate new bcrypt hash for admin password
    const adminPassword = "Admin1234!";
    const bcryptHash = await bcrypt.hash(adminPassword, 10);
    
    console.log("Generated bcrypt hash:", bcryptHash.substring(0, 20) + "...");
    
    // Update admin user with new hash
    const adminEmail = "admin@distinkt.co";
    const adminUser = await storage.getUserByEmail(adminEmail);
    
    if (!adminUser) {
      console.log("❌ Admin user not found");
      return;
    }
    
    console.log("Current password hash:", adminUser.password.substring(0, 20) + "...");
    
    // Update with new bcrypt hash
    await storage.updateUser(adminUser.id, {
      password: bcryptHash
    });
    
    console.log("✅ Admin password updated successfully");
    
    // Test the new password
    const testMatch = await bcrypt.compare(adminPassword, bcryptHash);
    console.log("✅ Password verification test:", testMatch ? "PASS" : "FAIL");
    
    // Also create a test user for additional testing
    const testUserEmail = "testuser@example.com";
    const testPassword = "testpassword123";
    const testHash = await bcrypt.hash(testPassword, 10);
    
    // Check if test user exists
    const existingTestUser = await storage.getUserByEmail(testUserEmail);
    if (existingTestUser) {
      await storage.updateUser(existingTestUser.id, {
        password: testHash
      });
      console.log("✅ Test user password updated");
    } else {
      // Create test user
      const testUser = await storage.createUser({
        name: "Test User",
        email: testUserEmail,
        password: testHash,
        role: "client",
        verified: true,
        status: "active",
        profileImageUrl: null,
        urlSlug: null,
        onesignalPlayerIds: null,
        onesignalExternalId: null,
        pushOptInStatus: false,
        pushOptInDate: null,
        lastNotificationSentAt: null,
      });
      console.log("✅ Test user created with ID:", testUser.id);
    }
    
    console.log("\n📋 Updated Credentials:");
    console.log("Admin: admin@distinkt.co / Admin1234!");
    console.log("Test:  testuser@example.com / testpassword123");
    
  } catch (error) {
    console.error("❌ Error fixing password:", error);
  }
}

fixAdminPassword();