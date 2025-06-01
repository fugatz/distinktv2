import { Request, Response } from "express";
import OpenAI from "openai";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Request schema for contextual help
const contextualHelpSchema = z.object({
  context: z.string().min(1),
  data: z.any().optional(),
});

interface HelpSuggestion {
  type: "tip" | "warning" | "improvement" | "insight";
  title: string;
  description: string;
}

export async function getContextualHelp(req: Request, res: Response) {
  try {
    const validatedData = contextualHelpSchema.parse(req.body);
    const { context, data } = validatedData;

    console.log(`Generating contextual help for: ${context}`);

    // Generate AI-powered suggestions based on context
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
      return res.status(400).json({ 
        message: "Invalid request data",
        details: validationError.message 
      });
    }

    console.error("Error generating contextual help:", error);
    return res.status(500).json({ 
      message: "Failed to generate contextual help",
      suggestions: getFallbackSuggestions(req.body.context)
    });
  }
}

async function generateContextualSuggestions(context: string, data?: any): Promise<HelpSuggestion[]> {
  try {
    const prompt = buildContextualPrompt(context, data);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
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
      temperature: 0.7,
      max_tokens: 1000
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.suggestions || getFallbackSuggestions(context);

  } catch (error) {
    console.error("OpenAI API error:", error);
    return getFallbackSuggestions(context);
  }
}

function buildContextualPrompt(context: string, data?: any): string {
  const basePrompts: Record<string, string> = {
    "project-creation": `
Context: User is creating a new project brief
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Analyze the project creation process and provide suggestions to improve the project brief quality, budget alignment, scope clarity, and director matching potential.`,

    "project-editing": `
Context: User is editing an existing project
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Review the project details and suggest improvements for better director matching, budget optimization, timeline feasibility, and requirement clarity.`,

    "profile-editing": `
Context: User is editing their profile
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

IMPORTANT: Check the userType in the data to provide role-specific advice:
- If userType is "client": Focus on company information clarity, contact details completeness, project communication preferences, and providing clear briefs
- If userType is "director": Focus on portfolio presentation, skill highlighting, experience showcase, and client appeal

Analyze the profile information and provide appropriate suggestions based on the user's role.`,

    "budget-planning": `
Context: User is setting project budget
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Evaluate budget planning and provide insights on market rates, cost optimization, value maximization, and budget-scope alignment.`,

    "director-matching": `
Context: User is reviewing director matches
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Analyze the matching process and suggest ways to improve match quality, evaluation criteria, portfolio assessment, and selection strategy.`,

    "portfolio-upload": `
Context: User is uploading portfolio content
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Review portfolio upload process and suggest improvements for content organization, quality standards, presentation format, and client appeal.`,

    "communication": `
Context: User is managing project communication
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

Analyze communication patterns and suggest improvements for client relations, project updates, feedback management, and collaboration efficiency.`
  };

  return basePrompts[context] || `
Context: ${context}
Data: ${data ? JSON.stringify(data, null, 2) : 'No additional data'}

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