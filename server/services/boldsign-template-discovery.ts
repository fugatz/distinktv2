import { logger } from '../utils/logger';

const BOLDSIGN_API_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY || '';

interface BoldSignTemplate {
  documentId: string;
  templateId: string | null;
  documentName: string;
  title?: string;
  isTemplate: boolean;
}

interface TemplateCache {
  [key: string]: string; // template name -> documentId
}

let templateCache: TemplateCache = {};
let lastCacheUpdate = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch and cache template documentIds based on BoldSign support guidance
 * Uses documentId field from /v1/template/list response (not templateId which is often null)
 */
async function fetchTemplateDocumentIds(): Promise<TemplateCache> {
  try {
    const response = await fetch(`${BOLDSIGN_API_URL}/v1/template/list`, {
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`BoldSign API failed: ${response.status}`);
    }

    const data = await response.json();
    const templates = data.result || [];

    logger.info('Template list response received', { 
      templateCount: templates.length,
      templates: templates.map((t: BoldSignTemplate) => ({
        documentId: t.documentId,
        templateId: t.templateId,
        name: t.documentName,
        isTemplate: t.isTemplate
      }))
    });

    // Build cache using documentId (per BoldSign support guidance)
    const cache: TemplateCache = {};
    
    templates.forEach((template: BoldSignTemplate) => {
      if (template.documentId) {
        // Use document name as key for lookup
        const templateName = template.documentName.toLowerCase();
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
      }
    });

    logger.info('Template cache built', { cache });
    return cache;
    
  } catch (error) {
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
 * Test template discovery functionality
 */
export async function testTemplateDiscovery(): Promise<{ success: boolean; templates: TemplateCache; error?: string }> {
  try {
    const templates = await getAllTemplateDocumentIds();
    return {
      success: true,
      templates
    };
  } catch (error) {
    return {
      success: false,
      templates: {},
      error: error.message
    };
  }
}