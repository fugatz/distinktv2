import { db } from '../db';
import { 
  photographerProfiles, 
  editorProfiles, 
  photographerPortfolioItems, 
  editorPortfolioItems,
  photographerTags,
  editorTags,
  users,
  tags 
} from '@shared/schema';
import { eq, and, ilike, gte, lte, count, desc, sql, inArray } from 'drizzle-orm';

export interface CreativeProfile {
  id: number;
  userId: number;
  role: 'photographer' | 'editor';
  name: string;
  email: string;
  location: string | null;
  bio: string | null;
  portfolioUrl: string | null;
  dayRate: number | null;
  experienceLevel: string | null;
  availableForWork: boolean;
  portfolioCount?: number;
}

export interface SearchFilters {
  location?: string;
  specialty?: string;
  available?: boolean;
  minRate?: number;
  maxRate?: number;
  experienceLevel?: string;
  page?: number;
  limit?: number;
}

export class MultiRoleService {
  
  // Get photographer profile by user ID
  async getPhotographerProfile(userId: number) {
    const result = await db.execute(sql`
      SELECT 
        pp.*,
        u.name as user_name,
        u.email as user_email
      FROM photographer_profiles pp
      INNER JOIN users u ON pp.user_id = u.id
      WHERE pp.user_id = ${userId}
      LIMIT 1
    `);
    
    return result.rows[0] || null;
  }

  // Get editor profile by user ID
  async getEditorProfile(userId: number) {
    const result = await db.execute(sql`
      SELECT 
        ep.*,
        u.name as user_name,
        u.email as user_email
      FROM editor_profiles ep
      INNER JOIN users u ON ep.user_id = u.id
      WHERE ep.user_id = ${userId}
      LIMIT 1
    `);
    
    return result.rows[0] || null;
  }

  // Create or update photographer profile
  async upsertPhotographerProfile(userId: number, profileData: any) {
    // Check if profile exists
    const existing = await this.getPhotographerProfile(userId);
    
    if (existing) {
      // Update existing profile
      const result = await db.execute(sql`
        UPDATE photographer_profiles 
        SET 
          location = ${profileData.location || null},
          bio = ${profileData.bio || null},
          portfolio_url = ${profileData.portfolioUrl || null},
          day_rate = ${profileData.dayRate || null},
          experience_level = ${profileData.experienceLevel || null},
          available_for_work = ${profileData.availableForWork || false},
          specialty = ${JSON.stringify(profileData.specialty || [])},
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ${userId}
        RETURNING *
      `);
      return result.rows[0];
    } else {
      // Create new profile
      const result = await db.execute(sql`
        INSERT INTO photographer_profiles (
          user_id, location, bio, portfolio_url, day_rate, 
          experience_level, available_for_work, specialty
        ) VALUES (
          ${userId}, ${profileData.location || null}, ${profileData.bio || null},
          ${profileData.portfolioUrl || null}, ${profileData.dayRate || null},
          ${profileData.experienceLevel || null}, ${profileData.availableForWork || false},
          ${JSON.stringify(profileData.specialty || [])}
        )
        RETURNING *
      `);
      return result.rows[0];
    }
  }

  // Create or update editor profile
  async upsertEditorProfile(userId: number, profileData: any) {
    // Check if profile exists
    const existing = await this.getEditorProfile(userId);
    
    if (existing) {
      // Update existing profile
      const result = await db.execute(sql`
        UPDATE editor_profiles 
        SET 
          location = ${profileData.location || null},
          bio = ${profileData.bio || null},
          portfolio_url = ${profileData.portfolioUrl || null},
          day_rate = ${profileData.dayRate || null},
          experience_level = ${profileData.experienceLevel || null},
          available_for_work = ${profileData.availableForWork || false},
          specialties = ${JSON.stringify(profileData.specialties || [])},
          software_expertise = ${JSON.stringify(profileData.softwareExpertise || [])},
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ${userId}
        RETURNING *
      `);
      return result.rows[0];
    } else {
      // Create new profile
      const result = await db.execute(sql`
        INSERT INTO editor_profiles (
          user_id, location, bio, portfolio_url, day_rate, 
          experience_level, available_for_work, specialties, software_expertise
        ) VALUES (
          ${userId}, ${profileData.location || null}, ${profileData.bio || null},
          ${profileData.portfolioUrl || null}, ${profileData.dayRate || null},
          ${profileData.experienceLevel || null}, ${profileData.availableForWork || false},
          ${JSON.stringify(profileData.specialties || [])}, 
          ${JSON.stringify(profileData.softwareExpertise || [])}
        )
        RETURNING *
      `);
      return result.rows[0];
    }
  }

  // Search photographers
  async searchPhotographers(filters: SearchFilters = {}) {
    const { page = 1, limit = 20, location, available, minRate, maxRate, experienceLevel } = filters;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let params: any[] = [];
    
    if (location) {
      whereConditions.push(`pp.location ILIKE $${params.length + 1}`);
      params.push(`%${location}%`);
    }
    
    if (available) {
      whereConditions.push(`pp.available_for_work = $${params.length + 1}`);
      params.push(available);
    }
    
    if (minRate) {
      whereConditions.push(`pp.day_rate >= $${params.length + 1}`);
      params.push(minRate);
    }
    
    if (maxRate) {
      whereConditions.push(`pp.day_rate <= $${params.length + 1}`);
      params.push(maxRate);
    }
    
    if (experienceLevel) {
      whereConditions.push(`pp.experience_level = $${params.length + 1}`);
      params.push(experienceLevel);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    const searchParams = [...params, limit, offset];
    
    const query = `
      SELECT 
        pp.*,
        u.name as user_name,
        u.email as user_email,
        COUNT(ppi.id) as portfolio_count
      FROM photographer_profiles pp
      INNER JOIN users u ON pp.user_id = u.id
      LEFT JOIN photographer_portfolio_items ppi ON ppi.photographer_id = pp.id
      ${whereClause}
      GROUP BY pp.id, u.id
      ORDER BY pp.created_at DESC
      LIMIT $${searchParams.length - 1} OFFSET $${searchParams.length}
    `;
    
    const result = await db.execute(sql.raw(query, searchParams));

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM photographer_profiles pp
      INNER JOIN users u ON pp.user_id = u.id
      ${whereClause}
    `;
    
    const countResult = await db.execute(sql.raw(countQuery, params));

    return {
      photographers: result.rows,
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
      pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
    };
  }

  // Search editors
  async searchEditors(filters: SearchFilters = {}) {
    const { page = 1, limit = 20, location, available, minRate, maxRate, experienceLevel } = filters;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let params: any[] = [];
    
    if (location) {
      whereConditions.push(`ep.location ILIKE $${params.length + 1}`);
      params.push(`%${location}%`);
    }
    
    if (available) {
      whereConditions.push(`ep.available_for_work = $${params.length + 1}`);
      params.push(available);
    }
    
    if (minRate) {
      whereConditions.push(`ep.day_rate >= $${params.length + 1}`);
      params.push(minRate);
    }
    
    if (maxRate) {
      whereConditions.push(`ep.day_rate <= $${params.length + 1}`);
      params.push(maxRate);
    }
    
    if (experienceLevel) {
      whereConditions.push(`ep.experience_level = $${params.length + 1}`);
      params.push(experienceLevel);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    // Add limit and offset params
    params.push(limit, offset);
    
    const result = await db.execute(sql.raw(`
      SELECT 
        ep.*,
        u.name as user_name,
        u.email as user_email,
        COUNT(epi.id) as portfolio_count
      FROM editor_profiles ep
      INNER JOIN users u ON ep.user_id = u.id
      LEFT JOIN editor_portfolio_items epi ON epi.editor_id = ep.id
      ${whereClause}
      GROUP BY ep.id, u.id
      ORDER BY ep.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params));

    // Get total count
    const countResult = await db.execute(sql.raw(`
      SELECT COUNT(*) as total
      FROM editor_profiles ep
      INNER JOIN users u ON ep.user_id = u.id
      ${whereClause}
    `, params.slice(0, -2))); // Remove limit and offset from params

    return {
      editors: result.rows,
      total: parseInt(countResult.rows[0].total),
      page,
      limit,
      pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
    };
  }

  // Get portfolio items for photographer
  async getPhotographerPortfolio(photographerId: number) {
    const result = await db.execute(sql`
      SELECT * FROM photographer_portfolio_items 
      WHERE photographer_id = ${photographerId}
      ORDER BY display_order DESC, created_at DESC
    `);
    return result.rows;
  }

  // Get portfolio items for editor
  async getEditorPortfolio(editorId: number) {
    const result = await db.execute(sql`
      SELECT * FROM editor_portfolio_items 
      WHERE editor_id = ${editorId}
      ORDER BY display_order DESC, created_at DESC
    `);
    return result.rows;
  }

  // Add portfolio item for photographer
  async addPhotographerPortfolioItem(photographerId: number, portfolioData: any) {
    const result = await db.execute(sql`
      INSERT INTO photographer_portfolio_items (
        photographer_id, title, description, image_url, project_url, 
        client_name, featured, display_order
      ) VALUES (
        ${photographerId}, ${portfolioData.title || null}, ${portfolioData.description || null},
        ${portfolioData.imageUrl || null}, ${portfolioData.projectUrl || null},
        ${portfolioData.clientName || null}, ${portfolioData.featured || false},
        ${portfolioData.displayOrder || 0}
      )
      RETURNING *
    `);
    return result.rows[0];
  }

  // Add portfolio item for editor
  async addEditorPortfolioItem(editorId: number, portfolioData: any) {
    const result = await db.execute(sql`
      INSERT INTO editor_portfolio_items (
        editor_id, title, description, video_url, project_url, 
        client_name, featured, display_order, software_used, project_type
      ) VALUES (
        ${editorId}, ${portfolioData.title || null}, ${portfolioData.description || null},
        ${portfolioData.videoUrl || null}, ${portfolioData.projectUrl || null},
        ${portfolioData.clientName || null}, ${portfolioData.featured || false},
        ${portfolioData.displayOrder || 0}, ${JSON.stringify(portfolioData.softwareUsed || [])},
        ${portfolioData.projectType || null}
      )
      RETURNING *
    `);
    return result.rows[0];
  }
}

export const multiRoleService = new MultiRoleService();