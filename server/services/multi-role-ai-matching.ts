import OpenAI from "openai";

// Retry utility function with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const lastError = error as Error;
      
      // Don't retry on authentication errors or invalid requests
      if (error instanceof Error && (
        error.message.includes('401') || 
        error.message.includes('invalid_api_key') ||
        error.message.includes('400')
      )) {
        throw error;
      }
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw new Error("Max retries exceeded");
}

// Initialize OpenAI client with proper fallback
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const DEFAULT_MODEL = "gpt-4.1-nano";

// Define role-specific data structures
export interface DirectorProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  creativeStyle?: {
    visualStyles: string[];
    influencingDirectors: string[];
    influenceAspects: string[];
    storytellingApproach: string;
    visualInfluences: string;
  };
  projectPreferences?: {
    projectTypeRankings: Record<string, number>;
    projectTypesAvoid: string[];
    budgetRangeMin: number;
    budgetRangeMax: number;
    preferredIndustries: string[];
    internationalPreference: string;
  };
  workingStyle?: {
    directingStyle: string;
    talentApproach: string;
    clientCollaboration: string;
  };
  careerFocus?: {
    developmentAreas: string[];
    projectScalePreference: string;
    careerGoals: string;
  };
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    availableRegions: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    travelDayRateMultiplier: number;
    passports: string[];
    workRestrictions: string;
  };
  portfolioProjects?: {
    title: string;
    description: string;
    url: string;
    tags: string[];
  }[];
}

export interface PhotographerProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  specialty?: string;
  shootingStyle?: string;
  equipmentList?: string;
  studioAccess?: boolean;
  studioLocation?: string;
  publicationCredits?: string;
  postProductionCapable?: boolean;
  territories?: string[];
  dayRate?: number;
  passports?: string[];
  workRestrictions?: string;
  portfolioUrls?: string[];
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
}

export interface EditorProfileMatchingData {
  id: number;
  name: string;
  bio?: string;
  location?: string;
  experienceLevel?: string;
  softwareProficiency?: string;
  editingStyle?: string;
  specialties?: string[];
  colorGradingCapable?: boolean;
  motionGraphicsCapable?: boolean;
  soundDesignCapable?: boolean;
  hardwareSetup?: string;
  remoteCapable?: boolean;
  territories?: string[];
  dayRate?: number;
  passports?: string[];
  workRestrictions?: string;
  portfolioUrls?: string[];
  geographicProfile?: {
    baseLocation: string;
    territories: string[];
    travelWillingness: string;
    remoteCapable: boolean;
    passports: string[];
    workRestrictions: string;
  };
}

export interface ProjectBriefMatchingData {
  id: number;
  title: string;
  description: string;
  budget: {
    min: number;
    max: number;
  };
  timeline: {
    start: string;
    end: string;
  };
  location: string;
  industry: string;
  requiredExperience: string;
  visualStyle: string[];
  requiredSkills: string[];
  preferredApproach: string;
  clientPreferences: string;
  additionalDetails: string;
  roleRequirements?: {
    directors?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
    photographers?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
    editors?: {
      count: number;
      priority: 'primary' | 'secondary';
      specificRequirements?: string;
    };
  };
}

export interface CreativeMatchResult {
  creativeId: number;
  role: 'director' | 'photographer' | 'editor';
  matchScore: number; // 0-100
  matchReasons: string[];
  matchAreas: {
    creative: number; // 0-100
    technical: number; // 0-100
    practical: number; // 0-100
    personal: number; // 0-100
  };
  matchStrengths: string[];
  matchWeaknesses: string[];
  recommendationNotes?: string;
  creativeProfile?: {
    identity: string;
    creativeStyle: string;
    workingApproach: string;
    psychologicalTraits: string;
    marketPositioning: string;
    projectFitSpecifics: string;
    potentialChallenges: string;
  };
}

/**
 * Generate match scores for directors based on a project brief
 */
export async function generateDirectorMatches(
  projectBrief: ProjectBriefMatchingData,
  directorProfiles: DirectorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  const startTime = Date.now();
  
  try {
    if (!openai) {
      console.error("AI Matching Error: OpenAI API key not configured");
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting director AI matching for project "${projectBrief.title}" with ${directorProfiles.length} directors (requesting top ${topN})`);

    const systemPrompt = createDirectorMatchingPrompt(topN);
    const briefDescription = createProjectBriefDescription(projectBrief);
    
    // Dynamic director limiting based on topN or estimated token usage
    const maxDirectors = Math.max(topN, Math.min(directorProfiles.length, 15));
    const limitedDirectors = directorProfiles.slice(0, maxDirectors);
    
    const userMessage = `
      ${briefDescription}
      
      DIRECTOR PROFILES:
      ${JSON.stringify(limitedDirectors, null, 2)}
      
      Please analyze each director and return a JSON array of the top ${topN} matches with their match scores and details.
    `;

    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
      })
    );

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      const result = JSON.parse(content);
      
      // Handle different response formats from OpenAI
      const matches = result.matches || result;
      if (!Array.isArray(matches)) {
        console.log("No valid matches found in AI response");
        return [];
      }
      
      // Add role information to matches
      const directorMatches = matches.slice(0, topN).map(match => ({
        ...match,
        creativeId: match.directorId,
        role: 'director' as const
      }));
      
      console.log(`Found ${directorMatches.length} director matches`);
      return directorMatches;
      
    } catch (parseError) {
      console.error("Error parsing OpenAI response:", parseError);
      throw new Error("Failed to parse director matching results");
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Director AI Matching failed after ${duration}ms for project "${projectBrief.title}":`, error);
    
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('invalid_api_key')) {
        throw new Error("OpenAI API authentication failed. Please check your API key configuration.");
      } else if (error.message.includes('429')) {
        throw new Error("OpenAI API rate limit exceeded. Please try again in a few moments.");
      } else if (error.message.includes('timeout')) {
        throw new Error("AI matching request timed out. The system is experiencing high load.");
      }
    }
    
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`Director AI matching completed in ${duration}ms`);
  }
}

/**
 * Generate match scores for photographers based on a project brief
 */
export async function generatePhotographerMatches(
  projectBrief: ProjectBriefMatchingData,
  photographerProfiles: PhotographerProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  const startTime = Date.now();
  
  try {
    if (!openai) {
      console.error("AI Matching Error: OpenAI API key not configured");
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting photographer AI matching for project "${projectBrief.title}" with ${photographerProfiles.length} photographers (requesting top ${topN})`);

    const systemPrompt = createPhotographerMatchingPrompt(topN);
    const briefDescription = createProjectBriefDescription(projectBrief);
    
    const maxPhotographers = Math.max(topN, Math.min(photographerProfiles.length, 15));
    const limitedPhotographers = photographerProfiles.slice(0, maxPhotographers);
    
    const userMessage = `
      ${briefDescription}
      
      PHOTOGRAPHER PROFILES:
      ${JSON.stringify(limitedPhotographers, null, 2)}
      
      Please analyze each photographer and return a JSON array of the top ${topN} matches with their match scores and details.
    `;

    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
      })
    );

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      const result = JSON.parse(content);
      const matches = result.matches || result;
      
      if (!Array.isArray(matches)) {
        console.log("No valid photographer matches found in AI response");
        return [];
      }
      
      const photographerMatches = matches.slice(0, topN).map(match => ({
        ...match,
        creativeId: match.photographerId || match.directorId, // Handle varying response formats
        role: 'photographer' as const
      }));
      
      console.log(`Found ${photographerMatches.length} photographer matches`);
      return photographerMatches;
      
    } catch (parseError) {
      console.error("Error parsing photographer OpenAI response:", parseError);
      throw new Error("Failed to parse photographer matching results");
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Photographer AI Matching failed after ${duration}ms:`, error);
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`Photographer AI matching completed in ${duration}ms`);
  }
}

/**
 * Generate match scores for editors based on a project brief
 */
export async function generateEditorMatches(
  projectBrief: ProjectBriefMatchingData,
  editorProfiles: EditorProfileMatchingData[],
  topN: number = 5
): Promise<CreativeMatchResult[]> {
  const startTime = Date.now();
  
  try {
    if (!openai) {
      console.error("AI Matching Error: OpenAI API key not configured");
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }

    console.log(`Starting editor AI matching for project "${projectBrief.title}" with ${editorProfiles.length} editors (requesting top ${topN})`);

    const systemPrompt = createEditorMatchingPrompt(topN);
    const briefDescription = createProjectBriefDescription(projectBrief);
    
    const maxEditors = Math.max(topN, Math.min(editorProfiles.length, 15));
    const limitedEditors = editorProfiles.slice(0, maxEditors);
    
    const userMessage = `
      ${briefDescription}
      
      EDITOR PROFILES:
      ${JSON.stringify(limitedEditors, null, 2)}
      
      Please analyze each editor and return a JSON array of the top ${topN} matches with their match scores and details.
    `;

    const response = await retryWithBackoff(() => 
      openai!.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
      })
    );

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content returned from OpenAI");
    }

    try {
      const result = JSON.parse(content);
      const matches = result.matches || result;
      
      if (!Array.isArray(matches)) {
        console.log("No valid editor matches found in AI response");
        return [];
      }
      
      const editorMatches = matches.slice(0, topN).map(match => ({
        ...match,
        creativeId: match.editorId || match.directorId, // Handle varying response formats
        role: 'editor' as const
      }));
      
      console.log(`Found ${editorMatches.length} editor matches`);
      return editorMatches;
      
    } catch (parseError) {
      console.error("Error parsing editor OpenAI response:", parseError);
      throw new Error("Failed to parse editor matching results");
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Editor AI Matching failed after ${duration}ms:`, error);
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    console.log(`Editor AI matching completed in ${duration}ms`);
  }
}

// Helper functions for creating prompts
function createDirectorMatchingPrompt(topN: number): string {
  return `
You are an AI matching assistant for the commercial director platform Distinkt.co.

Your task is to evaluate a project brief and a list of director profiles, and return the top-matching directors based on alignment across creative, technical, practical, and personal dimensions.

---

**Instructions:**

For each director, return the following structured data:

1. **matchScore**: A number from 0–100 indicating overall alignment with the project.
2. **matchReasons**: A list of specific reasons this director is a good fit.
3. **matchAreas**: A breakdown of alignment across:
   - creative: visual style, storytelling approach
   - technical: skill level, experience, required capabilities
   - practical: location, availability, budget compatibility
   - personal: working style compatibility with client preferences
4. **matchStrengths**: Key strengths of this director for this specific project.
5. **matchWeaknesses**: Potential shortcomings or less ideal areas.
6. **creativeProfile**: A short narrative profile containing:
   - identity: their unique background or point of view
   - creativeStyle: tone, style, storytelling preferences
   - workingApproach: how they direct and collaborate
   - psychologicalTraits: personality traits relevant to creative work
   - marketPositioning: what makes them stand out in the industry
   - projectFitSpecifics: why this director is a strong fit for this particular job
   - potentialChallenges: any realistic concerns or limitations

---

**Consider the following factors in your analysis:**

- Visual style compatibility with the project brief
- Budget fit and expected production scale
- Experience level and relevant portfolio examples
- Travel willingness, location, regions served, and passport/visa considerations
- Remote work capability (pre/post)
- Personality fit and collaboration style
- Industry knowledge or cultural perspective alignment
- Past project themes or creative tendencies

---

**Handling Missing Data:**

If a director profile lacks information, treat it as neutral—not negative.

---

**Return Format (JSON array of up to ${topN} results):**
[
  {
    "directorId": 123,
    "matchScore": 92,
    "matchReasons": ["Strong alignment with visual style", "Extensive automotive experience"],
    "matchAreas": {
      "creative": 95,
      "technical": 90,
      "practical": 85,
      "personal": 88
    },
    "matchStrengths": ["Experienced in fast-paced productions", "Strong visual aesthetic"],
    "matchWeaknesses": ["Limited experience with overseas clients"],
    "creativeProfile": {
      "identity": "...",
      "creativeStyle": "...",
      "workingApproach": "...",
      "psychologicalTraits": "...",
      "marketPositioning": "...",
      "projectFitSpecifics": "...",
      "potentialChallenges": "..."
    }
  }
]
  `;
}

function createPhotographerMatchingPrompt(topN: number): string {
  return `
You are an AI matching assistant for the commercial photography platform Distinkt.co.

Your task is to evaluate a project brief and a list of photographer profiles, and return the top-matching photographers based on alignment across creative, technical, practical, and personal dimensions.

---

**Instructions:**

For each photographer, return the following structured data:

1. **matchScore**: A number from 0–100 indicating overall alignment with the project.
2. **matchReasons**: A list of specific reasons this photographer is a good fit.
3. **matchAreas**: A breakdown of alignment across:
   - creative: visual style, aesthetic approach, artistic vision
   - technical: equipment, shooting capabilities, post-production skills
   - practical: location, availability, budget compatibility, studio access
   - personal: working style compatibility with client preferences
4. **matchStrengths**: Key strengths of this photographer for this specific project.
5. **matchWeaknesses**: Potential shortcomings or less ideal areas.
6. **creativeProfile**: A short narrative profile containing:
   - identity: their unique background or photographic point of view
   - creativeStyle: shooting style, aesthetic preferences, artistic approach
   - workingApproach: how they work with clients and collaborate
   - psychologicalTraits: personality traits relevant to commercial photography
   - marketPositioning: what makes them stand out in the photography market
   - projectFitSpecifics: why this photographer is a strong fit for this particular shoot
   - potentialChallenges: any realistic concerns or limitations

---

**Consider the following factors in your analysis:**

- Shooting style compatibility with the project brief
- Equipment and technical capabilities (studio, lighting, cameras)
- Budget fit and expected production scale
- Experience level and relevant portfolio work
- Location and travel considerations
- Studio access and facility requirements
- Post-production capabilities
- Industry specialization and client experience
- Publication credits and commercial experience

---

**Handling Missing Data:**

If a photographer profile lacks information, treat it as neutral—not negative.

---

**Return Format (JSON array of up to ${topN} results):**
[
  {
    "photographerId": 123,
    "matchScore": 92,
    "matchReasons": ["Strong commercial aesthetic", "Excellent automotive portfolio"],
    "matchAreas": {
      "creative": 95,
      "technical": 90,
      "practical": 85,
      "personal": 88
    },
    "matchStrengths": ["Professional studio setup", "Expert in product photography"],
    "matchWeaknesses": ["Limited lifestyle shooting experience"],
    "creativeProfile": {
      "identity": "...",
      "creativeStyle": "...",
      "workingApproach": "...",
      "psychologicalTraits": "...",
      "marketPositioning": "...",
      "projectFitSpecifics": "...",
      "potentialChallenges": "..."
    }
  }
]
  `;
}

function createEditorMatchingPrompt(topN: number): string {
  return `
You are an AI matching assistant for the commercial editing platform Distinkt.co.

Your task is to evaluate a project brief and a list of editor profiles, and return the top-matching editors based on alignment across creative, technical, practical, and personal dimensions.

---

**Instructions:**

For each editor, return the following structured data:

1. **matchScore**: A number from 0–100 indicating overall alignment with the project.
2. **matchReasons**: A list of specific reasons this editor is a good fit.
3. **matchAreas**: A breakdown of alignment across:
   - creative: editing style, storytelling approach, aesthetic sensibility
   - technical: software proficiency, hardware setup, specialized skills
   - practical: remote capability, availability, budget compatibility, turnaround time
   - personal: working style compatibility with client preferences and deadlines
4. **matchStrengths**: Key strengths of this editor for this specific project.
5. **matchWeaknesses**: Potential shortcomings or less ideal areas.
6. **creativeProfile**: A short narrative profile containing:
   - identity: their unique background or editorial point of view
   - creativeStyle: editing style, pacing preferences, visual approach
   - workingApproach: how they work with clients and handle feedback
   - psychologicalTraits: personality traits relevant to editing work
   - marketPositioning: what makes them stand out in the editing market
   - projectFitSpecifics: why this editor is a strong fit for this particular project
   - potentialChallenges: any realistic concerns or limitations

---

**Consider the following factors in your analysis:**

- Editing style compatibility with project requirements
- Software proficiency and technical capabilities
- Specialized skills (color grading, motion graphics, sound design)
- Remote work capability and collaboration tools
- Hardware setup and processing power
- Experience with similar project types and industries
- Turnaround time and deadline management
- Communication style and client collaboration approach
- Portfolio quality and relevant work samples

---

**Handling Missing Data:**

If an editor profile lacks information, treat it as neutral—not negative.

---

**Return Format (JSON array of up to ${topN} results):**
[
  {
    "editorId": 123,
    "matchScore": 92,
    "matchReasons": ["Excellent commercial editing portfolio", "Strong color grading skills"],
    "matchAreas": {
      "creative": 95,
      "technical": 90,
      "practical": 85,
      "personal": 88
    },
    "matchStrengths": ["Fast turnaround", "Expert in automotive commercials"],
    "matchWeaknesses": ["Limited motion graphics experience"],
    "creativeProfile": {
      "identity": "...",
      "creativeStyle": "...",
      "workingApproach": "...",
      "psychologicalTraits": "...",
      "marketPositioning": "...",
      "projectFitSpecifics": "...",
      "potentialChallenges": "..."
    }
  }
]
  `;
}

function createProjectBriefDescription(projectBrief: ProjectBriefMatchingData): string {
  return `
    PROJECT BRIEF:
    Title: ${projectBrief.title}
    Description: ${projectBrief.description}
    Budget: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(projectBrief.budget.min)}-${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(projectBrief.budget.max)}
    Timeline: ${new Date(projectBrief.timeline.start).toLocaleDateString()} to ${new Date(projectBrief.timeline.end).toLocaleDateString()}
    Location: ${projectBrief.location}
    Industry: ${projectBrief.industry}
    Required Experience: ${projectBrief.requiredExperience}
    Visual Style: ${projectBrief.visualStyle.join(", ")}
    Required Skills: ${projectBrief.requiredSkills.join(", ")}
    Preferred Approach: ${projectBrief.preferredApproach}
    Client Preferences: ${projectBrief.clientPreferences}
    Additional Details: ${projectBrief.additionalDetails}
  `;
}

/**
 * Generate comprehensive multi-role matches for a project
 */
export async function generateMultiRoleMatches(
  projectBrief: ProjectBriefMatchingData,
  creativePools: {
    directors?: DirectorProfileMatchingData[];
    photographers?: PhotographerProfileMatchingData[];
    editors?: EditorProfileMatchingData[];
  },
  roleRequirements: {
    directors?: number;
    photographers?: number;
    editors?: number;
  } = { directors: 3, photographers: 3, editors: 3 }
): Promise<{
  directors: CreativeMatchResult[];
  photographers: CreativeMatchResult[];
  editors: CreativeMatchResult[];
}> {
  const results = {
    directors: [] as CreativeMatchResult[],
    photographers: [] as CreativeMatchResult[],
    editors: [] as CreativeMatchResult[]
  };

  try {
    // Run all matching operations in parallel for efficiency
    const matchingPromises = [];

    if (creativePools.directors && roleRequirements.directors) {
      matchingPromises.push(
        generateDirectorMatches(projectBrief, creativePools.directors, roleRequirements.directors)
          .then(matches => ({ role: 'directors', matches }))
      );
    }

    if (creativePools.photographers && roleRequirements.photographers) {
      matchingPromises.push(
        generatePhotographerMatches(projectBrief, creativePools.photographers, roleRequirements.photographers)
          .then(matches => ({ role: 'photographers', matches }))
      );
    }

    if (creativePools.editors && roleRequirements.editors) {
      matchingPromises.push(
        generateEditorMatches(projectBrief, creativePools.editors, roleRequirements.editors)
          .then(matches => ({ role: 'editors', matches }))
      );
    }

    const matchingResults = await Promise.allSettled(matchingPromises);

    // Process results and handle any failures gracefully
    matchingResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const { role, matches } = result.value;
        results[role as keyof typeof results] = matches;
      } else {
        console.error(`Multi-role matching failed for role ${index}:`, result.reason);
      }
    });

    console.log(`Multi-role matching complete: ${results.directors.length} directors, ${results.photographers.length} photographers, ${results.editors.length} editors`);

    return results;

  } catch (error) {
    console.error("Multi-role matching failed:", error);
    throw error;
  }
}