export function generateUrlSlug(name: string): string {
  return name
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/-+/g, '_') // Replace hyphens with underscores  
    .replace(/_+/g, '_') // Replace multiple underscores with single
    .toLowerCase();
}

export function generateUniqueSlug(baseName: string, existingSlugs: string[]): string {
  let slug = generateUrlSlug(baseName);
  let counter = 1;
  
  while (existingSlugs.includes(slug)) {
    slug = `${generateUrlSlug(baseName)}_${counter}`;
    counter++;
  }
  
  return slug;
}