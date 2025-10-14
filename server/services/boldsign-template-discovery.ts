import { logger } from '../utils/logger';

const BOLDSIGN_API_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY || '';

interface BoldSignTemplate {
  documentId: string;
  templateId: string | null;
  messageTitle: string;
  title?: string;
  isTemplate: boolean;
  roles?: Array<{ name: string; index: number }>;
}

export interface StructuredTemplate {
  id: string;
  name: string;
  documentId: string;
  isTemplate: boolean;
  roles: string[];
  suggestedRole?: 'director' | 'photographer' | 'creator' | 'editor' | 'client';
}

interface TemplateCache {
  [key: string]: string; // template name -> documentId
}

interface StructuredTemplateCache {
  templates: StructuredTemplate[];
  lastUpdated: number;
}

let templateCache: TemplateCache = {};
let structuredTemplateCache: StructuredTemplateCache = {
  templates: [],
  lastUpdated: 0
};
let lastCacheUpdate = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch all templates with pagination support
 */
async function fetchAllTemplates(): Promise<BoldSignTemplate[]> {
  const allTemplates: BoldSignTemplate[] = [];
  let pageIndex = 1;
  const pageSize = 100;
  let hasMore = true;

  try {
    while (hasMore) {
      const response = await fetch(
        `${BOLDSIGN_API_URL}/v1/template/list?Page=${pageIndex}&PageSize=${pageSize}`,
        {
          headers: {
            'X-API-KEY': BOLDSIGN_API_KEY,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`BoldSign API failed: ${response.status}`);
      }

      const data = await response.json();
      const templates = data.result || [];
      
      if (templates.length > 0) {
        allTemplates.push(...templates);
        pageIndex++;
        hasMore = templates.length === pageSize;
      } else {
        hasMore = false;
      }
    }

    logger.info('Fetched all templates with pagination', { 
      totalTemplates: allTemplates.length,
      pages: pageIndex - 1
    });

    return allTemplates;
  } catch (error: any) {
    logger.error('Failed to fetch templates', { error: error.message });
    throw error;
  }
}

/**
 * Determine suggested role based on template name
 */
function inferRoleFromName(name: string): StructuredTemplate['suggestedRole'] | undefined {
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('photographer')) return 'photographer';
  if (lowerName.includes('creator')) return 'creator';
  if (lowerName.includes('director') || lowerName.includes('talent')) return 'director';
  if (lowerName.includes('editor')) return 'editor';
  if (lowerName.includes('client')) return 'client';
  
  return undefined;
}

/**
 * Fetch and cache template documentIds based on BoldSign support guidance
 * Uses documentId field from /v1/template/list response (not templateId which is often null)
 */
async function fetchTemplateDocumentIds(): Promise<TemplateCache> {
  try {
    const templates = await fetchAllTemplates();

    logger.info('Template list response received', { 
      templateCount: templates.length,
      templates: templates.map((t: BoldSignTemplate) => ({
        documentId: t.documentId,
        templateId: t.templateId,
        name: t.messageTitle,
        isTemplate: t.isTemplate
      }))
    });

    // Build cache using documentId (per BoldSign support guidance)
    const cache: TemplateCache = {};
    
    templates.forEach((template: BoldSignTemplate) => {
      if (template.documentId) {
        // Use template name as key for lookup
        const templateName = template.messageTitle.toLowerCase();
        cache[templateName] = template.documentId;
        
        // Add common aliases for easier lookup
        if (templateName.includes('creator')) {
          cache['creator'] = template.documentId;
        }
        if (templateName.includes('talent') || templateName.includes('director')) {
          cache['talent'] = template.documentId;
          cache['director'] = template.documentId;
        }
        if (templateName.includes('client')) {
          cache['client'] = template.documentId;
        }
        if (templateName.includes('photographer')) {
          cache['photographer'] = template.documentId;
        }
        if (templateName.includes('editor')) {
          cache['editor'] = template.documentId;
        }
      }
    });

    logger.info('Template cache built', { cache });
    return cache;
    
  } catch (error: any) {
    logger.error('Failed to fetch template documentIds', { error: error.message });
    throw error;
  }
}

/**
 * Get documentId for a template type with caching
 */
export async function getTemplateDocumentId(templateType: 'creator' | 'talent' | 'director' | 'client'): Promise<string | null> {
  const now = Date.now();
  
  // Refresh cache if expired
  if (now - lastCacheUpdate > CACHE_DURATION || Object.keys(templateCache).length === 0) {
    try {
      templateCache = await fetchTemplateDocumentIds();
      lastCacheUpdate = now;
    } catch (error) {
      logger.error('Template cache refresh failed', { error: error.message });
      // Continue with existing cache if available
    }
  }

  const documentId = templateCache[templateType.toLowerCase()];
  
  if (!documentId) {
    logger.warn('Template documentId not found', { 
      templateType, 
      availableTemplates: Object.keys(templateCache) 
    });
  }

  return documentId || null;
}

/**
 * Get all available template documentIds
 */
export async function getAllTemplateDocumentIds(): Promise<TemplateCache> {
  const now = Date.now();
  
  if (now - lastCacheUpdate > CACHE_DURATION || Object.keys(templateCache).length === 0) {
    templateCache = await fetchTemplateDocumentIds();
    lastCacheUpdate = now;
  }
  
  return { ...templateCache };
}

/**
 * Get all structured templates with rich metadata
 */
export async function getAllStructuredTemplates(): Promise<StructuredTemplate[]> {
  const now = Date.now();
  
  // Refresh cache if expired
  if (now - structuredTemplateCache.lastUpdated > CACHE_DURATION || structuredTemplateCache.templates.length === 0) {
    try {
      const templates = await fetchAllTemplates();
      
      // Convert to structured format
      // Note: BoldSign template list endpoint returns templates, so all items are templates
      structuredTemplateCache.templates = templates
        .filter(t => t.documentId) // Only items with documentId
        .map(t => ({
          id: t.documentId,
          name: t.messageTitle || 'Unnamed Template',
          documentId: t.documentId,
          isTemplate: true, // All items from template list are templates
          roles: t.roles?.map(r => r.name) || [],
          suggestedRole: inferRoleFromName(t.messageTitle || '')
        }));
      
      structuredTemplateCache.lastUpdated = now;
      
      logger.info('Structured template cache updated', {
        templateCount: structuredTemplateCache.templates.length,
        templates: structuredTemplateCache.templates.map(t => ({
          name: t.name,
          suggestedRole: t.suggestedRole,
          roles: t.roles
        }))
      });
    } catch (error: any) {
      logger.error('Failed to update structured template cache', { error: error.message });
      // Return empty array on error if no cache exists
      if (structuredTemplateCache.templates.length === 0) {
        return [];
      }
    }
  }
  
  return [...structuredTemplateCache.templates];
}

/**
 * Test template discovery functionality
 */
export async function testTemplateDiscovery(): Promise<{ success: boolean; templates: TemplateCache; error?: string }> {
  try {
    const templates = await getAllTemplateDocumentIds();
    return {
      success: true,
      templates
    };
  } catch (error: any) {
    return {
      success: false,
      templates: {},
      error: error.message
    };
  }
}