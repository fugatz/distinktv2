import { Pool } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

// ES module equivalent for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to the database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Array to hold all the brand tags
const brandTags = [];

// Type for all tags will be 'curator' - as they are verified brands
const tagType = 'curator';
// Category for all tags will be 'Brand'
const tagCategory = 'Brand';

// Read the brands file and process each line
async function processBrands() {
  const fileStream = fs.createReadStream(path.join(__dirname, '..', 'attached_assets', 'top_150_brands_csv.md'));

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let isFirstLine = true;
  
  for await (const line of rl) {
    // Skip the header row
    if (isFirstLine) {
      isFirstLine = false;
      continue;
    }

    // Only process non-empty lines
    if (line.trim() !== '') {
      brandTags.push({
        name: line.trim(),
        category: tagCategory,
        type: tagType
      });
    }
  }

  console.log(`Processed ${brandTags.length} brands`);
  return brandTags;
}

// Insert tags into the database
async function insertTags(tags) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Check if any of these tags already exist to avoid duplicates
    const existingTagsResult = await client.query(
      `SELECT name FROM tags WHERE category = $1`,
      [tagCategory]
    );
    
    const existingTags = new Set(existingTagsResult.rows.map(row => row.name.toLowerCase()));
    
    console.log(`Found ${existingTags.size} existing brand tags`);
    
    // Filter out any brands that already exist
    const newTags = tags.filter(tag => !existingTags.has(tag.name.toLowerCase()));
    
    console.log(`Adding ${newTags.length} new brand tags`);
    
    // Insert in batches of 50 to avoid too large queries
    const batchSize = 50;
    for (let i = 0; i < newTags.length; i += batchSize) {
      const batch = newTags.slice(i, i + batchSize);
      
      // Prepare values for the batch insert
      const values = batch.map((tag, index) => {
        const offset = i + index;
        return `($${offset * 3 + 1}, $${offset * 3 + 2}, $${offset * 3 + 3})`;
      }).join(', ');
      
      // Prepare parameters for the query
      const params = batch.flatMap(tag => [tag.name, tag.category, tag.type]);
      
      // Skip if there are no new tags in this batch
      if (batch.length > 0) {
        await client.query(
          `INSERT INTO tags (name, category, type) VALUES ${values}`,
          params
        );
        console.log(`Inserted batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(newTags.length / batchSize)}`);
      }
    }
    
    await client.query('COMMIT');
    console.log('Successfully added brand tags to the database');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error inserting brand tags:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Run the script
async function run() {
  try {
    const brands = await processBrands();
    await insertTags(brands);
    console.log('Brand tags import completed successfully!');
  } catch (error) {
    console.error('Error importing brand tags:', error);
  } finally {
    pool.end();
  }
}

run();