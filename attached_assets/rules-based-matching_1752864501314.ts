import { db } from './db';
import { eq, and, or, gte, lte, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  projectRoleRequirements, 
  directorProfiles, 
  photographerProfiles, 
  editorProfiles, 
  creatorProfiles,
  users,
  creativeAvailabilityChecks,
  UserRole
} from './schema';

// Interface for match result
export interface TalentMatch {
  talentId: number;
  role: UserRole;
  matchScore: number;
  matchReasons: string[];
  matchFactors: {
    budget: number;
    location: number;
    experience: number;
    skills: number;
    availability: number;
  };
  profile: any;
  user: any;
}

// Interface for matching options
export interface MatchingOptions {
  limit?: number;
  offset?: number;
  minScore?: number;
  roles?: UserRole[];
  budgetTolerance?: number;
  locationRadius?: number;
  requireExactSkills?: boolean;
  includeUnavailable?: boolean;
}

// Profile table mapping
const PROFILE_TABLE_MAP = {
  director: directorProfiles,
  photographer: photographerProfiles,
  editor: editorProfiles,
  creator: creatorProfiles
} as const;

// Valid talent roles (excluding client, admin, team_member)
const TALENT_ROLES: UserRole[] = ['director', 'photographer', 'editor', 'creator'];

/**
 * Enhanced rules-based matching algorithm
 * Supports multi-role matching with dynamic table selection
 */
export class RulesBasedMatcher {
  
  /**
   * Main matching function - finds talent matches for a project
   */
  async findMatches(projectId: number, options: MatchingOptions = {}): Promise<TalentMatch[]> {
    const {
      limit = 50,
      offset = 0,
      minScore = 0.5,
      roles = TALENT_ROLES,
      budgetTolerance = 0.15,
      locationRadius = 50,
      requireExactSkills = false,
      includeUnavailable = false
    } = options;

    // Get project details
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    // Get project role requirements
    const roleRequirements = await db
      .select()
      .from(projectRoleRequirements)
      .where(eq(projectRoleRequirements.projectId, projectId));

    if (roleRequirements.length === 0) {
      throw new Error(`No role requirements found for project ${projectId}`);
    }

    // Filter role requirements based on requested roles
    const filteredRequirements = roleRequirements.filter(req => 
      roles.includes(req.role as UserRole) && TALENT_ROLES.includes(req.role as UserRole)
    );

    // Find matches for each role requirement
    const allMatches: TalentMatch[] = [];
    
    for (const requirement of filteredRequirements) {
      const roleMatches = await this.findMatchesForRole(
        projectId,
        requirement,
        {
          budgetTolerance,
          locationRadius,
          requireExactSkills,
          includeUnavailable
        }
      );
      
      allMatches.push(...roleMatches);
    }

    // Sort by match score and apply pagination
    const sortedMatches = allMatches
      .filter(match => match.matchScore >= minScore)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(offset, offset + limit);

    return sortedMatches;
  }

  /**
   * Find matches for a specific role requirement
   */
  private async findMatchesForRole(
    projectId: number,
    requirement: any,
    options: {
      budgetTolerance: number;
      locationRadius: number;
      requireExactSkills: boolean;
      includeUnavailable: boolean;
    }
  ): Promise<TalentMatch[]> {
    const { role } = requirement;
    const profileTable = PROFILE_TABLE_MAP[role as keyof typeof PROFILE_TABLE_MAP];
    
    if (!profileTable) {
      console.warn(`No profile table found for role: ${role}`);
      return [];
    }

    // Build base query for the specific role
    const baseQuery = db
      .select({
        // Profile fields (dynamic based on role)
        profile: profileTable,
        // User fields
        user: users,
        // Availability status
        availability: creativeAvailabilityChecks
      })
      .from(profileTable)
      .innerJoin(users, eq(profileTable.userId, users.id))
      .leftJoin(
        creativeAvailabilityChecks,
        and(
          eq(creativeAvailabilityChecks.userId, users.id),
          eq(creativeAvailabilityChecks.projectId, projectId)
        )
      );

    // Apply filters
    const conditions = [];

    // Budget filtering
    if (requirement.budgetMin || requirement.budgetMax) {
      const budgetConditions = this.buildBudgetConditions(
        requirement,
        options.budgetTolerance,
        profileTable
      );
      if (budgetConditions.length > 0) {
        conditions.push(or(...budgetConditions));
      }
    }

    // Location filtering
    if (requirement.location) {
      const locationConditions = this.buildLocationConditions(
        requirement,
        options.locationRadius,
        profileTable
      );
      if (locationConditions.length > 0) {
        conditions.push(or(...locationConditions));
      }
    }

    // Experience level filtering
    if (requirement.experienceLevelRequired) {
      conditions.push(
        eq(profileTable.experienceLevel, requirement.experienceLevelRequired)
      );
    }

    // Availability filtering
    if (!options.includeUnavailable) {
      conditions.push(
        or(
          eq(creativeAvailabilityChecks.status, 'available'),
          sql`${creativeAvailabilityChecks.id} IS NULL` // No availability check = assumed available
        )
      );
    }

    // Apply all conditions
    const query = conditions.length > 0 
      ? baseQuery.where(and(...conditions))
      : baseQuery;

    // Execute query
    const results = await query;

    // Calculate match scores and build match objects
    const matches: TalentMatch[] = [];
    
    for (const result of results) {
      const matchScore = this.calculateMatchScore(result.profile, result.user, requirement);
      const matchReasons = this.generateMatchReasons(result.profile, result.user, requirement);
      const matchFactors = this.calculateMatchFactors(result.profile, result.user, requirement);

      matches.push({
        talentId: result.profile.id,
        role: role as UserRole,
        matchScore,
        matchReasons,
        matchFactors,
        profile: result.profile,
        user: result.user
      });
    }

    return matches;
  }

  /**
   * Build budget compatibility conditions
   */
  private buildBudgetConditions(requirement: any, tolerance: number, profileTable: any) {
    const conditions = [];
    
    if (requirement.budgetMin && requirement.budgetMax) {
      // Project has budget range
      const toleranceAmount = (requirement.budgetMax - requirement.budgetMin) * tolerance;
      
      conditions.push(
        and(
          lte(profileTable.budgetMin, requirement.budgetMax + toleranceAmount),
          gte(profileTable.budgetMax, requirement.budgetMin - toleranceAmount)
        )
      );
    } else if (requirement.budgetMax) {
      // Project has max budget only
      const toleranceAmount = requirement.budgetMax * tolerance;
      
      conditions.push(
        lte(profileTable.budgetMin, requirement.budgetMax + toleranceAmount)
      );
    } else if (requirement.budgetMin) {
      // Project has min budget only
      const toleranceAmount = requirement.budgetMin * tolerance;
      
      conditions.push(
        gte(profileTable.budgetMax, requirement.budgetMin - toleranceAmount)
      );
    }

    return conditions;
  }

  /**
   * Build location matching conditions
   */
  private buildLocationConditions(requirement: any, radius: number, profileTable: any) {
    const conditions = [];
    
    if (requirement.location) {
      // Exact location match
      conditions.push(eq(profileTable.location, requirement.location));
      
      // Remote work capability
      if (profileTable.remoteWorkCapable) {
        conditions.push(eq(profileTable.remoteWorkCapable, true));
      }
      
      // Willing to travel
      if (profileTable.willingToTravel) {
        conditions.push(eq(profileTable.willingToTravel, true));
      }
    }

    return conditions;
  }

  /**
   * Calculate overall match score (0-1)
   */
  private calculateMatchScore(profile: any, user: any, requirement: any): number {
    const factors = this.calculateMatchFactors(profile, user, requirement);
    
    // Weighted average of factors
    const weights = {
      budget: 0.3,
      location: 0.25,
      experience: 0.2,
      skills: 0.15,
      availability: 0.1
    };

    let totalScore = 0;
    let totalWeight = 0;

    Object.entries(factors).forEach(([factor, score]) => {
      const weight = weights[factor as keyof typeof weights];
      if (weight && score !== null) {
        totalScore += score * weight;
        totalWeight += weight;
      }
    });

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  /**
   * Calculate individual match factors
   */
  private calculateMatchFactors(profile: any, user: any, requirement: any) {
    return {
      budget: this.calculateBudgetScore(profile, requirement),
      location: this.calculateLocationScore(profile, requirement),
      experience: this.calculateExperienceScore(profile, requirement),
      skills: this.calculateSkillsScore(profile, requirement),
      availability: this.calculateAvailabilityScore(profile, requirement)
    };
  }

  /**
   * Calculate budget compatibility score (0-1)
   */
  private calculateBudgetScore(profile: any, requirement: any): number {
    if (!requirement.budgetMin && !requirement.budgetMax) return 1;
    if (!profile.budgetMin && !profile.budgetMax) return 0.5;

    const projectMin = requirement.budgetMin || 0;
    const projectMax = requirement.budgetMax || Number.MAX_SAFE_INTEGER;
    const talentMin = profile.budgetMin || 0;
    const talentMax = profile.budgetMax || Number.MAX_SAFE_INTEGER;

    // Calculate overlap
    const overlapMin = Math.max(projectMin, talentMin);
    const overlapMax = Math.min(projectMax, talentMax);

    if (overlapMin > overlapMax) return 0; // No overlap

    // Calculate score based on overlap percentage
    const projectRange = projectMax - projectMin;
    const talentRange = talentMax - talentMin;
    const overlapRange = overlapMax - overlapMin;

    if (projectRange === 0 && talentRange === 0) return 1;
    if (projectRange === 0) return overlapRange / talentRange;
    if (talentRange === 0) return overlapRange / projectRange;

    return overlapRange / Math.max(projectRange, talentRange);
  }

  /**
   * Calculate location compatibility score (0-1)
   */
  private calculateLocationScore(profile: any, requirement: any): number {
    if (!requirement.location) return 1;

    // Exact match
    if (profile.location === requirement.location) return 1;

    // Remote work capability
    if (profile.remoteWorkCapable) return 0.8;

    // Willing to travel
    if (profile.willingToTravel) return 0.6;

    // Same region/country (simplified - would need geolocation in real implementation)
    if (profile.location && requirement.location) {
      const profileLocationParts = profile.location.split(',').map((s: string) => s.trim());
      const requirementLocationParts = requirement.location.split(',').map((s: string) => s.trim());
      
      // Check if they share country/region
      const sharedParts = profileLocationParts.filter((part: string) => 
        requirementLocationParts.includes(part)
      );
      
      if (sharedParts.length > 0) return 0.4;
    }

    return 0.2; // Minimal compatibility
  }

  /**
   * Calculate experience level compatibility score (0-1)
   */
  private calculateExperienceScore(profile: any, requirement: any): number {
    if (!requirement.experienceLevelRequired) return 1;

    const experienceLevels = ['junior', 'mid', 'senior', 'expert'];
    const requiredIndex = experienceLevels.indexOf(requirement.experienceLevelRequired);
    const talentIndex = experienceLevels.indexOf(profile.experienceLevel);

    if (requiredIndex === -1 || talentIndex === -1) return 0.5;

    // Perfect match
    if (requiredIndex === talentIndex) return 1;

    // Higher experience than required
    if (talentIndex > requiredIndex) return 0.8;

    // Lower experience than required
    const gap = requiredIndex - talentIndex;
    return Math.max(0, 1 - (gap * 0.3));
  }

  /**
   * Calculate skills compatibility score (0-1)
   */
  private calculateSkillsScore(profile: any, requirement: any): number {
    const requiredSkills = requirement.requiredSkills || [];
    const niceToHaveSkills = requirement.niceToHaveSkills || [];
    const talentSkills = profile.skills || [];

    if (requiredSkills.length === 0 && niceToHaveSkills.length === 0) return 1;
    if (talentSkills.length === 0) return 0.3;

    // Calculate required skills match
    const requiredMatches = requiredSkills.filter((skill: string) => 
      talentSkills.includes(skill)
    ).length;
    const requiredScore = requiredSkills.length > 0 ? requiredMatches / requiredSkills.length : 1;

    // Calculate nice-to-have skills match
    const niceToHaveMatches = niceToHaveSkills.filter((skill: string) => 
      talentSkills.includes(skill)
    ).length;
    const niceToHaveScore = niceToHaveSkills.length > 0 ? niceToHaveMatches / niceToHaveSkills.length : 1;

    // Weighted combination (required skills are more important)
    return (requiredScore * 0.8) + (niceToHaveScore * 0.2);
  }

  /**
   * Calculate availability score (0-1)
   */
  private calculateAvailabilityScore(profile: any, requirement: any): number {
    // This would need to be implemented based on actual availability data
    // For now, return a placeholder score
    return 0.8;
  }

  /**
   * Generate human-readable match reasons
   */
  private generateMatchReasons(profile: any, user: any, requirement: any): string[] {
    const reasons: string[] = [];
    const factors = this.calculateMatchFactors(profile, user, requirement);

    if (factors.budget > 0.8) {
      reasons.push('Budget requirements align well');
    } else if (factors.budget > 0.6) {
      reasons.push('Budget requirements are compatible');
    }

    if (factors.location === 1) {
      reasons.push('Located in the same area as project');
    } else if (factors.location > 0.7) {
      reasons.push('Available for remote work or willing to travel');
    }

    if (factors.experience > 0.8) {
      reasons.push('Has the required experience level');
    } else if (factors.experience > 0.6) {
      reasons.push('Has relevant experience');
    }

    if (factors.skills > 0.8) {
      reasons.push('Has most required skills');
    } else if (factors.skills > 0.6) {
      reasons.push('Has some required skills');
    }

    if (factors.availability > 0.7) {
      reasons.push('Available during project timeline');
    }

    if (reasons.length === 0) {
      reasons.push('Basic compatibility with project requirements');
    }

    return reasons;
  }
}

// Export singleton instance
export const rulesBasedMatcher = new RulesBasedMatcher();

// Convenience function for backward compatibility
export async function findTalentMatches(
  projectId: number, 
  options: MatchingOptions = {}
): Promise<TalentMatch[]> {
  return rulesBasedMatcher.findMatches(projectId, options);
}