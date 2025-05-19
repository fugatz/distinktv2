const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testOpenAIConnection() {
  try {
    console.log("Testing connection to OpenAI with GPT-4.1 Nano model...");
    
    const response = await openai.chat.completions.create({
      model: "gpt-4.1-nano",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Hello! Can you confirm you're using the GPT-4.1 Nano model?" }
      ],
    });
    
    console.log("Connection successful!");
    console.log("Response:", response.choices[0].message.content);
    console.log("Model used:", response.model);
    return true;
  } catch (error) {
    console.error("Error connecting to OpenAI:", error.message);
    if (error.response) {
      console.error("Error details:", error.response.data);
    }
    return false;
  }
}

testOpenAIConnection();
