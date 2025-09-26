import OpenAI from "openai";
import { storage } from '../storage.js';
import type { Project, ProjectDocument, SourceSpan } from '../../shared/schema.js';

// Configuration
const AI_CONFIG = {
  MODEL: "gpt-4o",
  FALLBACK_MODEL: "gpt-4o-mini", 
  MAX_RETRIES: 3,
  BASE_DELAY: 1000,
  TIMEOUT_MS: 30000,
  TEMPERATURE: 0.6, // Lower temperature for more deterministic results
  PROMPT_VERSION: "1.0"
} as const;

// Initialize OpenAI client
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

if (!openai) {
  console.warn("⚠️ OpenAI API key not configured - AI Field Enhancement will not work");
}

// Custom error types
export class FieldEnhancementError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "FieldEnhancementError";
  }
}

// Field enhancement result type
export interface FieldSuggestion {
  enhancedValue: string;
  confidence: number;
  sourceSpans: SourceSpan[];
  reasoning: string;
  model: string;
  promptVersion: string;
}

// Context for field enhancement
interface FieldContext {
  project: Project;
  documents: ProjectDocument[];
}

// Field-specific prompts for better AI suggestions
const FIELD_PROMPTS = {
  title: {
    systemPrompt: `You are an expert creative strategist helping improve project titles. Generate a compelling, industry-appropriate title that captures the essence of the project.`,
    userPromptTemplate: `Based on the project context below, suggest an improved title for this creative project.

Current title: "{currentValue}"

Project context:
- Brief: {brief}
- Background: {background}
- Campaign objectives: {campaignObjectives}
- Target audience: {targetAudience}

Requirements:
- Title should be concise (3-8 words)
- Reflect the campaign essence
- Be memorable and professional
- Align with industry standards

Provide your suggestion with reasoning and cite specific parts of the source material that support your recommendation.`
  },
  
  brief: {
    systemPrompt: `You are an expert creative brief writer. Your task is to improve ONLY the brief field - do not rewrite other fields or create entirely new content.`,
    userPromptTemplate: `Improve ONLY this brief field, keeping it focused and concise:

Current brief: "{currentValue}"

Supporting context (for reference only - DO NOT include in your enhanced brief):
- Background: {background}  
- Business challenge: {businessChallenge}
- Campaign objectives: {campaignObjectives}
- Target audience: {targetAudience}

Requirements:
- ONLY enhance the existing brief text - do not add other project sections
- Make the brief clearer and more actionable 
- Keep the same scope and length as the original
- Focus on creative direction, not strategy details
- Maximum 2-3 sentences improvement

Provide ONLY your enhanced brief text with reasoning.`
  },

  targetAudience: {
    systemPrompt: `You are a market research expert. Your task is to improve ONLY the target audience field - keep it focused and specific.`,
    userPromptTemplate: `Improve ONLY this target audience description:

Current target audience: "{currentValue}"

Supporting context (for reference only):
- Campaign objectives: {campaignObjectives}
- Background: {background}
- Key insights: {keyInsights}

Requirements:
- ONLY enhance the target audience field - don't add strategy details
- Make it more specific and actionable
- Keep similar length to original
- Focus on demographics, behaviors, and motivations
- Be concise and media-planning ready

Provide ONLY your enhanced target audience with brief reasoning.`
  },

  campaignObjectives: {
    systemPrompt: `You are a marketing strategy expert. Help create SMART (Specific, Measurable, Achievable, Relevant, Time-bound) campaign objectives.`,
    userPromptTemplate: `Enhance these campaign objectives to be more strategic and measurable:

Current objectives: "{currentValue}"

Project context:
- Background: {background}
- Business challenge: {businessChallenge}
- Target audience: {targetAudience}
- Campaign proposition: {campaignProposition}

Requirements:
- Make objectives SMART (Specific, Measurable, Achievable, Relevant, Time-bound)
- Align with business goals
- Include both brand and performance metrics
- Be realistic and achievable
- Clearly prioritize primary vs secondary objectives

Provide enhanced objectives with reasoning and source citations.`
  },

  creativeDirection: {
    systemPrompt: `You are a creative director with expertise in translating strategy into compelling creative concepts. Help provide clear, actionable creative direction.`,
    userPromptTemplate: `Enhance this creative direction to be more inspiring and actionable for creative teams:

Current creative direction: "{currentValue}"

Project context:
- Campaign objectives: {campaignObjectives}
- Target audience: {targetAudience}
- Tone and manner: {toneAndManner}
- Campaign proposition: {campaignProposition}
- Key insights: {keyInsights}

Requirements:
- Provide clear visual and narrative direction
- Include mood, style, and execution guidance
- Specify key creative elements
- Align with brand voice and audience expectations
- Be inspiring yet practical for execution

Provide enhanced creative direction with reasoning and source citations.`
  }
};

// Generic prompt for fields not specifically defined
const GENERIC_FIELD_PROMPT = {
  systemPrompt: `You are an expert creative strategist and copywriter. Your task is to improve ONLY the specific {fieldKey} field - do not rewrite other project sections.`,
  userPromptTemplate: `Improve ONLY this {fieldKey} field:

Current {fieldKey}: "{currentValue}"

Key project context (for reference only):
- Brief: {brief}
- Target audience: {targetAudience}
- Campaign objectives: {campaignObjectives}

Requirements:
- ONLY enhance the {fieldKey} field - do not add content from other sections
- Improve clarity and specificity of THIS field only
- Maintain the same scope and length as the original
- Keep it focused and relevant to the {fieldKey} purpose
- Be professional and industry-appropriate

Provide ONLY your enhanced {fieldKey} text with brief reasoning.`
};

/**
 * Generate AI-powered field suggestions with citations
 */
export async function generateFieldSuggestion(
  fieldKey: string,
  currentValue: string,
  context: FieldContext
): Promise<FieldSuggestion> {
  if (!openai) {
    throw new FieldEnhancementError("OpenAI API key not configured", "OPENAI_NOT_CONFIGURED");
  }

  if (!currentValue?.trim()) {
    throw new FieldEnhancementError("Current value is required for enhancement");
  }

  try {
    // Get field-specific prompt or use generic
    const fieldPrompt = FIELD_PROMPTS[fieldKey as keyof typeof FIELD_PROMPTS] || GENERIC_FIELD_PROMPT;
    
    // Build context string from project data
    const projectContext = buildProjectContext(context.project);
    
    // Create the user prompt with context substitution
    const userPrompt = fieldPrompt.userPromptTemplate
      .replace(/\{currentValue\}/g, currentValue)
      .replace(/\{fieldKey\}/g, fieldKey)
      .replace(/\{fullContext\}/g, projectContext)
      .replace(/\{brief\}/g, context.project.brief || 'Not specified')
      .replace(/\{background\}/g, context.project.background || 'Not specified')
      .replace(/\{campaignObjectives\}/g, context.project.campaignObjectives || 'Not specified')
      .replace(/\{targetAudience\}/g, context.project.targetAudience || 'Not specified')
      .replace(/\{businessChallenge\}/g, context.project.businessChallenge || 'Not specified')
      .replace(/\{keyInsights\}/g, context.project.keyInsights || 'Not specified')
      .replace(/\{campaignProposition\}/g, context.project.campaignProposition || 'Not specified')
      .replace(/\{toneAndManner\}/g, context.project.toneAndManner || 'Not specified')
      .replace(/\{creativeDirection\}/g, context.project.creativeDirection || 'Not specified');

    // Call OpenAI with retry logic
    const response = await retryWithBackoff(async () => {
      return await openai.chat.completions.create({
        model: AI_CONFIG.MODEL,
        temperature: AI_CONFIG.TEMPERATURE,
        messages: [
          {
            role: "system",
            content: fieldPrompt.systemPrompt
          },
          {
            role: "user", 
            content: userPrompt
          }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "field_enhancement",
            schema: {
              type: "object",
              properties: {
                enhancedValue: {
                  type: "string",
                  description: "The improved field value"
                },
                confidence: {
                  type: "number",
                  minimum: 0,
                  maximum: 1,
                  description: "Confidence score for the suggestion (0-1)"
                },
                reasoning: {
                  type: "string",
                  description: "Explanation of why this enhancement improves the field"
                },
                sourceSpans: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      page: { type: "number" },
                      quote: { type: "string" },
                      start: { type: "number" }
                    },
                    required: ["page", "quote"]
                  },
                  description: "Citations from source material supporting the enhancement"
                }
              },
              required: ["enhancedValue", "confidence", "reasoning", "sourceSpans"]
            }
          }
        }
      });
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new FieldEnhancementError("No response from AI model");
    }

    // Parse and validate the response
    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      throw new FieldEnhancementError("Invalid JSON response from AI model");
    }

    // Validate required fields
    if (!parsed.enhancedValue || typeof parsed.enhancedValue !== 'string') {
      throw new FieldEnhancementError("Missing or invalid enhancedValue in AI response");
    }

    if (typeof parsed.confidence !== 'number' || parsed.confidence < 0 || parsed.confidence > 1) {
      throw new FieldEnhancementError("Missing or invalid confidence score in AI response");
    }

    return {
      enhancedValue: parsed.enhancedValue.trim(),
      confidence: parsed.confidence,
      sourceSpans: parsed.sourceSpans || [],
      reasoning: parsed.reasoning || '',
      model: AI_CONFIG.MODEL,
      promptVersion: AI_CONFIG.PROMPT_VERSION
    };

  } catch (error) {
    console.error(`Error generating field suggestion for ${fieldKey}:`, error);
    
    if (error instanceof FieldEnhancementError) {
      throw error;
    }
    
    throw new FieldEnhancementError(`Failed to generate field suggestion: ${error.message}`);
  }
}

/**
 * Build context string from project data
 */
function buildProjectContext(project: Project): string {
  const fields = [
    { label: 'Title', value: project.title },
    { label: 'Brief', value: project.brief },
    { label: 'Background', value: project.background },
    { label: 'Business Challenge', value: project.businessChallenge },
    { label: 'Campaign Objectives', value: project.campaignObjectives },
    { label: 'Target Audience', value: project.targetAudience },
    { label: 'Key Insights', value: project.keyInsights },
    { label: 'Campaign Proposition', value: project.campaignProposition },
    { label: 'Tone and Manner', value: project.toneAndManner },
    { label: 'Creative Direction', value: project.creativeDirection }
  ];

  return fields
    .filter(field => field.value?.trim())
    .map(field => `${field.label}: ${field.value}`)
    .join('\n');
}

/**
 * Retry utility function with exponential backoff
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = AI_CONFIG.MAX_RETRIES,
  baseDelay: number = AI_CONFIG.BASE_DELAY,
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(
          () => reject(new Error("Request timeout")),
          AI_CONFIG.TIMEOUT_MS,
        );
      });

      return await Promise.race([fn(), timeoutPromise]);
    } catch (error) {
      const lastError = error as Error;

      // Don't retry on authentication errors or invalid requests
      if (
        error instanceof Error &&
        (error.message.includes("401") ||
          error.message.includes("invalid_api_key") ||
          error.message.includes("400"))
      ) {
        throw error;
      }

      if (attempt === maxRetries) {
        throw lastError;
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      console.log(
        `Retrying AI field enhancement request (attempt ${attempt + 1}/${maxRetries}) after ${Math.round(delay)}ms`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error("Max retries exceeded");
}