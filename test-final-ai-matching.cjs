const OpenAI = require('openai');

async function testFinalAIMatching() {
  try {
    console.log('Final AI matching test with gpt-4.1-nano...\n');

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // Test with sample director matching scenario
    const projectBrief = {
      id: 64,
      title: "BMW Electric Vehicle Range",
      description: "Luxury automotive campaign for electric vehicle lineup",
      budget: { min: 600000, max: 900000 },
      location: "Munich, Germany",
      industry: "Automotive"
    };

    const directorProfiles = [
      {
        id: 3,
        name: "Aisha Johnson",
        location: "London",
        geographicProfile: {
          baseLocation: "London",
          territories: ["UK", "Europe"],
          travelWillingness: "international",
          remoteCapable: true,
          travelDayRateMultiplier: 1.5
        }
      },
      {
        id: 4,
        name: "John Smith", 
        location: "London",
        geographicProfile: {
          baseLocation: "London",
          territories: ["US West Coast", "California"],
          travelWillingness: "national",
          remoteCapable: true,
          travelDayRateMultiplier: 1.3
        }
      }
    ];

    const systemPrompt = `You are an AI director matching system. Analyze project-director compatibility and return JSON with geographic scoring.

Return format:
{
  "directors": [
    {
      "directorId": number,
      "matchScore": number,
      "matchAreas": {
        "creative": number,
        "technical": number, 
        "practical": number,
        "personal": number
      },
      "matchStrengths": [string],
      "matchWeaknesses": [string],
      "geographicCompatibility": number
    }
  ]
}`;

    const userMessage = `PROJECT: ${JSON.stringify(projectBrief)}
DIRECTORS: ${JSON.stringify(directorProfiles)}

Analyze matches with emphasis on geographic compatibility for Munich location.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 1500
    });

    const result = JSON.parse(response.choices[0].message.content);

    console.log('AI Matching Results for BMW Campaign in Munich:');
    console.log(`Model: gpt-4.1-nano`);
    console.log(`Usage: ${JSON.stringify(response.usage)}\n`);

    if (result.directors) {
      result.directors.forEach((match, index) => {
        console.log(`${index + 1}. ${directorProfiles.find(d => d.id === match.directorId)?.name}`);
        console.log(`   Overall Match: ${match.matchScore}%`);
        console.log(`   Geographic Compatibility: ${match.geographicCompatibility || 'N/A'}%`);
        console.log(`   Area Scores: C:${match.matchAreas.creative}% T:${match.matchAreas.technical}% P:${match.matchAreas.practical}% Per:${match.matchAreas.personal}%`);
        console.log(`   Key Strengths: ${match.matchStrengths.slice(0, 2).join(', ')}`);
        console.log(`   Considerations: ${match.matchWeaknesses.slice(0, 1).join(', ')}\n`);
      });
    }

    console.log('System Status: AI matching with geographic scoring operational');

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testFinalAIMatching();