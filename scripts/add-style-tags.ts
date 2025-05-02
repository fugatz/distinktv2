// Script to add new self-type style tags to database
import { db } from '../server/db';
import { tags } from '../shared/schema';
import type { Tag } from '../shared/schema';

// New style tags to add
const newStyleTags = [
  "Action",
  "Drama",
  "Comedy",
  "Thriller",
  "Horror",
  "Romance",
  "Documentary", // already exists
  "Animation",
  "Fantasy",
  "Sci-Fi",
  "Musical",
  "Noir",
  "Western",
  "Satire",
  "Biopic",
  "Surreal",
  "Minimalist",
  "Experimental", // may already exist
  "Naturalistic",
  "Stylized",
  "Kinetic",
  "Intimate",
  "Performance-driven",
  "Visual",
  "Grounded",
  "Dreamlike",
  "Suspenseful",
  "Dialogue-heavy",
  "Improvised",
  "Period",
  "Contemporary",
  "Psychological",
  "Gritty",
  "Glossy",
  "Epic",
  "Indie",
  "Arthouse",
  "VFX",
  "Practical",
  "Motion-capture",
  "Single-take",
  "Handheld",
  "Static",
  "Fast-paced",
  "Slow-burn",
  "Music-video", // similar to "Music Video"
  "Commercial", // already exists
  "Character-driven",
  "Conceptual",
  "Genre-bending"
];

async function addNewTags() {
  try {
    // Get existing tags
    const existingTags = await db.select().from(tags);
    
    const existingTagNames = existingTags.map(tag => tag.name.toLowerCase());
    console.log(`Found ${existingTags.length} existing tags`);
    
    // Filter out tags that already exist (case-insensitive comparison)
    const newTags = newStyleTags.filter(tag => 
      !existingTagNames.includes(tag.toLowerCase()) && 
      // Also check for similar tags with slight variations
      !existingTagNames.includes(tag.toLowerCase().replace('-', ' '))
    );
    
    console.log(`Found ${newTags.length} new tags to add:`);
    console.log(newTags);
    
    // Insert new tags
    let addedCount = 0;
    for (const tagName of newTags) {
      console.log(`Adding tag: ${tagName}`);
      
      await db.insert(tags).values({
        name: tagName,
        category: 'Style',
        type: 'self'
      });
      
      addedCount++;
    }
    
    console.log(`Successfully added ${addedCount} new tags!`);
    
  } catch (error) {
    console.error('Error adding tags:', error);
  }
}

// Execute
addNewTags();