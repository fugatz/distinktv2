const OpenAI = require('openai');

async function testModelNames() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  
  const models = [
    "gpt-4.1-nano",
    "gpt-4-turbo-nano", 
    "gpt-4o-mini",
    "gpt-4o",
    "gpt-4-turbo"
  ];

  console.log('Testing OpenAI model availability...\n');

  for (const model of models) {
    try {
      console.log(`Testing: ${model}`);
      
      const response = await openai.chat.completions.create({
        model: model,
        messages: [
          { role: "system", content: "You are a helpful assistant." },
          { role: "user", content: "Say 'working' if you receive this." }
        ],
        max_tokens: 10,
        temperature: 0.3
      });

      console.log(`✅ ${model}: WORKS`);
      console.log(`   Response: ${response.choices[0].message.content}`);
      console.log(`   Usage: ${JSON.stringify(response.usage)}\n`);
      
    } catch (error) {
      console.log(`❌ ${model}: ${error.message}\n`);
    }
  }
}

testModelNames();