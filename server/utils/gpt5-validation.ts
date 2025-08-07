/**
 * GPT-5 Output Validation Utilities
 * Provides regex and schema validation for GPT-5 JSON responses
 */

// Strict regex for exact key order and format validation
const STRICT_MATCH_RESULT_REGEX = /^\{\s*"matchScore"\s*:\s*(0(\.\d+)?|1(\.0+)?),\s*"confidence"\s*:\s*"(high|medium|low)",\s*"reasoning"\s*:\s*"([^"]*)",\s*"matchFactors"\s*:\s*\[\s*(?:"[^"]*"(?:\s*,\s*"[^"]*")*)?\s*\]\s*\}$/;

// More lenient regex for flexible key order
const LENIENT_JSON_REGEX = /^\s*\{[\s\S]*\}\s*$/;

// JSON Schema for comprehensive validation
const MATCH_RESULT_SCHEMA = {
  type: "object",
  properties: {
    matchScore: {
      type: "number",
      minimum: 0.0,
      maximum: 1.0
    },
    confidence: {
      type: "string",
      enum: ["high", "medium", "low"]
    },
    reasoning: {
      type: "string",
      maxLength: 500
    },
    matchFactors: {
      type: "array",
      items: {
        type: "string"
      },
      maxItems: 10
    }
  },
  required: ["matchScore", "confidence", "reasoning", "matchFactors"],
  additionalProperties: false
};

export interface MatchResult {
  matchScore: number;
  confidence: "high" | "medium" | "low";
  reasoning: string;
  matchFactors: string[];
}

export class GPT5ValidationError extends Error {
  constructor(message: string, public rawOutput?: string) {
    super(message);
    this.name = "GPT5ValidationError";
  }
}

/**
 * Validates GPT-5 output using strict regex pattern
 * Best for development and debugging - catches exact format issues
 */
export function validateGPT5OutputStrict(output: string): MatchResult {
  const trimmed = output.trim();
  
  if (!STRICT_MATCH_RESULT_REGEX.test(trimmed)) {
    throw new GPT5ValidationError(
      "GPT-5 output does not match strict format requirements",
      trimmed
    );
  }
  
  try {
    return JSON.parse(trimmed) as MatchResult;
  } catch (error) {
    throw new GPT5ValidationError(
      "Valid regex but failed JSON parsing",
      trimmed
    );
  }
}

/**
 * Validates GPT-5 output using flexible schema validation
 * Best for production - handles key order variations gracefully
 */
export function validateGPT5OutputLenient(output: string): MatchResult {
  const trimmed = output.trim();
  
  // Basic JSON structure check
  if (!LENIENT_JSON_REGEX.test(trimmed)) {
    throw new GPT5ValidationError(
      "Output is not valid JSON structure",
      trimmed
    );
  }
  
  let parsed: any;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    throw new GPT5ValidationError(
      "Failed to parse JSON",
      trimmed
    );
  }
  
  // Schema validation
  const validationErrors = validateMatchResultSchema(parsed);
  if (validationErrors.length > 0) {
    throw new GPT5ValidationError(
      `Schema validation failed: ${validationErrors.join(", ")}`,
      trimmed
    );
  }
  
  return parsed as MatchResult;
}

/**
 * Manual schema validation (avoiding external dependencies)
 */
function validateMatchResultSchema(obj: any): string[] {
  const errors: string[] = [];
  
  if (typeof obj !== "object" || obj === null) {
    errors.push("Must be an object");
    return errors;
  }
  
  // Check required fields
  if (typeof obj.matchScore !== "number") {
    errors.push("matchScore must be a number");
  } else if (obj.matchScore < 0 || obj.matchScore > 1) {
    errors.push("matchScore must be between 0.0 and 1.0");
  }
  
  if (typeof obj.confidence !== "string") {
    errors.push("confidence must be a string");
  } else if (!["high", "medium", "low"].includes(obj.confidence)) {
    errors.push("confidence must be 'high', 'medium', or 'low'");
  }
  
  if (typeof obj.reasoning !== "string") {
    errors.push("reasoning must be a string");
  } else if (obj.reasoning.length > 500) {
    errors.push("reasoning must be 500 characters or less");
  }
  
  if (!Array.isArray(obj.matchFactors)) {
    errors.push("matchFactors must be an array");
  } else {
    if (obj.matchFactors.length > 10) {
      errors.push("matchFactors must have 10 items or fewer");
    }
    
    for (let i = 0; i < obj.matchFactors.length; i++) {
      if (typeof obj.matchFactors[i] !== "string") {
        errors.push(`matchFactors[${i}] must be a string`);
      }
    }
  }
  
  // Check for unexpected properties
  const allowedKeys = ["matchScore", "confidence", "reasoning", "matchFactors"];
  const extraKeys = Object.keys(obj).filter(key => !allowedKeys.includes(key));
  if (extraKeys.length > 0) {
    errors.push(`Unexpected properties: ${extraKeys.join(", ")}`);
  }
  
  return errors;
}

/**
 * Production-ready validator with retry capability
 * Tries lenient validation first, falls back to error logging
 */
export function validateGPT5OutputProduction(
  output: string,
  context: string = "unknown"
): MatchResult | null {
  try {
    // First try lenient validation
    return validateGPT5OutputLenient(output);
  } catch (error) {
    console.error(`🚨 GPT-5 validation failed in ${context}:`, {
      error: error.message,
      rawOutput: output.substring(0, 200) + (output.length > 200 ? "..." : ""),
      timestamp: new Date().toISOString()
    });
    
    // Try to extract partial data for fallback
    try {
      const parsed = JSON.parse(output.trim());
      if (parsed.matchScore !== undefined && parsed.confidence !== undefined) {
        console.warn(`⚠️ Using partial GPT-5 data in ${context} despite validation errors`);
        return {
          matchScore: Math.max(0, Math.min(1, Number(parsed.matchScore) || 0)),
          confidence: ["high", "medium", "low"].includes(parsed.confidence) ? parsed.confidence : "low",
          reasoning: String(parsed.reasoning || "Validation failed"),
          matchFactors: Array.isArray(parsed.matchFactors) ? parsed.matchFactors.slice(0, 10) : []
        };
      }
    } catch (fallbackError) {
      console.error(`💥 Complete GPT-5 parsing failure in ${context}`);
    }
    
    return null;
  }
}

/**
 * Development helper: Test validation with sample outputs
 */
export function testGPT5Validation() {
  const validSample = `{
    "matchScore": 0.85,
    "confidence": "high",
    "reasoning": "Excellent match for luxury commercial work",
    "matchFactors": ["experience", "style", "location"]
  }`;
  
  const invalidSample = `{
    "matchScore": 1.5,
    "confidence": "very high",
    "reasoning": "",
    "extraField": "not allowed"
  }`;
  
  console.log("🧪 Testing GPT-5 validation:");
  
  try {
    const result1 = validateGPT5OutputLenient(validSample);
    console.log("✅ Valid sample passed:", result1);
  } catch (error) {
    console.log("❌ Valid sample failed:", error.message);
  }
  
  try {
    const result2 = validateGPT5OutputLenient(invalidSample);
    console.log("❌ Invalid sample should have failed but passed:", result2);
  } catch (error) {
    console.log("✅ Invalid sample correctly failed:", error.message);
  }
}