console.log("Environment test:");
console.log("NODE_ENV:", process.env.NODE_ENV || "not set");
console.log("REPLIT_BUCKET_ID:", process.env.REPLIT_BUCKET_ID ? "configured" : "not set");
console.log("REPLIT_DOMAINS:", process.env.REPLIT_DOMAINS || "not set");

// Test production detection
const hasNodeEnvProd = process.env.NODE_ENV === "production";
const hasBucketId = !!process.env.REPLIT_BUCKET_ID;
const hasReplitDomains = !!process.env.REPLIT_DOMAINS;

console.log("\nProduction detection:");
console.log("- NODE_ENV=production:", hasNodeEnvProd);
console.log("- Object Storage configured:", hasBucketId);
console.log("- Replit domains present:", hasReplitDomains);
console.log("- Will use Object Storage:", hasBucketId && (hasNodeEnvProd || hasReplitDomains));
