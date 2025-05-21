import express from "express";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";

const router = express.Router();

// Return the currently authenticated user
router.get("/me", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const user = await storage.getReplitUser(userId);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json(user);
  } catch (error) {
    console.error("Error retrieving authenticated user:", error);
    res.status(500).json({ message: "Failed to retrieve user information" });
  }
});

export default router;