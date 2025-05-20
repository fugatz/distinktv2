import { OpenAI } from 'openai';
import assert from 'assert';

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
    
    // Perform validations with assertions
    assert.ok(response, "Response should exist");
    assert.ok(response.choices, "Response should have choices array");
    assert.ok(response.choices.length > 0, "Response should have at least one choice");
    assert.ok(response.choices[0].message, "Response should have a message");
    assert.ok(response.choices[0].message.content, "Response should have message content");
    assert.ok(response.model, "Response should specify the model used");
    assert.ok(response.model.includes("gpt-4.1"), "Model should be from the GPT-4.1 family");
    
    console.log("✅ All validations passed!");
    console.log("Response:", response.choices[0].message.content);
    console.log("Model used:", response.model);
    return { success: true, model: response.model };
  } catch (error) {
    console.error("❌ Error connecting to OpenAI:", error.message);
    if (error.response) {
      console.error("Error details:", error.response.data);
    }
    if (error.name === 'AssertionError') {
      console.error("Validation failed:", error.message);
    }
    return { success: false, error: error.message };
  }
}

// Run the test
(async () => {
  const result = await testOpenAIConnection();
  if (result.success) {
    console.log(`Connection test successful using model: ${result.model}`);
    process.exit(0);
  } else {
    console.error(`Connection test failed: ${result.error}`);
    process.exit(1);
  }
})();
