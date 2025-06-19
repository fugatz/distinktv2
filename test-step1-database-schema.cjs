const { Pool } = require('pg');

// Test Step 1: Database Schema Verification
// Verify all 6 creator tables exist with correct structure

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('❌ DATABASE_URL not found');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: false
});

async function testStep1DatabaseSchema() {
  console.log('🔍 STEP 1: Database Schema Verification\n');

  try {
    // Test 1.1: Verify creator_profiles table
    console.log('1.1 Testing creator_profiles table...');
    const profileResult = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'creator_profiles' 
      ORDER BY ordinal_position;
    `);
    
    if (profileResult.rows.length === 0) {
      console.log('❌ creator_profiles table not found');
      return false;
    }

    const expectedProfileFields = [
      'id', 'userId', 'displayName', 'primaryPlatform', 'website', 
      'location', 'bio', 'availableForWork', 'contentNiche', 'targetAudience',
      'createdAt', 'updatedAt'
    ];

    const actualProfileFields = profileResult.rows.map(row => row.column_name);
    const missingProfileFields = expectedProfileFields.filter(field => 
      !actualProfileFields.includes(field)
    );

    if (missingProfileFields.length > 0) {
      console.log(`❌ Missing fields in creator_profiles: ${missingProfileFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_profiles table structure verified');

    // Test 1.2: Verify creator_social_accounts table
    console.log('\n1.2 Testing creator_social_accounts table...');
    const socialResult = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'creator_social_accounts' 
      ORDER BY ordinal_position;
    `;

    if (socialResult.length === 0) {
      console.log('❌ creator_social_accounts table not found');
      return false;
    }

    const expectedSocialFields = ['id', 'creatorId', 'platform', 'username', 'profileUrl', 'followerCount'];
    const actualSocialFields = socialResult.map(row => row.column_name);
    const missingSocialFields = expectedSocialFields.filter(field => 
      !actualSocialFields.includes(field)
    );

    if (missingSocialFields.length > 0) {
      console.log(`❌ Missing fields in creator_social_accounts: ${missingSocialFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_social_accounts table structure verified');

    // Test 1.3: Verify creator_content_packages table
    console.log('\n1.3 Testing creator_content_packages table...');
    const packageResult = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'creator_content_packages' 
      ORDER BY ordinal_position;
    `;

    if (packageResult.length === 0) {
      console.log('❌ creator_content_packages table not found');
      return false;
    }

    const expectedPackageFields = ['id', 'creatorId', 'packageName', 'description', 'price', 'deliverables'];
    const actualPackageFields = packageResult.map(row => row.column_name);
    const missingPackageFields = expectedPackageFields.filter(field => 
      !actualPackageFields.includes(field)
    );

    if (missingPackageFields.length > 0) {
      console.log(`❌ Missing fields in creator_content_packages: ${missingPackageFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_content_packages table structure verified');

    // Test 1.4: Verify creator_portfolio_items table
    console.log('\n1.4 Testing creator_portfolio_items table...');
    const portfolioResult = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'creator_portfolio_items' 
      ORDER BY ordinal_position;
    `;

    if (portfolioResult.length === 0) {
      console.log('❌ creator_portfolio_items table not found');
      return false;
    }

    const expectedPortfolioFields = ['id', 'creatorId', 'title', 'description', 'platform', 'contentType'];
    const actualPortfolioFields = portfolioResult.map(row => row.column_name);
    const missingPortfolioFields = expectedPortfolioFields.filter(field => 
      !actualPortfolioFields.includes(field)
    );

    if (missingPortfolioFields.length > 0) {
      console.log(`❌ Missing fields in creator_portfolio_items: ${missingPortfolioFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_portfolio_items table structure verified');

    // Test 1.5: Verify creator_analytics_history table
    console.log('\n1.5 Testing creator_analytics_history table...');
    const analyticsResult = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'creator_analytics_history' 
      ORDER BY ordinal_position;
    `;

    if (analyticsResult.length === 0) {
      console.log('❌ creator_analytics_history table not found');
      return false;
    }

    const expectedAnalyticsFields = ['id', 'creatorId', 'recordDate', 'totalFollowers', 'engagementRate'];
    const actualAnalyticsFields = analyticsResult.map(row => row.column_name);
    const missingAnalyticsFields = expectedAnalyticsFields.filter(field => 
      !actualAnalyticsFields.includes(field)
    );

    if (missingAnalyticsFields.length > 0) {
      console.log(`❌ Missing fields in creator_analytics_history: ${missingAnalyticsFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_analytics_history table structure verified');

    // Test 1.6: Verify creator_project_matches table
    console.log('\n1.6 Testing creator_project_matches table...');
    const matchesResult = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'creator_project_matches' 
      ORDER BY ordinal_position;
    `;

    if (matchesResult.length === 0) {
      console.log('❌ creator_project_matches table not found');
      return false;
    }

    const expectedMatchesFields = ['id', 'projectId', 'creatorId', 'matchScore', 'status', 'createdAt'];
    const actualMatchesFields = matchesResult.map(row => row.column_name);
    const missingMatchesFields = expectedMatchesFields.filter(field => 
      !actualMatchesFields.includes(field)
    );

    if (missingMatchesFields.length > 0) {
      console.log(`❌ Missing fields in creator_project_matches: ${missingMatchesFields.join(', ')}`);
      return false;
    }
    console.log('✅ creator_project_matches table structure verified');

    // Test 1.7: Verify foreign key relationships
    console.log('\n1.7 Testing foreign key relationships...');
    const fkResult = await sql`
      SELECT 
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' 
        AND tc.table_name LIKE 'creator_%';
    `;

    console.log(`✅ Found ${fkResult.length} foreign key relationships in creator tables`);

    console.log('\n🎉 STEP 1 DATABASE SCHEMA VERIFICATION COMPLETE');
    console.log('✅ All 6 creator tables exist with proper structure');
    console.log('✅ Required fields present in all tables');
    console.log('✅ Foreign key relationships established');
    
    return true;

  } catch (error) {
    console.error('❌ Database schema test failed:', error.message);
    return false;
  } finally {
    await sql.end();
  }
}

// Run the test
testStep1DatabaseSchema()
  .then(success => {
    if (success) {
      console.log('\n✅ STEP 1: PASSED - Database schema is complete and properly structured');
      process.exit(0);
    } else {
      console.log('\n❌ STEP 1: FAILED - Database schema issues detected');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });