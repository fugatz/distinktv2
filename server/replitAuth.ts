import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

// Ensure we have the necessary environment variables
if (!process.env.REPLIT_DOMAINS) {
  console.warn("Environment variable REPLIT_DOMAINS not provided. Replit auth will not work properly.");
}

// Cache the OpenID configuration to avoid frequent network requests
const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 } // Cache for 1 hour
);

// Create a session that works with PostgreSQL
export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  return session({
    secret: process.env.SESSION_SECRET || "distinkt-session-secret", // Fallback only for development
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  });
}

// Update the user session with token information
function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

// Create or update a user in our database from the Replit claims
async function upsertUser(
  claims: any,
) {
  try {
    return await storage.upsertUser({
      id: claims["sub"],
      email: claims["email"],
      firstName: claims["first_name"],
      lastName: claims["last_name"],
      profileImageUrl: claims["profile_image_url"]
      // Removed role field - not part of ReplitUser schema
    });
  } catch (error) {
    console.error("Error upserting user from Replit claims:", error);
    throw error;
  }
}

// Setup the authentication routes and middleware
export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    try {
      // Persist user data in database and get the database user record
      const dbUser = await upsertUser(tokens.claims());
      
      // Create the user object with claims and session info for temporary use
      const sessionUser: any = {};
      updateUserSession(sessionUser, tokens);
      
      // Pass the DATABASE user to Passport (not the session user)
      // This ensures proper serialization uses the database user ID
      verified(null, dbUser);
    } catch (error) {
      console.error("Error during authentication verification:", error);
      verified(error as Error);
    }
  };

  // Setup a strategy for each domain in REPLIT_DOMAINS
  if (process.env.REPLIT_DOMAINS) {
    for (const domain of process.env.REPLIT_DOMAINS.split(",")) {
      const strategy = new Strategy(
        {
          name: `replitauth:${domain}`,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
    }
  }

  // Note: User serialization/deserialization is handled in server/auth.ts
  // This avoids conflicts with the proper database-lookup serialization

  // Login route - redirects to Replit for authentication
  app.get("/api/login", (req, res, next) => {
    if (!process.env.REPLIT_DOMAINS) {
      return res.status(500).json({ message: "Replit auth is not configured" });
    }
    
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  // Callback route - handles the return from Replit authentication
  app.get("/api/callback", (req, res, next) => {
    if (!process.env.REPLIT_DOMAINS) {
      return res.status(500).json({ message: "Replit auth is not configured" });
    }
    
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/replit-auth",
      failureRedirect: "/replit-auth?error=true",
    })(req, res, next);
  });

  // User data endpoint for Replit authenticated users
  app.get("/api/auth/me", isAuthenticated, (req, res) => {
    const user = req.user as any;
    if (!user || !user.claims) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Return user information from the claims
    return res.json({
      id: user.claims.sub,
      email: user.claims.email,
      firstName: user.claims.first_name,
      lastName: user.claims.last_name,
      profileImageUrl: user.claims.profile_image_url
    });
  });
  
  // Logout route - clears the session and redirects to Replit for logout
  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      if (!process.env.REPLIT_DOMAINS) {
        return res.redirect("/");
      }
      
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

// Middleware to ensure a user is authenticated
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user?.expires_at) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  // Token has expired, try to refresh
  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    return res.status(401).json({ message: "Session expired" });
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    console.error("Error refreshing token:", error);
    return res.status(401).json({ message: "Authentication failed" });
  }
};