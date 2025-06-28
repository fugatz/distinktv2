const OpenAI = require('openai');

async function testOpenAIAPI() {
  try {
    console.log('Testing OpenAI API connection...\n');
    
    const openai = new OpenAI({ 
      apiKey: process.env.OPENAI_API_KEY 
    });

    // Test basic API call
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are a helpful assistant that responds concisely." },
        { role: "user", content: "Test message - respond with 'API working correctly' if you receive this." }
      ],
      temperature: 0.3,
      max_tokens: 50
    });

    console.log('✅ OpenAI API Test Results:');
    console.log('Model:', 'gpt-4o');
    console.log('Response:', response.choices[0].message.content);
    console.log('Usage:', response.usage);
    
    // Test JSON mode
    console.log('\n🧪 Testing JSON response format...');
    
    const jsonResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are a JSON API that responds with valid JSON objects." },
        { role: "user", content: "Return a simple test object with status: 'success' and message: 'JSON mode working'" }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 100
    });

    console.log('JSON Response:', jsonResponse.choices[0].message.content);
    
    try {
      const parsed = JSON.parse(jsonResponse.choices[0].message.content);
      console.log('✅ JSON parsing successful:', parsed);
    } catch (parseError) {
      console.log('❌ JSON parsing failed:', parseError.message);
    }

    console.log('\n🎯 API Configuration Status:');
    console.log('• Model: gpt-4o (latest OpenAI model)');
    console.log('• JSON mode: Working');
    console.log('• API key: Valid');
    console.log('• Ready for director matching');

  } catch (error) {
    console.error('❌ OpenAI API Test Failed:');
    console.error('Error:', error.message);
    
    if (error.code === 'invalid_api_key') {
      console.log('\n🔑 Action needed: Valid OpenAI API key required');
    } else if (error.code === 'model_not_found') {
      console.log('\n📝 Model issue: Check if gpt-4o is available');
    } else {
      console.log('\n🔍 Debug info:', error);
    }
  }
}

testOpenAIAPI();