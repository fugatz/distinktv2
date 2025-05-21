import { Router } from "express";
import { isAuthenticated } from "../replitAuth";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { replitUsers } from "@shared/schema";

const router = Router();

// Get authenticated user information
router.get("/me", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Get user from replitUsers table
    const [user] = await db.select().from(replitUsers).where(eq(replitUsers.id, userId));
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Return user data
    res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: "Failed to fetch user" });
  }
});

export default router;