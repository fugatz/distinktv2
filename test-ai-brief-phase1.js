// Test Case 1.1 - Basic PDF Extraction (using text input)
const testBrief = `PROJECT BRIEF

Title: Summer Campaign for Eco-Friendly Water Bottles

Background: Our client, AquaPure, is launching a new line of sustainable water bottles made from recycled materials. They need a compelling video campaign to highlight the environmental benefits.

Business Challenge: Standing out in crowded eco-product market while proving authentic sustainability credentials.

Objectives: 
- Increase brand awareness by 40%
- Drive online sales through e-commerce platform
- Position as eco-leader in beverage industry

Deliverables: 
- 30-second commercial for TV/digital
- 15-second social media cuts (Instagram, TikTok)
- Behind-the-scenes content for YouTube
- Photography for print materials

Budget: $75,000 - $100,000

Timeline: 6 weeks from approval to final delivery

Location: Los Angeles studio and outdoor beach location in Malibu

Target Audience: Environmentally conscious millennials aged 25-40, household income $50k+, active on social media

Project Type: Commercial video production`;

async function loginAndGetCookie(email, password) {
  const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email, password: password })
  });

  if (!loginResponse.ok) {
    throw new Error(`Login failed: ${loginResponse.status}`);
  }

  // Extract session cookie from Set-Cookie header
  const setCookieHeader = loginResponse.headers.get('set-cookie');
  if (!setCookieHeader) {
    throw new Error('No session cookie received');
  }

  return setCookieHeader.split(';')[0]; // Extract just the session part
}

async function testAIExtraction() {
  try {
    console.log('🧪 Test Case 1.1 - Basic PDF Extraction (Text Version)');
    console.log('Logging in first...\n');

    // Login to get authentication cookie
    const sessionCookie = await loginAndGetCookie('clientg@gmail.com', 'Cappikiwi69');
    console.log('✅ Authentication successful');

    console.log('Testing AI field extraction with clear, structured brief...\n');

    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': sessionCookie
      },
      body: JSON.stringify({ text: testBrief })
    });

    if (!response.ok) {
      console.error('❌ Request failed:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      return;
    }

    const result = await response.json();
    
    // Test assertions for Phase 1
    console.log('✅ Response received successfully');
    console.log('📊 Extraction Results:');
    
    if (result.fields) {
      const fieldCount = Object.keys(result.fields).length;
      console.log(`   Fields extracted: ${fieldCount}`);
      
      // Check confidence levels
      const highConfidenceFields = Object.entries(result.fields).filter(
        ([key, field]) => field.confidenceScore >= 0.8
      );
      
      console.log(`   High confidence fields: ${highConfidenceFields.length}`);
      
      // List extracted fields with confidence
      Object.entries(result.fields).forEach(([key, field]) => {
        const confidenceIcon = field.confidenceScore >= 0.8 ? '🟢' : 
                              field.confidenceScore >= 0.6 ? '🟡' : '🔴';
        console.log(`   ${confidenceIcon} ${key}: ${field.confidence} (${field.confidenceScore})`);
      });
    }

    if (result.metadata) {
      console.log(`\n📈 Quality Metrics:`);
      console.log(`   Extraction Quality: ${Math.round(result.metadata.extractionQuality * 100)}%`);
      console.log(`   Missing Fields: ${result.metadata.missingFields.length}`);
      console.log(`   Suggestions: ${result.metadata.suggestions.length}`);
    }

    if (result.benchmarking) {
      console.log(`\n💰 Benchmarking Results:`);
      console.log(`   Budget Position: ${result.benchmarking.industryComparison.position}`);
      console.log(`   Value Optimizations: ${result.benchmarking.valueOptimizations.length}`);
    }

    // Phase 1 Success Criteria
    const phase1Success = (
      result.fields && 
      Object.keys(result.fields).length >= 5 &&
      highConfidenceFields.length >= 3 &&
      result.metadata?.extractionQuality >= 0.7
    );

    console.log(`\n🎯 Phase 1 Test Result: ${phase1Success ? '✅ PASS' : '❌ FAIL'}`);
    
    if (phase1Success) {
      console.log('Ready to proceed to Test Case 1.2');
    } else {
      console.log('Phase 1 requirements not met - needs investigation');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

testAIExtraction();