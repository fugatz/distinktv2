import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import bcrypt from 'bcrypt';
import { db } from '../db';
import { 
  users, 
  directorProfiles, 
  tags, 
  directorTags,
  insertTagSchema, 
  InsertTag,
  InsertUser
} from '@shared/schema';
import { eq } from 'drizzle-orm';

interface DirectorCSVRow {
  firstName: string;
  lastName: string;
  sex: string;
  email: string;
  mobileNumber: string;
  website: string;
  reel: string;
  allTags: string; // All tags in a single field
  nationality: string;
  residence: string;
  immigrationStatus: string;
  territories: string;
  dayRate: string;
  passports: string;
  instagram: string;
  facebook: string; // Added FB field
  // Note: Snap is a photo which won't be in the CSV
}

async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

// Helper function to find or create a tag
async function findOrCreateTag(tagName: string, category: string): Promise<number> {
  // Normalize tag name (trim, lowercase)
  const normalizedName = tagName.trim();
  if (!normalizedName) return 0;
  
  // Try to find existing tag
  const existingTags = await db.select().from(tags).where(eq(tags.name, normalizedName));
  
  if (existingTags.length > 0) {
    return existingTags[0].id;
  }
  
  // Create new tag if it doesn't exist
  const newTag: InsertTag = {
    name: normalizedName,
    category,
    type: 'curator' // Default to curator for imported tags
  };
  
  try {
    const validatedTag = insertTagSchema.parse(newTag);
    const [createdTag] = await db.insert(tags).values(validatedTag).returning();
    return createdTag.id;
  } catch (error) {
    console.error(`Error creating tag ${normalizedName}:`, error);
    return 0;
  }
}

// Main import function
async function importDirectorsFromCSV(filePath: string) {
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    return;
  }
  
  const csvContent = fs.readFileSync(filePath, 'utf-8');
  
  // Parse CSV (assumes headers in first row)
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true
  });
  
  console.log(`Found ${records.length} directors to import`);
  
  for (const record of records) {
    try {
      // Skip empty rows (some Google Sheets exports have empty rows at the top)
      if (!record['First Name'] && !record['Last Name'] && !record['email']) {
        console.log('Skipping empty row');
        continue;
      }

      // Map CSV fields to our expected format
      const directorData: DirectorCSVRow = {
        firstName: record['First Name'] || '',
        lastName: record['Last Name'] || '',
        sex: record['Sex'] || '',
        email: record['email'] || '',
        mobileNumber: record['Mobile number'] || '',
        website: record['website'] || '',
        reel: record['reel'] || '',
        allTags: record['tags'] || '', // All tags in one column
        nationality: record['Nationality'] || '',
        residence: record['residence'] || '',
        immigrationStatus: record['US Immigration status'] || '',
        territories: record['territories n/a'] || '',
        dayRate: record['Day Rate (USD)'] || '0',
        passports: record['passports'] || '',
        instagram: record['instagram'] || '',
        facebook: record['FB'] || '',
      };
      
      // Skip if no email (required field)
      if (!directorData.email) {
        console.warn('Skipping record with no email');
        continue;
      }
      
      // Check if user already exists
      const existingUsers = await db.select().from(users).where(eq(users.email, directorData.email));
      if (existingUsers.length > 0) {
        console.log(`User with email ${directorData.email} already exists, skipping`);
        continue;
      }
      
      // Create user
      const fullName = `${directorData.firstName} ${directorData.lastName}`.trim();
      
      // Generate default password (email username + "123")
      const defaultPassword = directorData.email.split('@')[0] + '123';
      const hashedPassword = await hashPassword(defaultPassword);
      
      const newUser: InsertUser = {
        name: fullName,
        email: directorData.email,
        password: hashedPassword,
        role: 'director',
        status: 'active'
      };
      
      const [createdUser] = await db.insert(users).values(newUser).returning();
      console.log(`Created user ${fullName} with ID ${createdUser.id}`);
      
      // Handle day rate ranges (e.g., "15-25k") by taking the average
      let dayRate = 0;
      if (directorData.dayRate) {
        // Remove 'k' and any other non-numeric characters except hyphen and numbers
        const dayRateClean = directorData.dayRate.replace(/[^0-9\-]/g, '');
        
        if (dayRateClean.includes('-')) {
          // Handle range (e.g. "15-25")
          const [min, max] = dayRateClean.split('-').map(n => parseInt(n, 10));
          dayRate = Math.floor((min + max) / 2) * 1000; // Convert to full value (assuming 'k' means thousand)
        } else {
          // Single value
          dayRate = parseInt(dayRateClean, 10) * 1000; // Convert to full value
        }
      }
      
      // Parse passports as array
      const passports = directorData.passports.split(',').map(p => p.trim()).filter(p => p);
      
      // Create director profile
      const [createdProfile] = await db.insert(directorProfiles).values({
        userId: createdUser.id,
        bio: '',
        location: directorData.residence,
        website: directorData.website,
        availableForWork: true,
        experienceLevel: '', // Would need to derive this from tags or other info
        portfolioUrls: [],
        reelUrl: directorData.reel,
        gender: directorData.sex,
        nationality: directorData.nationality,
        territories: directorData.territories,
        dayRate: dayRate,
        passports: passports,
        instagramUrl: directorData.instagram,
        snapchatUrl: null, // We don't have this data in the CSV
        phoneNumber: directorData.mobileNumber,
        immigrationStatus: directorData.immigrationStatus,
      }).returning();
      
      console.log(`Created director profile with ID ${createdProfile.id}`);
      
      // Process all tags - in your data format, all tags are in a single column
      const allTags = directorData.allTags.split(',').map(tag => tag.trim()).filter(tag => tag);
      
      // Parse the tags and determine their category
      for (const tagName of allTags) {
        // Categorize tags based on their content
        // In this example we'll apply some logic to determine if it's a Style or Industry tag
        // We can add more sophisticated categorization later
        let tagCategory = 'Style'; // Default category
        
        // Example categorization logic based on common tags in the dataset
        if (['Cars', 'Beauty', 'Action', 'Comedy', 'Doc', 'Documentary', 'Visual Storytelling', 'VFX/Animation', 'Table Top'].includes(tagName)) {
          tagCategory = 'Genre';
        }
        
        const tagId = await findOrCreateTag(tagName, tagCategory);
        if (tagId) {
          await db.insert(directorTags).values({
            directorId: createdProfile.id,
            tagId
          });
          console.log(`Added ${tagCategory} tag "${tagName}" to director ${fullName}`);
        }
      }
      
      console.log(`Successfully imported director: ${fullName}`);
    } catch (error) {
      console.error('Error importing director:', error);
      console.error('Record:', record);
    }
  }
  
  console.log('Import completed');
}

// For ES modules, we can use this approach
// Get file path from command line arguments
const args = process.argv.slice(2);
if (args.length < 1) {
  console.error('Usage: npm run import:directors -- ./path/to/directors.csv');
  process.exit(1);
}

const csvPath = path.resolve(args[0]);

// Run the import
importDirectorsFromCSV(csvPath)
  .then(() => {
    console.log('CSV import complete');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error in CSV import:', err);
    process.exit(1);
  });

export { importDirectorsFromCSV };