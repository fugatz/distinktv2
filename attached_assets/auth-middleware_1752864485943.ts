import { Request, Response, NextFunction } from 'express';
import { db } from './db';
import { eq } from 'drizzle-orm';
import { users, projects, companyMembers, clientProfiles, directorProfiles, photographerProfiles, editorProfiles, creatorProfiles } from './schema';
import jwt from 'jsonwebtoken';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email: string;
        role?: string;
        profileId?: number;
      };
    }
  }
}

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Token verification interface
interface TokenPayload {
  userId: number;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Verify JWT token and attach user to request
 */
export async function verifyToken(req: Request, res: Response, next: NextFunction) {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : authHeader;

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'No token provided'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;

    // Get user from database
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId));

    if (!user) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'User not found'
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        error: 'Account inactive',
        message: 'Your account is not active'
      });
    }

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role || undefined
    };

    // Get profile ID based on role
    if (user.role) {
      const profileId = await getUserProfileId(user.id, user.role);
      if (profileId) {
        req.user.profileId = profileId;
      }
    }

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Your session has expired. Please login again.'
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'The provided token is invalid'
      });
    }

    console.error('Token verification error:', error);
    return res.status(500).json({
      error: 'Authentication error',
      message: 'Failed to verify authentication'
    });
  }
}

/**
 * Require authentication middleware
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  return verifyToken(req, res, next);
}

/**
 * Require specific user roles
 */
export function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // First verify token
    await verifyToken(req, res, async () => {
      if (!req.user) {
        return res.status(401).json({
          error: 'Authentication required'
        });
      }

      // Check if user has required role
      if (!req.user.role || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          error: 'Insufficient permissions',
          message: `This action requires one of the following roles: ${allowedRoles.join(', ')}`
        });
      }

      next();
    });
  };
}

/**
 * Check if user owns or has access to a project
 */
export async function requireProjectAccess(req: Request, res: Response, next: NextFunction) {
  try {
    // First verify token
    await verifyToken(req, res, async () => {
      if (!req.user) {
        return res.status(401).json({
          error: 'Authentication required'
        });
      }

      const projectId = parseInt(req.params.projectId || req.params.id);
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({
          error: 'Invalid request',
          message: 'Project ID is required'
        });
      }

      // Get project details
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      if (!project) {
        return res.status(404).json({
          error: 'Project not found'
        });
      }

      // Check access based on user role
      const hasAccess = await checkProjectAccess(req.user.id, projectId, req.user.role);

      if (!hasAccess) {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You do not have access to this project'
        });
      }

      next();
    });
  } catch (error) {
    console.error('Project access check error:', error);
    return res.status(500).json({
      error: 'Authorization error',
      message: 'Failed to verify project access'
    });
  }
}

/**
 * Rate limiting middleware
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(options: {
  windowMs?: number;
  max?: number;
  message?: string;
} = {}) {
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 minutes default
  const max = options.max || 100; // 100 requests default
  const message = options.message || 'Too many requests';

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    
    const limit = rateLimitMap.get(key);
    
    if (!limit || now > limit.resetTime) {
      rateLimitMap.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return next();
    }

    if (limit.count >= max) {
      const retryAfter = Math.ceil((limit.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter);
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message,
        retryAfter
      });
    }

    limit.count++;
    next();
  };
}

/**
 * Optional authentication - attaches user if token is provided
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : authHeader;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId));

    if (user && user.status === 'active') {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role || undefined
      };
    }
  } catch (error) {
    // Ignore errors in optional auth
    console.debug('Optional auth failed:', error);
  }

  next();
}

/**
 * Helper function to get user profile ID based on role
 */
async function getUserProfileId(userId: number, role: string): Promise<number | null> {
  try {
    switch (role) {
      case 'client': {
        const [profile] = await db
          .select({ id: clientProfiles.id })
          .from(clientProfiles)
          .where(eq(clientProfiles.userId, userId));
        return profile?.id || null;
      }
      case 'director': {
        const [profile] = await db
          .select({ id: directorProfiles.id })
          .from(directorProfiles)
          .where(eq(directorProfiles.userId, userId));
        return profile?.id || null;
      }
      case 'photographer': {
        const [profile] = await db
          .select({ id: photographerProfiles.id })
          .from(photographerProfiles)
          .where(eq(photographerProfiles.userId, userId));
        return profile?.id || null;
      }
      case 'editor': {
        const [profile] = await db
          .select({ id: editorProfiles.id })
          .from(editorProfiles)
          .where(eq(editorProfiles.userId, userId));
        return profile?.id || null;
      }
      case 'creator': {
        const [profile] = await db
          .select({ id: creatorProfiles.id })
          .from(creatorProfiles)
          .where(eq(creatorProfiles.userId, userId));
        return profile?.id || null;
      }
      default:
        return null;
    }
  } catch (error) {
    console.error('Error getting user profile ID:', error);
    return null;
  }
}

/**
 * Check if user has access to a specific project
 */
async function checkProjectAccess(userId: number, projectId: number, userRole?: string): Promise<boolean> {
  try {
    // Admin users have access to all projects
    if (userRole === 'admin') {
      return true;
    }

    // Check if user created the project
    const [project] = await db
      .select({ createdBy: projects.createdBy })
      .from(projects)
      .where(eq(projects.id, projectId));

    if (project?.createdBy === userId) {
      return true;
    }

    // Check if user is a company member with access
    if (userRole === 'client') {
      const [clientProfile] = await db
        .select({ companyId: clientProfiles.companyId })
        .from(clientProfiles)
        .where(eq(clientProfiles.userId, userId));

      if (clientProfile?.companyId) {
        const [member] = await db
          .select()
          .from(companyMembers)
          .where(
            eq(companyMembers.userId, userId),
            eq(companyMembers.companyId, clientProfile.companyId)
          );

        if (member) {
          return true;
        }
      }
    }

    // Check if user is involved in the project as talent
    // This would be checked through project-specific tables like shortlists, treatments, etc.
    // For now, we'll return false for non-admin, non-owner users
    return false;
  } catch (error) {
    console.error('Error checking project access:', error);
    return false;
  }
}

/**
 * Generate JWT token for user
 */
export function generateToken(userId: number, email: string): string {
  const payload: TokenPayload = {
    userId,
    email
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  });
}

/**
 * Refresh JWT token
 */
export async function refreshToken(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token required'
      });
    }

    // Verify refresh token (you would typically store these in a database)
    const decoded = jwt.verify(refreshToken, JWT_SECRET) as TokenPayload;

    // Generate new access token
    const newToken = generateToken(decoded.userId, decoded.email);

    res.status(200).json({
      token: newToken,
      expiresIn: JWT_EXPIRES_IN
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      error: 'Invalid refresh token'
    });
  }
}