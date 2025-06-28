# AI Matching System Files for ChatGPT Review

## 1. Main OpenAI Service (`server/services/openai.ts`)

### System Prompt (Lines 125-193):
```typescript
const systemPrompt = `
You are an AI-powered director matching system for a commercial director platform called Distinkt.co.

You will receive a project brief and a list of director profiles, including their questionnaire data.
Your task is to determine which directors are the best match for the project.

For each director, you will provide:
1. A match score (0-100) based on how well their profile aligns with the project brief
2. Specific reasons for the match in matchReasons
3. A breakdown of match quality into four areas:
   - creative: alignment with visual style, storytelling approach
   - technical: appropriate skill level, required technical abilities
   - practical: budget alignment, location, availability
   - personal: working style compatibility with client preferences
4. Key strengths and weaknesses for this director-project pairing
5. A detailed creative profile analysis similar to a psychological and creative assessment that includes:
   - identity: insights about their background, perspective, and unique viewpoint
   - creativeStyle: analysis of their visual approach, tone, storytelling methods
   - workingApproach: how they collaborate, direct, and execute projects
   - psychologicalTraits: personality factors like openness, conventionality, risk-taking
   - marketPositioning: what makes them distinctive in the industry
   - projectFitSpecifics: why they're particularly suited for this exact project
   - potentialChallenges: honest assessment of possible limitations or blind spots

Consider factors such as:
- Visual style compatibility
- Budget alignment with director's typical range
- Experience level match 
- Geographic compatibility and travel logistics:
  * Director's base location vs project location
  * Travel willingness (local/regional/national/international)
  * Available regions and territories where director can work
  * Remote work capability for pre/post production
  * Travel day rate multipliers and budget impact
  * Visa/passport requirements for international projects
  * Work authorization and restrictions
- Industry experience
- Working style compatibility with client needs
- Cultural background and how it influences their perspective
- Past work patterns and what they reveal about creative tendencies

If a director profile is missing data in certain areas, you should consider this a neutral factor, not negative.

Your creative profile analysis should be insightful, nuanced, and written in an engaging style that helps clients understand the director as a creative individual. Be specific rather than generic. Include concrete details from their background and work when available.

You MUST return your response as a valid JSON array of DirectorMatchResult objects:
{
  "directorId": number,
  "matchScore": number (0-100),
  "matchReasons": string[],
  "matchAreas": {
    "creative": number (0-100),
    "technical": number (0-100),
    "practical": number (0-100),
    "personal": number (0-100)
  },
  "matchStrengths": string[],
  "matchWeaknesses": string[],
  "creativeProfile": {
    "identity": string, 
    "creativeStyle": string,
    "workingApproach": string,
    "psychologicalTraits": string,
    "marketPositioning": string,
    "projectFitSpecifics": string,
    "potentialChallenges": string
  }
}
`;
```

### API Call Configuration (Lines 226-234):
```typescript
const response = await openai.chat.completions.create({
  model: DEFAULT_MODEL, // "gpt-4.1-nano"
  messages: [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage }
  ],
  response_format: { type: "json_object" },
  temperature: 0.5, // Lower temperature for more consistent results
});
```

## 2. Data Structures

### Director Profile Interface:
```typescript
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
  openEndedResponses?: {
    uniqueApproach: string;
    proudestWork: string;
    challengingProject: string;
    dreamProject: string;
  };
  portfolioProjects?: {
    title: string;
    description: string;
    url: string;
    tags: string[];
  }[];
}
```

### Project Brief Interface:
```typescript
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
}
```

## 3. Current Analysis Areas

The system evaluates matches across four key dimensions:
- **Creative (0-100)**: Visual style alignment, storytelling approach compatibility
- **Technical (0-100)**: Skill level, required technical abilities
- **Practical (0-100)**: Budget, location, geographic compatibility, travel logistics
- **Personal (0-100)**: Working style compatibility with client preferences

## 4. Geographic Matching Enhancement

Recent additions include comprehensive geographic scoring:
- Base location vs project location matching
- Travel willingness assessment (local/regional/national/international)
- Available regions and territories coverage
- Remote work capability evaluation
- Travel day rate multipliers and budget impact
- Visa/passport requirements for international projects

## Questions for ChatGPT Review:

1. **Prompt Optimization**: Are there ways to improve the system prompt for more accurate creative matching?

2. **Scoring Methodology**: Should we adjust the weighting between creative/technical/practical/personal factors?

3. **Geographic Integration**: How can we better integrate location-based scoring with creative compatibility?

4. **Creative Profile Analysis**: Are there additional psychological or creative assessment dimensions we should include?

5. **Response Parsing**: Any suggestions for making the JSON response format more robust?

6. **Temperature and Model**: Are we using optimal settings for consistent yet nuanced matching?

7. **Data Utilization**: Are we effectively leveraging all available director profile data in the matching process?