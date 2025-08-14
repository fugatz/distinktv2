import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Brand categorization from the provided list
const BRAND_CATEGORIES = {
  'Technology & Electronics': [
    '3M', 'Adobe', 'Apple', 'Beats by Dre', 'Canon', 'Cisco', 'Dell', 'Facebook', 
    'GE', 'GoPro', 'Google', 'HP', 'Huawei', 'IBM', 'Intel', 'JBL', 'Lenovo', 
    'LinkedIn', 'Microsoft', 'Oracle', 'Panasonic', 'Philips', 'Pinterest', 
    'Samsung', 'SAP', 'Siemens', 'Snapchat', 'Sony', 'TikTok', 'Xbox', 'Zoom'
  ],
  'Automotive & Transportation': [
    'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Boeing', 'Ferrari', 'Ford', 
    'Honda', 'Hyundai', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus', 
    'McLaren', 'Mercedes-Benz', 'Nissan', 'Peugeot', 'Porsche', 'Rolls-Royce', 
    'Seat', 'Skoda', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'
  ],
  'Fashion, Luxury & Beauty': [
    'Adidas', 'ASOS', 'Burberry', 'Cartier', 'Chanel', 'Coach', 'Crocs', 
    'Diesel', 'Dior', 'Estée Lauder', 'Fendi', 'Gucci', 'H&M', 'Hermès', 
    'Lacoste', 'L\'Oréal', 'Levi\'s', 'Louis Vuitton', 'Montblanc', 'Prada', 
    'Puma', 'Ralph Lauren', 'Reebok', 'Rolex', 'Swarovski', 'Tiffany & Co', 
    'Under Armour', 'Wrangler', 'Zara'
  ],
  'Food & Beverage': [
    'Absolut', 'Aperol', 'Bacardi', 'Barilla', 'Ben & Jerry\'s', 'Budweiser', 
    'Campbell\'s', 'Capri Sun', 'Carlsberg', 'Chobani', 'Coca-Cola', 'Corona', 
    'Danone', 'Dr Pepper', 'Evian', 'Fanta', 'Gatorade', 'Guinness', 
    'Häagen-Dazs', 'Heineken', 'Hennessy', 'Hershey\'s', 'Jameson', 
    'Jack Daniel\'s', 'Johnnie Walker', 'Magnum Ice Cream', 'Martini & Rossi', 
    'Mentos', 'Nescafé', 'Nespresso', 'Nestlé', 'Pepsi', 'Red Bull', 
    'San Miguel', 'Starbucks'
  ],
  'Travel, Hospitality & Leisure': [
    'Airbnb', 'Air Canada', 'American Airlines', 'Amtrak', 'British Airways', 
    'Delta Air Lines', 'Emirates', 'Expedia', 'Hilton', 'Marriott', 
    'Ritz-Carlton', 'Virgin Atlantic'
  ],
  'Finance & Professional Services': [
    'Accenture', 'Allianz', 'American Express', 'AXA', 'Bank of America', 
    'Bank of Ireland', 'Barclays', 'Citi', 'Deloitte', 'Deutsche Bank', 
    'Goldman Sachs', 'HSBC', 'J.P. Morgan', 'Mastercard', 'Morgan Stanley', 
    'PWC', 'RBS', 'Santander', 'UBS', 'Visa'
  ],
  'Consumer Goods, Retail & CPG': [
    'Aldi', 'Alibaba', 'Amazon', 'Avon', 'Bosch', 'Bose', 'BP', 'Caterpillar', 
    'Clorox', 'Colgate', 'Dollar Shave Club', 'Dove', 'Gilette', 'Häfele', 
    'Hästens', 'Hefty', 'IKEA', 'Johnson & Johnson', 'Kellogg\'s', 'KFC', 
    'LEGO', 'L\'Or', 'Patagonia', 'Pampers', 'P&G', 'Whirlpool'
  ]
};

async function reorganizeBrandTags() {
  console.log('🏢 Reorganizing brand tags by industry categories...\n');
  
  let updatedCount = 0;
  let addedCount = 0;
  let notFoundCount = 0;
  
  // First, add any missing brands and update categories
  for (const [industry, brands] of Object.entries(BRAND_CATEGORIES)) {
    console.log(`\n📂 Processing ${industry} (${brands.length} brands):`);
    
    for (const brandName of brands) {
      try {
        // Check if brand exists and update its category
        const updateResult = await pool.query(
          `UPDATE tags 
           SET category = $1 
           WHERE name = $2 AND type IN ('Curator', 'Self', 'Brand')
           RETURNING id`,
          [industry, brandName]
        );
        
        if (updateResult.rows.length > 0) {
          updatedCount++;
          console.log(`  ✓ Updated: ${brandName}`);
        } else {
          // Brand doesn't exist, add it
          const insertResult = await pool.query(
            `INSERT INTO tags (name, category, type, applicable_roles) 
             VALUES ($1, $2, 'Brand', ARRAY['director', 'creator', 'editor', 'photographer'])
             RETURNING id`,
            [brandName, industry]
          );
          
          if (insertResult.rows.length > 0) {
            addedCount++;
            console.log(`  + Added: ${brandName}`);
            
            // Add to all users
            const tagId = insertResult.rows[0].id;
            await pool.query(
              `INSERT INTO tag_assignments (tag_id, user_id, role)
               SELECT $1, u.id, u.role
               FROM users u
               WHERE u.role IN ('director', 'creator', 'editor', 'photographer') 
               AND u.status = 'active'
               ON CONFLICT (tag_id, user_id, role) DO NOTHING`,
              [tagId]
            );
          }
        }
      } catch (error) {
        notFoundCount++;
        console.log(`  ⚠️ Error processing ${brandName}: ${error.message}`);
      }
    }
  }
  
  console.log(`\n📊 Brand reorganization summary:`);
  console.log(`  Categories updated: ${updatedCount} existing brands`);
  console.log(`  New brands added: ${addedCount}`);
  console.log(`  Errors encountered: ${notFoundCount}`);
  
  // Show brand count by industry
  console.log('\n📈 Brands by industry category:');
  const categoryResult = await pool.query(`
    SELECT category, COUNT(*) as brand_count
    FROM tags 
    WHERE category IN (
      'Technology & Electronics',
      'Automotive & Transportation', 
      'Fashion, Luxury & Beauty',
      'Food & Beverage',
      'Travel, Hospitality & Leisure',
      'Finance & Professional Services',
      'Consumer Goods, Retail & CPG'
    )
    GROUP BY category
    ORDER BY brand_count DESC
  `);
  
  categoryResult.rows.forEach(row => {
    console.log(`  ${row.category}: ${row.brand_count} brands`);
  });
  
  // Clean up old generic "Brand" category tags
  console.log('\n🧹 Cleaning up old generic brand categories...');
  const cleanupResult = await pool.query(`
    UPDATE tags 
    SET category = 'Consumer Goods, Retail & CPG'
    WHERE category = 'Brand' 
    AND type = 'Brand'
    AND name NOT IN (
      SELECT UNNEST(ARRAY[
        ${Object.values(BRAND_CATEGORIES).flat().map(brand => `'${brand.replace(/'/g, "''")}'`).join(', ')}
      ])
    )
  `);
  
  console.log(`  ✓ Moved ${cleanupResult.rowCount || 0} uncategorized brands to Consumer Goods`);
  
  // Show final total
  const totalResult = await pool.query(`
    SELECT COUNT(*) as total_brands
    FROM tags 
    WHERE type = 'Brand' OR category LIKE '%&%'
  `);
  
  console.log(`\n🏢 Total brands in system: ${totalResult.rows[0].total_brands}`);
}

// Run the reorganization
reorganizeBrandTags()
  .then(() => {
    console.log('\n✅ Brand tag reorganization completed!');
    console.log('\n💡 Benefits of the new organization:');
    console.log('  • Brands grouped by industry for easier discovery');
    console.log('  • More intuitive for talent to find relevant brands');
    console.log('  • Better matching for industry-specific projects');
    console.log('  • Cleaner categorization for portfolio filtering');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error reorganizing brand tags:', error);
    process.exit(1);
  });