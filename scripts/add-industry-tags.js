// Add industry tags script
const { PrismaClient } = require('@prisma/client');
const { db } = require('../server/db');
const { tags } = require('../shared/schema');
const { eq } = require('drizzle-orm');

const industryTags = [
  "Automotive",
  "Pharmaceutical & Medical",
  "Food & Beverage",
  "Telecommunications",
  "Insurance",
  "Personal Care & Beauty",
  "Consumer Packaged Goods (CPG)",
  "Home Improvement & Furnishings",
  "E-commerce",
  "Quick Service Restaurants (QSR)",
  "Luxury Goods",
  "Sports & Recreation",
  "Electronics",
  "Streaming Services",
  "Gaming",
  "Health & Wellness",
  "Fitness & Nutrition",
  "Professional Services",
  "Legal Services",
  "Real Estate & Property",
  "Energy & Utilities",
  "Agriculture & Farming",
  "Manufacturing",
  "Transportation & Logistics",
  "Apparel & Fashion",
  "Children's Products & Services",
  "Pet Products & Services",
  "Financial Technology (FinTech)",
  "Dating & Relationships",
  "Government & Public Services",
  "Media & Publishing",
  "Sports Equipment & Apparel",
  "Alcoholic Beverages",
  "Business Services (B2B)",
  "Electric Vehicles (EV)",
  "Sustainable Products",
  "Plant-Based Foods",
  "Digital Health & Telemedicine",
  "Subscription Services",
  "Smart Home Technology",
  "Wearable Technology",
  "Cryptocurrency & Blockchain",
  "Mental Health Services",
  "Cannabis",
  "Virtual Reality & Augmented Reality",
  "Artificial Intelligence Services",
  "Robotics",
  "Direct-to-Consumer (DTC) Brands",
  "Renewable Energy",
  "Wellness Tourism",
  "Adventure & Outdoor Recreation",
  "Craft & Artisanal Products",
  "Ethical & Fair Trade",
  "Space Technology & Tourism",
  "International Brands",
  "Ethnic Foods & Products",
  "Cultural Festivals & Events",
  "Indigenous Products & Services",
  "Diaspora-Targeted Services",
  "Local & Community Services",
  "Heritage & Traditional Crafts",
  "Regional Tourism",
  "Multinational Corporations",
  "Locally-Sourced Products",
  "Aviation & Airlines",
  "Cruise Lines",
  "Theme Parks & Attractions",
  "Sporting Events & Teams",
  "Award Shows & Ceremonies",
  "Film Studios",
  "Television Networks",
  "Radio & Podcasts",
  "Festivals & Concerts",
  "Museums & Cultural Institutions",
  "Professional Organizations",
  "Conferences & Trade Shows",
  "Mobile Applications"
];

async function addTags() {
  console.log('Adding industry tags...');
  
  try {
    // For each tag, check if it exists and add if it doesn't
    for (const tagName of industryTags) {
      // Check if tag already exists
      const existingTags = await db
        .select()
        .from(tags)
        .where(eq(tags.name, tagName))
        .limit(1);
      
      if (existingTags.length === 0) {
        // Insert new tag
        await db.insert(tags).values({
          name: tagName,
          category: 'Industry',
          type: 'Self'
        });
        console.log(`Added tag: ${tagName}`);
      } else {
        console.log(`Tag already exists: ${tagName}`);
      }
    }
    
    console.log('All tags added successfully');
  } catch (error) {
    console.error('Error adding tags:', error);
  }
}

// Run the function
addTags();