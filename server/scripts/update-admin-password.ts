import bcrypt from "bcrypt";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

async function updateAdminPassword() {
  try {
    console.log("Starting admin password update...");
    
    // Find admin user
    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "admin@distinkt.co"));
    
    if (!adminUser) {
      console.error("Admin user not found!");
      return;
    }
    
    console.log("Found admin user with ID:", adminUser.id);
    
    // Generate a bcrypt hash for 'admin123'
    const bcryptHash = bcrypt.hashSync("admin123", 10);
    console.log("Generated bcrypt hash:", bcryptHash);
    
    // Update the admin user with the new password
    await db
      .update(users)
      .set({ password: bcryptHash })
      .where(eq(users.id, adminUser.id));
    
    console.log("Admin password updated successfully!");
  } catch (error) {
    console.error("Error updating admin password:", error);
  } finally {
    process.exit(0);
  }
}

updateAdminPassword();