const { Pool } = require('pg');
const OpenAI = require('openai');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testImprovedPrompt() {
  console.log('🧪 Testing Improved AI Matching Prompt');
  console.log('====================================');
  
  try {
    // Get a sample project
    const projectResult = await pool.query(`
      SELECT id, title, budget_min, budget_max, location, project_type, description
      FROM projects 
      WHERE title LIKE '%Tesla%'
      LIMIT 1
    `);
    
    if (projectResult.rows.length === 0) {
      console.log('No test project found');
      return;
    }
    
    const project = projectResult.rows[0];
    console.log(`Testing with: "${project.title}"`);
    
    // Get sample directors
    const directorsResult = await pool.query(`
      SELECT id, user_id, location, experience_level, bio
      FROM director_profiles 
      WHERE location IS NOT NULL AND location != ''
      LIMIT 3
    `);
    
    console.log(`Using ${directorsResult.rows.length} directors for testing`);
    
    // Test the new prompt directly with OpenAI
    const testPrompt = `
You are an AI matching assistant for the commercial director platform Distinkt.co.

Your task is to evaluate a project brief and a list of director profiles, and return the top-matching directors based on alignment across creative, technical, practical, and personal dimensions.

---

**Instructions:**

For each director, return the following structured data:

1. **matchScore**: A number from 0–100 indicating overall alignment with the project.
2. **matchReasons**: A list of specific reasons this director is a good fit.
3. **matchAreas**: A breakdown of alignment across:
   - creative: visual style, storytelling approach
   - technical: skill level, experience, required capabilities
   - practical: location, availability, budget compatibility
   - personal: working style compatibility with client preferences
4. **matchStrengths**: Key strengths of this director for this specific project.
5. **matchWeaknesses**: Potential shortcomings or less ideal areas.
6. **creativeProfile**: A short narrative profile containing:
   - identity: their unique background or point of view
   - creativeStyle: tone, style, storytelling preferences
   - workingApproach: how they direct and collaborate
   - psychologicalTraits: personality traits relevant to creative work
   - marketPositioning: what makes them stand out in the industry
   - projectFitSpecifics: why this director is a strong fit for this particular job
   - potentialChallenges: any realistic concerns or limitations

---

**Consider the following factors in your analysis:**

- Visual style compatibility with the project brief
- Budget fit and expected production scale
- Experience level and relevant portfolio examples
- Travel willingness, location, regions served, and passport/visa considerations
- Remote work capability (pre/post)
- Personality fit and collaboration style
- Industry knowledge or cultural perspective alignment
- Past project themes or creative tendencies

---

**Handling Missing Data:**

If a director profile lacks information, treat it as neutral—not negative.

---

**Return Format (JSON array of up to 3 results):**
[
  {
    "directorId": 123,
    "matchScore": 92,
    "matchReasons": ["Strong alignment with visual style", "Extensive automotive experience"],
    "matchAreas": {
      "creative": 95,
      "technical": 90,
      "practical": 85,
      "personal": 88
    },
    "matchStrengths": ["Experienced in fast-paced productions", "Strong visual aesthetic"],
    "matchWeaknesses": ["Limited experience with overseas clients"],
    "creativeProfile": {
      "identity": "...",
      "creativeStyle": "...",
      "workingApproach": "...",
      "psychologicalTraits": "...",
      "marketPositioning": "...",
      "projectFitSpecifics": "...",
      "potentialChallenges": "..."
    }
  }
]
    `;
    
    const testMessage = `
PROJECT BRIEF:
Title: ${project.title}
Description: ${project.description || 'Premium automotive commercial campaign'}
Budget: $${project.budget_min.toLocaleString()}-$${project.budget_max.toLocaleString()}
Location: ${project.location}
Industry: Automotive
Required Experience: Senior
Visual Style: Modern, Premium, Tech-focused
Required Skills: Commercial Direction, Automotive, Visual Storytelling
Preferred Approach: Collaborative and innovative
Client Preferences: High production value with creative excellence

DIRECTOR PROFILES:
${JSON.stringify(directorsResult.rows.map(d => ({
  id: d.id,
  name: `Director ${d.id}`,
  location: d.location,
  experienceLevel: d.experience_level,
  bio: d.bio || 'Experienced commercial director'
})), null, 2)}

Please analyze each director and return a JSON array of the top 3 matches with their match scores and details.
    `;
    
    console.log('\nTesting improved prompt...');
    const startTime = Date.now();
    
    const response = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [
        { role: "system", content: testPrompt },
        { role: "user", content: testMessage }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
    });
    
    const duration = Date.now() - startTime;
    const content = response.choices[0].message.content;
    
    console.log(`Completed in ${duration}ms`);
    
    if (content) {
      try {
        const result = JSON.parse(content);
        console.log('\n✅ Successfully parsed response');
        console.log('Response structure:', Object.keys(result));
        console.log(`Found ${result.length || result.matches?.length || 0} matches`);
        
        // Debug the actual response
        console.log('Raw parsed result:', JSON.stringify(result, null, 2));
        
        const matches = result.matches || result;
        if (Array.isArray(matches) && matches.length > 0) {
          matches.forEach((match, index) => {
            console.log(`\nMatch ${index + 1}:`);
            console.log(`  Director ID: ${match.directorId}`);
            console.log(`  Score: ${match.matchScore}%`);
            console.log(`  Reasons: ${match.matchReasons?.length || 0} provided`);
            console.log(`  Strengths: ${match.matchStrengths?.length || 0} identified`);
            console.log(`  Creative Profile: ${match.creativeProfile ? 'Complete' : 'Missing'}`);
            
            if (match.creativeProfile) {
              console.log(`    - Identity: ${match.creativeProfile.identity ? 'Yes' : 'No'}`);
              console.log(`    - Style: ${match.creativeProfile.creativeStyle ? 'Yes' : 'No'}`);
              console.log(`    - Approach: ${match.creativeProfile.workingApproach ? 'Yes' : 'No'}`);
            }
          });
          
          console.log('\n📊 Quality Assessment:');
          const avgScore = matches.reduce((sum, m) => sum + (m.matchScore || 0), 0) / matches.length;
          console.log(`  Average score: ${avgScore.toFixed(1)}%`);
          console.log(`  Complete profiles: ${matches.filter(m => m.creativeProfile).length}/${matches.length}`);
          console.log(`  Structured data: ${matches.filter(m => m.matchAreas).length}/${matches.length}`);
        }
        
      } catch (parseError) {
        console.log('❌ Failed to parse response:', parseError.message);
        console.log('Raw response:', content.substring(0, 500));
      }
    }
    
    console.log('\n🎉 Improved Prompt Test Complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  testImprovedPrompt().catch(console.error);
}