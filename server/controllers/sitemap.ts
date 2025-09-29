import { Request, Response } from "express";
import { storage } from "../storage";

export async function generateSitemap(req: Request, res: Response) {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    
    // Get all users with director role for public listings
    const users = await storage.getAllUsers();
    const launchDate = new Date('2025-06-14T00:00:00Z'); // Launch date - only show directors created after this
    
    const activeDirectors = users.filter((user: any) => 
      user.role === 'director' && 
      user.verified && 
      user.status === 'active' &&
      new Date(user.createdAt) >= launchDate // Only include directors created on/after launch
    );
    
    // Static pages - only include public pages that should be indexed
    const staticPages = [
      { url: '/', priority: '1.0', changefreq: 'daily' },
      { url: '/about', priority: '0.8', changefreq: 'monthly' },
      { url: '/why', priority: '0.8', changefreq: 'monthly' },
      { url: '/contact', priority: '0.8', changefreq: 'monthly' },
      { url: '/how-it-works', priority: '0.7', changefreq: 'monthly' },
      { url: '/services', priority: '0.7', changefreq: 'monthly' },
      { url: '/faq', priority: '0.6', changefreq: 'monthly' }
    ];
    
    // Director profile pages
    const directorPages = activeDirectors.map((director: any) => ({
      url: `/directors/${director.id}`,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: director.updatedAt || director.createdAt
    }));
    
    // Combine all pages
    const allPages = [...staticPages, ...directorPages];
    
    // Generate XML sitemap
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages.map(page => `  <url>
    <loc>${baseUrl}${page.url}</loc>
    <priority>${page.priority}</priority>
    <changefreq>${page.changefreq}</changefreq>
    ${(page as any).lastmod ? `<lastmod>${new Date((page as any).lastmod).toISOString().split('T')[0]}</lastmod>` : ''}
  </url>`).join('\n')}
</urlset>`;
    
    res.set('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
}

export async function generateRobotsTxt(req: Request, res: Response) {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    
    const robotsTxt = `User-agent: *
Allow: /
Allow: /directors/*
Allow: /about
Allow: /why
Allow: /contact
Allow: /how-it-works
Allow: /services
Allow: /faq

# Disallow private/admin areas
Disallow: /admin/*
Disallow: /api/*
Disallow: /auth
Disallow: /director/*
Disallow: /client/*
Disallow: /photographer/*
Disallow: /editor/*
Disallow: /creator/*

# Sitemap location
Sitemap: ${baseUrl}/sitemap.xml

# Crawl delay (optional, be polite to smaller servers)
Crawl-delay: 1`;
    
    res.set('Content-Type', 'text/plain');
    res.send(robotsTxt);
  } catch (error) {
    console.error('Error generating robots.txt:', error);
    res.status(500).send('Error generating robots.txt');
  }
}