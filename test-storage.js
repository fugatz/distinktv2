const { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } = require("./server/services/object-storage.js");

async function test() {
  console.log("Testing fixed Object Storage...");
  console.log("Configured:", isObjectStorageConfigured());
  console.log("Production:", isProductionEnvironment());
  
  if (!isObjectStorageConfigured()) return;
  
  try {
    const testBuffer = Buffer.from("TEST IMAGE DATA");
    const url = await uploadFileToStorage("test-fixed.txt", testBuffer, "text/plain");
    console.log("Upload URL:", url);
    
    const fetch = require("node-fetch");
    const response = await fetch(url);
    console.log("Status:", response.status);
    if (response.status === 200) {
      console.log("Content:", await response.text());
      console.log("✅ Object Storage working!");
    } else {
      console.log("❌ File not accessible");
    }
  } catch (error) {
    console.error("Error:", error.message);
  }
}

test();
