import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as AppleStrategy } from "passport-apple";
import { Express } from "express";
import { storage } from "./storage";

// Helper to extract user info from different providers
function extractUserInfo(profile: any, provider: string) {
  let email, firstName, lastName, profileImageUrl, providerId;

  if (provider === "google") {
    email = profile.emails?.[0]?.value;
    firstName = profile.name?.givenName;
    lastName = profile.name?.familyName;
    profileImageUrl = profile.photos?.[0]?.value;
    providerId = profile.id;
  } else if (provider === "apple") {
    email = profile.email;
    firstName = profile.name?.firstName;
    lastName = profile.name?.lastName;
    providerId = profile.id;
    // Apple doesn't provide a profile image
    profileImageUrl = null;
  }

  return {
    email,
    firstName,
    lastName,
    profileImageUrl,
    providerId
  };
}

// Setup social login providers (Google, Apple)
export function setupSocialProviders(app: Express) {
  // Ensure we have the required environment variables
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.warn("Google auth credentials not provided. Google auth will not work.");
  } else {
    // Google OAuth setup
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: "/api/auth/google/callback",
          scope: ["profile", "email"]
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Extract user info
            const { email, firstName, lastName, profileImageUrl, providerId } = 
              extractUserInfo(profile, "google");
            
            // Store in our database as a Google-authenticated user
            if (email) {
              const user = await storage.upsertProviderUser({
                provider: "google",
                providerId,
                email,
                firstName,
                lastName,
                profileImageUrl
              });
              
              return done(null, {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                profileImageUrl: user.profileImageUrl,
                provider: "google"
              });
            } else {
              return done(new Error("No email found in Google profile"));
            }
          } catch (error) {
            console.error("Error during Google authentication:", error);
            return done(error as Error);
          }
        }
      )
    );
  }

  // Apple Sign In setup
  if (!process.env.APPLE_CLIENT_ID || !process.env.APPLE_TEAM_ID || !process.env.APPLE_KEY_ID || !process.env.APPLE_PRIVATE_KEY) {
    console.warn("Apple auth credentials not provided. Apple auth will not work.");
  } else {
    passport.use(
      new AppleStrategy(
        {
          clientID: process.env.APPLE_CLIENT_ID,
          teamID: process.env.APPLE_TEAM_ID,
          keyID: process.env.APPLE_KEY_ID,
          privateKeyLocation: process.env.APPLE_PRIVATE_KEY,
          callbackURL: "/api/auth/apple/callback",
          scope: ["name", "email"]
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Extract user info
            const { email, firstName, lastName, profileImageUrl, providerId } = 
              extractUserInfo(profile, "apple");
              
            // Store in our database as an Apple-authenticated user
            if (email) {
              const user = await storage.upsertProviderUser({
                provider: "apple",
                providerId,
                email,
                firstName,
                lastName,
                profileImageUrl
              });
              
              return done(null, {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                profileImageUrl: user.profileImageUrl,
                provider: "apple"
              });
            } else {
              return done(new Error("No email found in Apple profile"));
            }
          } catch (error) {
            console.error("Error during Apple authentication:", error);
            return done(error as Error);
          }
        }
      )
    );
  }

  // Google auth route
  app.get(
    "/api/auth/google",
    passport.authenticate("google", { scope: ["profile", "email"] })
  );

  // Google auth callback
  app.get(
    "/api/auth/google/callback",
    passport.authenticate("google", {
      failureRedirect: "/auth?error=google-auth-failed"
    }),
    (req, res) => {
      // Redirect to role selection after successful auth
      res.redirect("/replit-auth");
    }
  );

  // Apple auth route
  app.get(
    "/api/auth/apple",
    passport.authenticate("apple", { scope: ["name", "email"] })
  );

  // Apple auth callback
  app.get(
    "/api/auth/apple/callback",
    passport.authenticate("apple", {
      failureRedirect: "/auth?error=apple-auth-failed"
    }),
    (req, res) => {
      // Redirect to role selection after successful auth
      res.redirect("/replit-auth");
    }
  );
}