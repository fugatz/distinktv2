// Script to add new self-type tags to database
import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const { Pool } = pg;

// Load environment variables
dotenv.config();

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
  let pool;
  
  try {
    // Create database connection
    pool = new Pool({
      connectionString: process.env.DATABASE_URL
    });
    
    // Get existing tags
    const existingTagsResult = await pool.query(`
      SELECT name FROM tags
      WHERE type IN ('self', 'curator')
    `);
    
    const existingTagNames = existingTagsResult.rows.map(row => row.name.toLowerCase());
    console.log('Existing tags:', existingTagNames);
    
    // Filter out tags that already exist (case-insensitive comparison)
    const newTags = newStyleTags.filter(tag => 
      !existingTagNames.includes(tag.toLowerCase()) && 
      // Also check for similar tags with slight variations
      !existingTagNames.includes(tag.toLowerCase().replace('-', ' '))
    );
    
    console.log(`Found ${newTags.length} new tags to add:`);
    console.log(newTags);
    
    // Insert new tags
    for (const tagName of newTags) {
      console.log(`Adding tag: ${tagName}`);
      
      await pool.query(`
        INSERT INTO tags (name, category, type)
        VALUES ($1, $2, $3)
      `, [tagName, 'Style', 'self']);
    }
    
    console.log('Successfully added new tags!');
    
  } catch (error) {
    console.error('Error adding tags:', error);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

addNewTags();