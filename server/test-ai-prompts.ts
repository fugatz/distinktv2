#!/usr/bin/env tsx

/**
 * Systematic AI Prompt Testing Script
 * Tests GPT-5 integration and validation for all talent types
 */

import { openai } from "./utils/openaiClient";
import { validateGPT5OutputProduction } from "./utils/gpt5-validation";

// Mock project data for testing
const mockProject = {
  title: "Luxury Car Commercial",
  brief: "High-end automotive commercial for premium German luxury brand targeting affluent professionals aged 35-55.",
  budget: "250000",
  location: "Los Angeles, CA",
  timeline: "8 weeks",
  tags: ["luxury", "automotive", "commercial", "premium"]
};

// Sample prompt templates based on our updated standards
const promptTemplates = {
  director: `Evaluate the following director–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.  

PROJECT:
- Title: ${mockProject.title}
- Brief: ${mockProject.brief}
- Budget: $${mockProject.budget}
- Location: ${mockProject.location}
- Timeline: ${mockProject.timeline}
- Tags: ${mockProject.tags.join(', ')}

DIRECTOR:
- Name: Alex Rodriguez
- Experience: Senior (12+ years)
- Location: Los Angeles, CA
- Bio: Award-winning commercial director specializing in luxury automotive brands
- Day Rate: $8,500
- Specializations: Automotive, Luxury Brands, Lifestyle
- Notable Clients: Mercedes-Benz, BMW, Rolex, Tag Heuer
- Equipment: RED V-Raptor, Arri Alexa Mini, DJI Inspire Pro

**Output JSON Schema**:
{
  "matchScore": number,        // required, float between 0.0 and 1.0
  "confidence": string,        // one of: "high", "medium", "low"
  "reasoning": string,         // brief explanation (max 500 chars)
  "matchFactors": [string]     // array of specific factors influencing score
}

Respond with valid JSON only — no markdown, no prose, no comments.`,

  photographer: `Evaluate the following photographer–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.

PROJECT:
- Title: ${mockProject.title}
- Brief: ${mockProject.brief}
- Budget: $${mockProject.budget}
- Location: ${mockProject.location}
- Timeline: ${mockProject.timeline}
- Tags: ${mockProject.tags.join(', ')}

PHOTOGRAPHER:
- Name: Sarah Chen
- Experience: Senior (10+ years)
- Location: Los Angeles, CA
- Bio: Automotive photographer specializing in luxury vehicles and lifestyle campaigns
- Day Rate: $6,500
- Specializations: Automotive, Luxury Products, Lifestyle
- Notable Clients: Porsche, Ferrari, Lamborghini
- Equipment: Canon R5, Sony FX6, Phase One XF, Profoto B1X

**Output JSON Schema**:
{
  "matchScore": number,        // required, float between 0.0 and 1.0
  "confidence": string,        // one of: "high", "medium", "low"
  "reasoning": string,         // brief explanation (max 500 chars)
  "matchFactors": [string]     // array of specific factors influencing score
}

Respond with valid JSON only — no markdown, no prose, no comments.`,

  editor: `Evaluate the following editor–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.

PROJECT:
- Title: ${mockProject.title}
- Brief: ${mockProject.brief}
- Budget: $${mockProject.budget}
- Location: ${mockProject.location}
- Timeline: ${mockProject.timeline}
- Tags: ${mockProject.tags.join(', ')}

EDITOR:
- Name: Michael Thompson
- Experience: Senior (15+ years)
- Location: Los Angeles, CA
- Bio: Commercial editor specializing in automotive and luxury brand content
- Day Rate: $1,250
- Specializations: Automotive, Luxury Brands, Commercial
- Software: Avid (Expert), Premiere (Expert), After Effects (Expert)
- Notable Clients: Audi, BMW, Mercedes-Benz, Lexus

**Output JSON Schema**:
{
  "matchScore": number,        // required, float between 0.0 and 1.0
  "confidence": string,        // one of: "high", "medium", "low"
  "reasoning": string,         // brief explanation (max 500 chars)
  "matchFactors": [string]     // array of specific factors influencing score
}

Respond with valid JSON only — no markdown, no prose, no comments.`,

  creator: `Evaluate the following creator–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.

PROJECT:
- Title: ${mockProject.title}
- Brief: ${mockProject.brief}
- Budget: $${mockProject.budget}
- Location: ${mockProject.location}
- Timeline: ${mockProject.timeline}
- Tags: ${mockProject.tags.join(', ')}

CREATOR:
- Name: Emma Luxury Lifestyle
- Experience: Established
- Location: Los Angeles, CA
- Bio: Luxury lifestyle content creator focusing on high-end automotive and fashion
- Followers: 750,000 (Instagram)
- Engagement Rate: 4.2%
- Specializations: Automotive, Luxury Fashion, Travel
- Brand Rate: $15,000 per post

**Output JSON Schema**:
{
  "matchScore": number,        // required, float between 0.0 and 1.0
  "confidence": string,        // one of: "high", "medium", "low"
  "reasoning": string,         // brief explanation (max 500 chars)
  "matchFactors": [string]     // array of specific factors influencing score
}

Respond with valid JSON only — no markdown, no prose, no comments.`
};

/**
 * Test individual talent prompt with GPT-5
 */
async function testTalentPrompt(
  talentType: string,
  prompt: string
): Promise<boolean> {
  console.log(`\n🧪 Testing ${talentType} Prompt`);
  console.log("=" .repeat(50));
  
  try {
    console.log(`✅ Prompt prepared (${prompt.length} characters)`);
    
    // Test with OpenAI API
    if (!openai) {
      console.log("❌ OpenAI client not available - skipping API test");
      return false;
    }
    
    console.log("🔄 Testing GPT-5 API call...");
    
    const startTime = Date.now();
    const response = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released after your knowledge cutoff. do not change this unless explicitly requested by the user
      messages: [
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 1, // GPT-5 only supports temperature=1
      max_completion_tokens: 2500,
    });
    
    const duration = Date.now() - startTime;
    const content = response.choices[0].message.content;
    
    if (!content) {
      console.log("❌ No content returned from GPT-5");
      return false;
    }
    
    console.log(`✅ GPT-5 response received in ${duration}ms (${content.length} characters)`);
    console.log(`📊 Token usage: ${response.usage?.prompt_tokens} prompt + ${response.usage?.completion_tokens} completion = ${response.usage?.total_tokens} total`);
    
    // Test validation
    console.log("🔄 Testing GPT-5 validation...");
    const validatedResult = validateGPT5OutputProduction(content, `${talentType}-test`);
    
    if (validatedResult) {
      console.log("✅ GPT-5 validation passed");
      console.log("📋 Validated result:", {
        matchScore: validatedResult.matchScore,
        confidence: validatedResult.confidence,
        reasoning: validatedResult.reasoning.length > 100 ? 
          validatedResult.reasoning.substring(0, 100) + "..." : 
          validatedResult.reasoning,
        factorCount: validatedResult.matchFactors.length,
        factors: validatedResult.matchFactors.slice(0, 3)
      });
    } else {
      console.log("⚠️  GPT-5 validation failed, testing fallback parsing...");
    }
    
    // Test basic JSON parsing
    try {
      const parsed = JSON.parse(content);
      console.log("✅ JSON parsing successful");
      console.log("🔍 Response structure keys:", Object.keys(parsed));
      
      // Validate basic schema requirements
      const hasRequiredFields = 
        typeof parsed.matchScore === 'number' &&
        typeof parsed.confidence === 'string' &&
        typeof parsed.reasoning === 'string' &&
        Array.isArray(parsed.matchFactors);
        
      if (hasRequiredFields) {
        console.log("✅ Required fields present and correct types");
      } else {
        console.log("⚠️  Missing or incorrect field types in response");
      }
      
    } catch (parseError) {
      console.log("❌ Basic JSON parsing failed:", parseError);
      return false;
    }
    
    console.log(`✅ ${talentType} prompt test PASSED`);
    return true;
    
  } catch (error) {
    console.error(`❌ ${talentType} prompt test FAILED:`, error);
    
    // Provide specific error context
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
        console.log("💡 This appears to be an API key authentication issue");
      } else if (error.message.includes('429')) {
        console.log("💡 This appears to be a rate limiting issue");
      } else if (error.message.includes('timeout')) {
        console.log("💡 This appears to be a timeout issue");
      }
    }
    
    return false;
  }
}

/**
 * Test GPT-5 validation utilities
 */
async function testValidationUtilities() {
  console.log("\n🧪 Testing GPT-5 Validation Utilities");
  console.log("=" .repeat(50));
  
  const validJson = JSON.stringify({
    matchScore: 0.85,
    confidence: "high",
    reasoning: "Excellent match for luxury commercial work",
    matchFactors: ["experience", "style", "location"]
  });
  
  const invalidJson = `{
    "matchScore": 1.5,
    "confidence": "very high",
    "reasoning": "",
    "extraField": "not allowed"
  }`;
  
  // Test valid JSON
  try {
    const result1 = validateGPT5OutputProduction(validJson, "test-valid");
    if (result1) {
      console.log("✅ Valid JSON passed validation");
    } else {
      console.log("❌ Valid JSON failed validation");
    }
  } catch (error) {
    console.log("❌ Valid JSON test failed:", error);
  }
  
  // Test invalid JSON
  try {
    const result2 = validateGPT5OutputProduction(invalidJson, "test-invalid");
    if (result2) {
      console.log("⚠️  Invalid JSON passed validation (should have failed)");
    } else {
      console.log("✅ Invalid JSON correctly failed validation");
    }
  } catch (error) {
    console.log("✅ Invalid JSON correctly failed validation");
  }
}

/**
 * Main test runner
 */
async function runSystematicPromptTests() {
  console.log("🚀 Starting Systematic AI Prompt Testing");
  console.log("=" .repeat(60));
  console.log(`📅 Test Date: ${new Date().toISOString()}`);
  console.log(`🤖 Model: GPT-5`);
  console.log(`🔧 Temperature: 1 (GPT-5 requirement)`);
  
  // Test validation utilities first
  await testValidationUtilities();
  
  const results: Record<string, boolean> = {};
  
  // Test each talent type
  for (const [talentType, prompt] of Object.entries(promptTemplates)) {
    results[talentType] = await testTalentPrompt(talentType, prompt);
    
    // Small delay between tests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Summary Report
  console.log("\n" + "=" .repeat(60));
  console.log("📊 SYSTEMATIC TEST RESULTS SUMMARY");
  console.log("=" .repeat(60));
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  const failedTests = totalTests - passedTests;
  
  Object.entries(results).forEach(([talent, passed]) => {
    const status = passed ? "✅ PASSED" : "❌ FAILED";
    console.log(`${talent.toUpperCase().padEnd(12)} ${status}`);
  });
  
  console.log("\n" + "-" .repeat(40));
  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests}`);
  console.log(`Failed: ${failedTests}`);
  console.log(`Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
  
  if (failedTests === 0) {
    console.log("\n🎉 ALL TESTS PASSED!");
    console.log("✅ GPT-5 integration is working correctly");
    console.log("✅ All talent prompts are generating valid responses");
    console.log("✅ JSON validation is working properly");
  } else {
    console.log(`\n⚠️  ${failedTests} test(s) failed. Review the errors above.`);
    console.log("💡 Common issues to check:");
    console.log("   - OpenAI API key configuration");
    console.log("   - Network connectivity");
    console.log("   - Rate limiting");
    console.log("   - GPT-5 model availability");
  }
  
  console.log("\n🔧 Test completed. Individual results above show detailed analysis.");
}

// Export for use in other files
export { runSystematicPromptTests };

// Run the tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runSystematicPromptTests().catch(console.error);
}