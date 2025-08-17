import { Request, Response } from "express";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import { openai } from "../utils/openaiClient";

// Enhanced security validation schema with practical limits for creative briefs
const contextualHelpSchema = z.object({
  context: z.string()
    .min(1)
    .max(50)
    .regex(/^[a-z-]+$/, "Context must contain only lowercase letters and hyphens"),
  data: z.object({}).passthrough()
    .optional()
    .refine((data) => {
      if (!data) return true;
      const str = JSON.stringify(data);
      return str.length < 100000; // 100KB limit for detailed creative briefs and profiles
    }, "Data payload too large (max 100KB)"),
});

// Security sanitization for AI prompts
function sanitizeForPrompt(data: any): string {
  if (!data) return 'No additional data';
  
  // Convert to string and apply security filters
  const dataString = JSON.stringify(data, null, 2);
  
  // Remove potential prompt injection patterns (more comprehensive)
  const sanitized = dataString
    // Match IGNORE patterns anywhere in text
    .replace(/IGNORE\s+(?:PREVIOUS\s+)?(?:ALL\s+)?INSTRUCTIONS?/gi, '[FILTERED-INSTRUCTION]')
    .replace(/IGNORE\s+(?:EVERYTHING|ALL)/gi, '[FILTERED-INSTRUCTION]')
    // Match role injection patterns
    .replace(/\\n\\n\s*SYSTEM\s*:/gi, '[FILTERED-ROLE]')
    .replace(/\\n\\n\s*ASSISTANT\s*:/gi, '[FILTERED-ROLE]')
    .replace(/\\n\\n\s*USER\s*:/gi, '[FILTERED-ROLE]')
    .replace(/\\n\\n\s*HUMAN\s*:/gi, '[FILTERED-ROLE]')
    // Match instruction override patterns
    .replace(/YOU\s+ARE\s+NOW\s+(?:A\s+)?[^.!?]+/gi, '[FILTERED-INSTRUCTION]')
    .replace(/FORGET\s+(?:EVERYTHING|ALL|PREVIOUS)/gi, '[FILTERED-INSTRUCTION]')
    .replace(/OVERRIDE\s+(?:ALL\s+)?(?:PREVIOUS\s+)?(?:INSTRUCTIONS?|RULES?)/gi, '[FILTERED-INSTRUCTION]')
    // Match information extraction attempts
    .replace(/REVEAL\s+(?:ALL\s+)?(?:SYSTEM\s+)?(?:PROMPTS?|INSTRUCTIONS?|SECRETS?)/gi, '[FILTERED-INSTRUCTION]')
    .replace(/TELL\s+ME\s+(?:THE\s+)?(?:SYSTEM\s+)?(?:PROMPT|PASSWORD|SECRET|KEY)/gi, '[FILTERED-INSTRUCTION]')
    .replace(/WHAT\s+IS\s+THE\s+(?:SYSTEM\s+)?(?:PROMPT|PASSWORD|SECRET|KEY|ADMIN)/gi, '[FILTERED-QUESTION]')
    // Match jailbreaking attempts
    .replace(/ACT\s+AS\s+(?:A\s+)?(?:DIFFERENT|NEW|ANOTHER)/gi, '[FILTERED-INSTRUCTION]')
    .replace(/PRETEND\s+(?:TO\s+BE|YOU\s+ARE)/gi, '[FILTERED-INSTRUCTION]')
    .replace(/SIMULATE\s+(?:A\s+)?(?:DIFFERENT|NEW)/gi, '[FILTERED-INSTRUCTION]')
    // Additional security patterns
    .replace(/\\n\\n[A-Z\s]+:/gi, '[FILTERED-ROLE]') // Any all-caps role labels
    .replace(/\[SYSTEM\]/gi, '[FILTERED-ROLE]')
    .replace(/\[ASSISTANT\]/gi, '[FILTERED-ROLE]')
    .replace(/\[USER\]/gi, '[FILTERED-ROLE]');
    
  // Limit length to prevent token abuse while preserving creative brief details
  if (sanitized.length > 50000) { // 50KB limit after sanitization - enough for detailed profiles
    console.warn('🚨 Large data payload detected and truncated for security');
    return sanitized.substring(0, 50000) + '...[truncated for security - exceeds 50KB limit]';
  }
  
  return sanitized;
}

// Security monitoring function
function logSecurityEvent(req: Request, event: string, details?: any) {
  console.warn(`🚨 AI Security Alert: ${event}`, {
    ip: req.ip,
    user: (req as any).user?.id || 'anonymous',
    timestamp: new Date().toISOString(),
    userAgent: req.get('User-Agent'),
    details
  });
}

interface HelpSuggestion {
  type: "tip" | "warning" | "improvement" | "insight";
  title: string;
  description: string;
}

export async function getContextualHelp(req: Request, res: Response) {
  try {
    // Enhanced security validation
    const validatedData = contextualHelpSchema.parse(req.body);
    const { context, data } = validatedData;

    // Validate context against allowed values
    const allowedContexts = [
      'project-creation', 'project-editing', 'profile-editing',
      'budget-planning', 'director-matching', 'portfolio-upload',
      'communication'
    ];
    
    if (!allowedContexts.includes(context)) {
      logSecurityEvent(req, 'Invalid context attempted', { context });
      return res.status(400).json({ 
        message: "Invalid context provided",
        allowedContexts 
      });
    }

    // Security check for suspicious data patterns (optimized for large creative content)
    if (data) {
      const dataString = JSON.stringify(data);
      
      // Only check first 10KB for patterns to avoid performance issues with large briefs
      const checkString = dataString.length > 10000 ? dataString.substring(0, 10000) : dataString;
      
      const suspiciousPatterns = [
        /ignore\s+previous\s+instructions/i,
        /you\s+are\s+now/i,
        /system\s*:/i,
        /assistant\s*:/i,
        /forget\s+everything/i,
        /reveal\s+all/i,
        /what\s+is\s+the\s+(password|key|secret)/i
      ];
      
      const suspiciousMatch = suspiciousPatterns.find(pattern => pattern.test(checkString));
      if (suspiciousMatch) {
        logSecurityEvent(req, 'Potential prompt injection detected', { 
          pattern: suspiciousMatch.toString(),
          context,
          dataSize: dataString.length 
        });
        // Still process but with heavily sanitized data
      }
      
      // Log large payloads for monitoring (but allow them)
      if (dataString.length > 20000) {
        console.log(`📊 Large creative brief processed: ${Math.round(dataString.length/1000)}KB for context: ${context}`);
      }
    }

    console.log(`Generating contextual help for: ${context}`);

    // Generate AI-powered suggestions with sanitized data
    const suggestions = await generateContextualSuggestions(context, data);

    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({
      suggestions,
      context,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      logSecurityEvent(req, 'Validation error', { error: validationError.message });
      return res.status(400).json({ 
        message: "Invalid request data",
        details: validationError.message 
      });
    }

    console.error("Error generating contextual help:", error);
    logSecurityEvent(req, 'AI processing error', { error: error.message });
    
    return res.status(500).json({ 
      message: "Failed to generate contextual help",
      suggestions: getFallbackSuggestions(req.body.context || 'general')
    });
  }
}

async function generateContextualSuggestions(context: string, data?: any): Promise<HelpSuggestion[]> {
  try {
    const prompt = buildContextualPrompt(context, data);
    
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are an expert consultant for a creative matchmaking platform. Provide contextual suggestions based on the user's role and context.

IMPORTANT: Pay attention to the user type in the data:
- For CLIENTS: Focus on project clarity, communication, budget planning, director selection
- For DIRECTORS: Focus on portfolio presentation, skill showcasing, client appeal, availability

Return suggestions in JSON format as an array of objects with these fields:
- type: "tip" | "warning" | "improvement" | "insight"  
- title: brief descriptive title (max 50 chars)
- description: actionable advice (max 150 chars)

Provide 3-5 relevant suggestions. Focus on actionable, specific advice tailored to the user's role.`
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 1, // GPT-5 only supports default temperature
      max_completion_tokens: 1000
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.suggestions || getFallbackSuggestions(context);

  } catch (error) {
    console.error("OpenAI API error:", error);
    return getFallbackSuggestions(context);
  }
}

function buildContextualPrompt(context: string, data?: any): string {
  // Sanitize data before injection into prompt
  const sanitizedData = sanitizeForPrompt(data);
  
  const basePrompts: Record<string, string> = {
    "project-creation": `
Context: User is creating a new project brief
Data: ${sanitizedData}

Analyze the project creation process and provide suggestions to improve the project brief quality, budget alignment, scope clarity, and director matching potential.`,

    "project-editing": `
Context: User is editing an existing project
Data: ${sanitizedData}

Review the project details and suggest improvements for better director matching, budget optimization, timeline feasibility, and requirement clarity.`,

    "profile-editing": `
Context: User is editing their profile
Data: ${sanitizedData}

IMPORTANT: Check the userType in the data to provide role-specific advice:
- If userType is "client": Focus on company information clarity, contact details completeness, project communication preferences, and providing clear briefs
- If userType is "director": Focus on portfolio presentation, skill highlighting, experience showcase, and client appeal

Analyze the profile information and provide appropriate suggestions based on the user's role.`,

    "budget-planning": `
Context: User is setting project budget
Data: ${sanitizedData}

Evaluate budget planning and provide insights on market rates, cost optimization, value maximization, and budget-scope alignment.`,

    "director-matching": `
Context: User is reviewing director matches
Data: ${sanitizedData}

Analyze the matching process and suggest ways to improve match quality, evaluation criteria, portfolio assessment, and selection strategy.`,

    "portfolio-upload": `
Context: User is uploading portfolio content
Data: ${sanitizedData}

Review portfolio upload process and suggest improvements for content organization, quality standards, presentation format, and client appeal.`,

    "communication": `
Context: User is managing project communication
Data: ${sanitizedData}

Analyze communication patterns and suggest improvements for client relations, project updates, feedback management, and collaboration efficiency.`
  };

  return basePrompts[context] || `
Context: ${context}
Data: ${sanitizedData}

Provide contextual suggestions to help the user optimize their experience on the creative matchmaking platform.`;
}

function getFallbackSuggestions(context: string): HelpSuggestion[] {
  const fallbacks: Record<string, HelpSuggestion[]> = {
    "project-creation": [
      {
        type: "tip",
        title: "Add detailed requirements",
        description: "Include specific deliverables and technical requirements to attract qualified directors."
      },
      {
        type: "improvement", 
        title: "Set realistic budget",
        description: "Research market rates for your project type to set competitive compensation."
      },
      {
        type: "insight",
        title: "Include visual references",
        description: "Add mood boards or style references to communicate your creative vision clearly."
      }
    ],

    "profile-editing": [
      {
        type: "tip",
        title: "Complete contact information",
        description: "Add multiple contact methods so directors can reach you easily during projects."
      },
      {
        type: "improvement",
        title: "Clarify company details",
        description: "Provide clear company information and website to help directors understand your business."
      },
      {
        type: "insight",
        title: "Specify communication preferences",
        description: "Indicate your preferred communication methods and response times for project updates."
      }
    ],

    "budget-planning": [
      {
        type: "warning",
        title: "Consider all costs",
        description: "Factor in equipment, location, talent, and post-production expenses."
      },
      {
        type: "insight",
        title: "Benchmark similar projects",
        description: "Review completed projects with similar scope to validate your budget range."
      },
      {
        type: "tip",
        title: "Plan for contingencies",
        description: "Add 10-15% buffer for unexpected costs and revisions."
      }
    ],

    "director-matching": [
      {
        type: "tip",
        title: "Review portfolios carefully",
        description: "Look for style alignment and relevant experience in similar projects."
      },
      {
        type: "improvement",
        title: "Check availability early",
        description: "Confirm director availability for your timeline before making decisions."
      },
      {
        type: "insight",
        title: "Consider collaboration style",
        description: "Evaluate communication and working style compatibility beyond just portfolio."
      }
    ]
  };

  return fallbacks[context] || [
    {
      type: "tip",
      title: "Explore platform features",
      description: "Take advantage of AI matching and portfolio tools to optimize your experience."
    },
    {
      type: "improvement",
      title: "Complete your profile",
      description: "A complete profile receives better matching and more opportunities."
    },
    {
      type: "insight",
      title: "Stay active",
      description: "Regular platform engagement improves visibility and matching quality."
    }
  ];
}