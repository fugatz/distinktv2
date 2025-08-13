import type { Express } from "express";

export function registerUnifiedAuthRoutes(app: Express) {
  // Removed duplicate /api/me endpoint - now using canonical /api/auth/me with redirect shim
  // This function is kept for potential future unified auth features
}