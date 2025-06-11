const { Client } = require('pg');
const OpenAI = require('openai');

async function testSimpleAIMatching() {
  try {
    console.log('Testing AI matching with minimal data...\n');

    // Initialize OpenAI
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // Simple test data
    const projectBrief = {
      id: 1,
      title: "Tesla Campaign",
      description: "Premium electric vehicle campaign",
      budget: { min: 500000, max: 750000 },
      location: "San Francisco, CA",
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
          remoteCapable: true
        }
      }
    ];

    const systemPrompt = `You are a director matching system. Return a JSON object with a "directors" array containing match analysis for each director.

Format:
{
  "directors": [
    {
      "directorId": number,
      "matchScore": number,
      "matchReasons": [string],
      "matchAreas": {
        "creative": number,
        "technical": number,
        "practical": number,
        "personal": number
      },
      "matchStrengths": [string],
      "matchWeaknesses": [string]
    }
  ]
}`;

    const userMessage = `PROJECT: ${JSON.stringify(projectBrief)}
DIRECTORS: ${JSON.stringify(directorProfiles)}

Analyze match compatibility.`;

    console.log('Making OpenAI API call...');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 1000
    });

    console.log('Response received');
    console.log('Usage:', response.usage);

    const content = response.choices[0].message.content;
    const result = JSON.parse(content);

    if (result.directors && result.directors.length > 0) {
      const match = result.directors[0];
      console.log('\nMatch Result:');
      console.log(`Director: ${match.directorId}`);
      console.log(`Score: ${match.matchScore}%`);
      console.log(`Areas: Creative ${match.matchAreas.creative}%, Technical ${match.matchAreas.technical}%, Practical ${match.matchAreas.practical}%, Personal ${match.matchAreas.personal}%`);
      console.log(`Strengths: ${match.matchStrengths.join(', ')}`);
      
      console.log('\nAI Matching System Status: WORKING');
    } else {
      console.log('Unexpected response format');
      console.log('Raw response:', content);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
    if (error.code) {
      console.log('Error code:', error.code);
    }
  }
}

testSimpleAIMatching();