/**
 * Sample Director Import Script
 * 
 * This script inserts the 10 sample directors with complete profiles and questionnaire data.
 * Run with: npx tsx scripts/import-sample-directors.ts
 */

import { db } from '../server/db';
import bcrypt from 'bcrypt';
import { 
  users, 
  directorProfiles, 
  directorCreativeStyles,
  directorProjectPreferences,
  directorWorkingStyles,
  directorCareerFocus,
  directorOpenEndedResponses,
  directorQuestionnaires,
  directorTags,
  tags
} from '../shared/schema';
import { eq } from 'drizzle-orm';

// Password hashing
async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

// Find a tag by name, or create it if it doesn't exist
async function findOrCreateTag(name: string, category: string, type = 'self'): Promise<number> {
  // Normalize the name (trim whitespace)
  const normalizedName = name.trim();
  
  // Check if tag exists
  const existingTags = await db.select().from(tags).where(eq(tags.name, normalizedName));
  
  if (existingTags.length > 0) {
    return existingTags[0].id;
  }
  
  // Create new tag
  const [newTag] = await db.insert(tags)
    .values({
      name: normalizedName,
      category,
      type
    })
    .returning();
  
  return newTag.id;
}

// Associate tags with a director
async function addTagsToDirector(directorId: number, tagNames: {name: string, category: string}[]): Promise<void> {
  for (const {name, category} of tagNames) {
    try {
      const tagId = await findOrCreateTag(name, category);
      
      // Check if this director already has this tag
      const existingTags = await db
        .select()
        .from(directorTags)
        .where(eq(directorTags.directorId, directorId))
        .where(eq(directorTags.tagId, tagId));
      
      if (existingTags.length === 0) {
        await db.insert(directorTags)
          .values({
            directorId,
            tagId
          });
        console.log(`Added tag ${name} to director ID ${directorId}`);
      }
    } catch (error) {
      console.error(`Error adding tag ${name} to director ID ${directorId}:`, error);
    }
  }
}

// The sample directors data
const sampleDirectors = [
  // 1. Malik Reynolds - Boston Music Video Director
  {
    user: {
      name: "Malik Reynolds",
      email: "malik.reynolds@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "High school dropout from Boston who built a career shooting gritty, low-budget music videos for up-and-coming local rappers. Now expanding into small brand commercial work while maintaining my underground aesthetic.",
      location: "Boston, Massachusetts",
      experienceLevel: "4 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example1",
      gender: "Male",
      nationality: "American",
      territories: "North America",
      passports: ["USA"]
    },
    tags: [
      { name: "Experimental", category: "Style" },
      { name: "Documentary", category: "Style" },
      { name: "Music Video", category: "Style" },
      { name: "Music", category: "Industry" },
      { name: "Streetwear", category: "Industry" },
      { name: "Urban Culture", category: "Industry" },
      { name: "1-3 Years", category: "Experience" },
      { name: "Boston", category: "Location" },
      { name: "Handheld", category: "Technical" },
      { name: "Natural Light", category: "Technical" },
      { name: "Lo-Fi", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Naturalistic/authentic", "Documentary/observational", "Experimental/avant-garde"],
      influencingDirectors: ["Hype Williams", "Spike Jonze", "The Daniels"],
      influenceAspects: ["Visual composition", "Editing style", "Use of music/sound"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 3,
        "Visually striking/design-focused": 7,
        "Documentary/interview-based": 8,
        "Comedy/humorous": 5,
        "Product demonstration": 2,
        "Celebrity/talent-focused": 4
      },
      projectTypesAvoid: [
        "Those with unrealistic timelines",
        "Those requiring capabilities outside my expertise",
        "Those for brands/products I don't support"
      ],
      productionScenarios: [
        "Small, nimble team setups",
        "Location shooting with natural elements",
        "Working with non-actors/real people",
        "Spontaneous/reactive shooting situations"
      ]
    },
    workingStyle: {
      directingStyle: "Improvisational - minimal pre-planning, discover on set",
      talentApproach: "I thrive capturing authentic moments with real people",
      clientCollaboration: "I educate clients and manage expectations actively"
    },
    careerFocus: {
      developmentAreas: [
        "Expanding into new commercial genres",
        "Improving storytelling capabilities",
        "Building relationships with higher-tier agencies/brands"
      ],
      projectScalePreference: "Social media/digital content (smaller budgets, faster turnaround)"
    },
    openEndedResponses: {
      directorMotivation: "I create to show the beauty in the grit of everyday life. Coming up without formal education taught me to improvise and find character in places others overlook. Every project is a chance to give voice to stories and people that usually don't get the spotlight.",
      commercialSuccessDefinition: "Success is when the final piece feels authentic to both the subject and my vision. Did we capture something real? Will people feel something? Did we elevate the artist or brand while keeping it true? If yes, we succeeded.",
      reelSelectionCriteria: "My reel showcases raw energy and genuine moments. I specifically choose pieces where the emotion feels real and the visuals have a distinctive edge that separates them from overly polished corporate work.",
      problemSolvingExample: "On a zero-budget music video, our location fell through an hour before shoot. Instead of canceling, I scouted a local abandoned factory, talked our way in with the security guard, and shot there with natural light. Those constraints created our most distinctive video that got the artist signed.",
      preferredBriefType: "Give me the emotion you want to evoke and trust me with how to get there. Too many specifics kills the spontaneity that makes my work special.",
      visualStorytellingApproach: "I approach visual storytelling through contrast and unexpected juxtapositions. Placing beauty against grit, silence against noise, stillness against movement. These tensions create memorable moments that stick with viewers.",
      uniqueDirectorialQuality: "My work has an unfiltered authenticity because I come from the culture I'm often documenting. I don't need to research how to make something feel real - I live in these spaces and bring that lived experience to every project."
    }
  },
  
  // 2. Kristof Zielinski - Maltese Vape Ad Specialist
  {
    user: {
      name: "Kristof Zielinski",
      email: "kristof.zielinski@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Mid-40s specialist in high-end vape and e-cigarette commercials across Eastern European and Russian markets. Known for creating sleek, futuristic commercial aesthetics with dramatic lighting and cinematic product shots.",
      location: "Valletta, Malta",
      experienceLevel: "15+ years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example2",
      gender: "Male",
      nationality: "Maltese",
      territories: "Europe, Russia",
      passports: ["Malta", "EU"]
    },
    tags: [
      { name: "Commercial", category: "Style" },
      { name: "Cinematic", category: "Style" },
      { name: "VFX/Animation", category: "Style" },
      { name: "Tech", category: "Industry" },
      { name: "Luxury", category: "Industry" },
      { name: "Retail", category: "Industry" },
      { name: "12+ Years", category: "Experience" },
      { name: "Malta", category: "Location" },
      { name: "Studio Lighting", category: "Technical" },
      { name: "Slow Motion", category: "Technical" },
      { name: "CGI Integration", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Highly stylized/design-focused", "Cinematic/filmic", "VFX/technically innovative"],
      influencingDirectors: ["Nicolas Winding Refn", "David Fincher", "Ridley Scott"],
      influenceAspects: ["Visual composition", "Technical innovation", "Production design"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 5,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 2,
        "Comedy/humorous": 3,
        "Product demonstration": 9,
        "Celebrity/talent-focused": 6
      },
      projectTypesAvoid: [
        "Those with insufficient budget for the concept",
        "Those requiring capabilities outside my expertise",
        "Those that feel too similar to work I've already done"
      ],
      productionScenarios: [
        "Studio-controlled environments",
        "Technical/VFX-heavy productions",
        "Working with professional actors",
        "Large crew productions"
      ]
    },
    workingStyle: {
      directingStyle: "Visionary - strong predetermined vision I execute precisely",
      talentApproach: "I prefer avoiding non-professionals when possible",
      clientCollaboration: "I prefer clear boundaries - they define goals, I execute creative"
    },
    careerFocus: {
      developmentAreas: [
        "Incorporating new technology/techniques",
        "Refining my unique visual style",
        "Building relationships with higher-tier agencies/brands"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "I am driven by the pursuit of visual perfection. I find beauty in the mathematical precision of light, composition, and motion. Each frame is a canvas for creating something meticulously crafted, turning products into objects of desire through visual storytelling.",
      commercialSuccessDefinition: "Success is delivering a commercial that improves sales while advancing the visual language of advertising. I measure this through client ROI data, industry award recognition, and being rehired by the same clients for larger campaigns.",
      reelSelectionCriteria: "My reel demonstrates technical mastery and visual innovation. I select work that showcases precision lighting, flawless camera movement, and seamless VFX integration. Every piece must represent the premium quality clients expect.",
      problemSolvingExample: "During a shoot in Moscow, our specialized robotic camera arm malfunctioned in -20°C weather. Rather than compromise, I redesigned the sequence overnight to use multiple locked-off cameras with movement added in post, achieving the same visual effect through different technical means.",
      preferredBriefType: "I prefer detailed briefs with clear objectives, target audiences, and brand guidelines. This allows me to focus my creativity on execution rather than strategy. The more specific the requirements, the more precisely I can deliver.",
      visualStorytellingApproach: "My approach is architectural - building visual journeys through careful staging, lighting, and camera placement. I create depth through layers of visual information, guiding the viewer's eye exactly where I want it to travel.",
      uniqueDirectorialQuality: "I bring engineering-level precision to creative execution. My background in technical photography allows me to achieve effects in-camera that others would rely on post-production to create, resulting in a tangible authenticity even in highly stylized work."
    }
  },
  
  // 3. Amara Okafor - London Art House Director
  {
    user: {
      name: "Amara Okafor",
      email: "amara.okafor@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Black lesbian filmmaker who gained recognition for groundbreaking video installations in London's art scene. Fluent in French and English, bridging fine art sensibilities with commercial projects for luxury and fashion brands.",
      location: "London, UK",
      experienceLevel: "8 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example3",
      gender: "Female",
      nationality: "British",
      territories: "Europe, Africa",
      passports: ["UK"]
    },
    tags: [
      { name: "Experimental", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Art House", category: "Style" },
      { name: "Fashion", category: "Industry" },
      { name: "Luxury", category: "Industry" },
      { name: "Art", category: "Industry" },
      { name: "8-12 Years", category: "Experience" },
      { name: "London", category: "Location" },
      { name: "BAFTA", category: "Award" },
      { name: "D&AD", category: "Award" },
      { name: "Conceptual", category: "Technical" },
      { name: "Mixed Media", category: "Technical" },
      { name: "Installation", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Experimental/avant-garde", "Highly stylized/design-focused", "Emotionally driven"],
      influencingDirectors: ["Kahlil Joseph", "Alma Har'el", "Steve McQueen"],
      influenceAspects: ["Visual composition", "Conceptual thinking", "Production design"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 8,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 7,
        "Comedy/humorous": 3,
        "Product demonstration": 3,
        "Celebrity/talent-focused": 5
      },
      projectTypesAvoid: [
        "Those with creative direction I disagree with",
        "Those for brands/products I don't support",
        "Those that feel too similar to work I've already done"
      ],
      productionScenarios: [
        "Location shooting with natural elements",
        "Studio-controlled environments",
        "Working with non-actors/real people",
        "Small, nimble team setups"
      ]
    },
    workingStyle: {
      directingStyle: "Collaborative - heavily involve crew and talent in creative decisions",
      talentApproach: "I create controlled environments for authentic moments",
      clientCollaboration: "I present options and guide them to the best solution"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Expanding into longer-form content",
        "Building relationships with higher-tier agencies/brands"
      ],
      projectScalePreference: "Mid-range commercials (moderate budgets, standard production)"
    },
    openEndedResponses: {
      directorMotivation: "My work explores the intersection of identity, memory, and sensory experience. As a Black queer woman, I've always existed between worlds, and this liminal perspective has become my creative strength. I create to amplify underrepresented perspectives and challenge visual conventions.",
      commercialSuccessDefinition: "Success happens when art and commerce genuinely enhance each other. When a campaign not only sells product but advances cultural conversations and visual language. My best commercial work feels like art that happens to serve brand objectives.",
      reelSelectionCriteria: "I curate my reel to demonstrate range within a distinctive visual approach. Each piece must contribute something unique - whether an innovative technique, emotional depth, or cultural relevance. I specifically include work that elevated brands by taking creative risks.",
      problemSolvingExample: "For a luxury fashion campaign, our concept required filming in Paris during an unexpected transit strike. Rather than abandon the concept, I restructured the narrative around the city's emptiness, incorporating the strike's political energy into the visual storytelling. The client loved how we transformed the obstacle into a strength.",
      preferredBriefType: "The best briefs articulate the desired emotional impact and brand values, then give me space to develop the creative approach. When clients identify problems rather than prescribing solutions, we create much more innovative work.",
      visualStorytellingApproach: "I approach storytelling through sensory immersion and emotional honesty. My background in installation art taught me to consider the entire viewer experience - not just what they see, but how the visuals make them feel. I layer imagery, sound, and rhythm to create embodied experiences.",
      uniqueDirectorialQuality: "I bring multicultural fluency to my work. My personal experience navigating different worlds allows me to authentically represent diverse perspectives and find creative connections between seemingly disparate visual languages and cultural references."
    }
  },
  
  // 4. James "Jimmy" Cortez - LA TV Director
  {
    user: {
      name: "James Cortez",
      email: "james.cortez@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Former TV actor turned director with over 100 hours of network TV episodes and 50+ national commercials. Known for technical precision, ability to work with celebrities, and delivering on-schedule and on-budget.",
      location: "Los Angeles, California",
      experienceLevel: "20+ years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example4",
      gender: "Male",
      nationality: "American",
      territories: "North America, Global",
      passports: ["USA"]
    },
    tags: [
      { name: "Narrative", category: "Style" },
      { name: "Commercial", category: "Style" },
      { name: "Comedy", category: "Style" },
      { name: "Entertainment", category: "Industry" },
      { name: "Food & Beverage", category: "Industry" },
      { name: "Automotive", category: "Industry" },
      { name: "12+ Years", category: "Experience" },
      { name: "Los Angeles", category: "Location" },
      { name: "Emmy Award", category: "Award" },
      { name: "Clio Award", category: "Award" },
      { name: "Multi-Camera", category: "Technical" },
      { name: "Performance-Driven", category: "Technical" },
      { name: "Studio", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Narrative-focused", "Comedy/humorous", "Cinematic/filmic"],
      influencingDirectors: ["Ron Howard", "Shawn Levy", "Adam McKay"],
      influenceAspects: ["Working with actors", "Storytelling approach", "Editing style"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 10,
        "Visually striking/design-focused": 6,
        "Documentary/interview-based": 4,
        "Comedy/humorous": 9,
        "Product demonstration": 5,
        "Celebrity/talent-focused": 8
      },
      projectTypesAvoid: [
        "Those with unrealistic timelines",
        "Those with insufficient budget for the concept",
        "Those requiring capabilities outside my expertise"
      ],
      productionScenarios: [
        "Large crew productions",
        "Studio-controlled environments",
        "Working with professional actors",
        "Technical/VFX-heavy productions"
      ]
    },
    workingStyle: {
      directingStyle: "Highly preparatory - extensive storyboarding and planning",
      talentApproach: "I use careful casting and minimal dialogue",
      clientCollaboration: "I adapt my approach based on the client's experience"
    },
    careerFocus: {
      developmentAreas: [
        "Expanding into longer-form content",
        "Building relationships with higher-tier agencies/brands",
        "Improving storytelling capabilities"
      ],
      projectScalePreference: "Any scale - I adjust my approach to the project needs"
    },
    openEndedResponses: {
      directorMotivation: "I direct because I love crafting moments that connect with audiences. My years as an actor taught me how story works from the inside out. Now I enjoy being the conductor of the entire orchestra - bringing together all the elements of production to create something that entertains and resonates.",
      commercialSuccessDefinition: "A successful commercial achieves three things: it meets the client's marketing objectives, it's memorable enough that people remember the brand, and it comes in on schedule and on budget. My TV background taught me the value of all three.",
      reelSelectionCriteria: "My reel demonstrates versatility, production value, and performance quality. I select pieces that showcase my ability to execute different tones and styles while maintaining consistent technical excellence and authentic performances.",
      problemSolvingExample: "On a national beer commercial, our celebrity talent had a family emergency and could only give us 2 hours instead of the scheduled full day. I immediately restructured the entire shot list, focused on essential coverage, and used body doubles for non-facial shots. We got everything needed, and the client never knew the difference.",
      preferredBriefType: "I value briefs that clearly identify the target audience and desired takeaway, while allowing creative flexibility on execution. The best briefs focus on what the spot needs to achieve rather than prescribing how to achieve it.",
      visualStorytellingApproach: "I build visual stories through character and action. Even in 15-second spots, I focus on creating mini-character arcs that viewers can instantly connect with. Performance always drives my visual choices.",
      uniqueDirectorialQuality: "My experience as an actor gives me exceptional rapport with talent. I speak performers' language and know how to quickly get authentic performances from celebrities and non-actors alike. This saves production time and elevates the work."
    }
  },
  
  // 5. Yuki Tanaka - Tokyo Architect/Director
  {
    user: {
      name: "Yuki Tanaka",
      email: "yuki.tanaka@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Trained architect who transitioned to directing after experimental short films about urban environments went viral. Combines architectural precision with surrealist elements to create distinctive commercials for technology brands.",
      location: "Tokyo, Japan",
      experienceLevel: "6 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example5",
      gender: "Female",
      nationality: "Japanese",
      territories: "Asia, Global",
      passports: ["Japan"]
    },
    tags: [
      { name: "Visual Storytelling", category: "Style" },
      { name: "Abstract", category: "Style" },
      { name: "Cinematic", category: "Style" },
      { name: "Technology", category: "Industry" },
      { name: "Architecture", category: "Industry" },
      { name: "Automotive", category: "Industry" },
      { name: "4-7 Years", category: "Experience" },
      { name: "Tokyo", category: "Location" },
      { name: "Stop Motion", category: "Technical" },
      { name: "Miniatures", category: "Technical" },
      { name: "Practical Effects", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Highly stylized/design-focused", "Minimalist/simple", "VFX/technically innovative"],
      influencingDirectors: ["Michel Gondry", "Wes Anderson", "Wong Kar-wai"],
      influenceAspects: ["Visual composition", "Production design", "Technical innovation"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 7,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 6,
        "Comedy/humorous": 4,
        "Product demonstration": 8,
        "Celebrity/talent-focused": 2
      },
      projectTypesAvoid: [
        "Those with creative direction I disagree with",
        "Those that feel too similar to work I've already done",
        "Those for brands/products I don't support"
      ],
      productionScenarios: [
        "Studio-controlled environments",
        "Small, nimble team setups",
        "Technical/VFX-heavy productions",
        "Location shooting with natural elements"
      ]
    },
    workingStyle: {
      directingStyle: "Visionary - strong predetermined vision I execute precisely",
      talentApproach: "I use careful casting and minimal dialogue",
      clientCollaboration: "I present options and guide them to the best solution"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Incorporating new technology/techniques",
        "Building relationships with higher-tier agencies/brands"
      ],
      projectScalePreference: "Mid-range commercials (moderate budgets, standard production)"
    },
    openEndedResponses: {
      directorMotivation: "I'm fascinated by the relationship between humans, technology, and space. My architectural background taught me to see buildings as narratives - every structure tells a story. In filmmaking, I explore how environmental design shapes human experience, creating worlds that feel both familiar and surreal.",
      commercialSuccessDefinition: "Success means creating work that stands apart visually while clearly communicating the product's purpose and innovation. I aim to make commercials that could be displayed in design museums while driving measurable sales results.",
      reelSelectionCriteria: "My reel demonstrates spatial innovation and technical precision. I select pieces that showcase my distinctive approach to production design, practical effects, and the integration of architectural principles into storytelling. Each piece must have at least one memorable visual solution.",
      problemSolvingExample: "For a smartphone commercial, we needed to showcase the device's water resistance in a visually distinctive way. Rather than standard slow-motion splashes, I designed a miniature cityscape that would gradually flood, with the phone as a skyscraper remaining functional. We built the entire set to precise scale and captured it in one continuous take.",
      preferredBriefType: "I prefer briefs that clearly identify the product's key innovations and desired positioning, while allowing creative freedom on visual approach. Technical specifications and brand guidelines are helpful, but I need space to develop unexpected solutions.",
      visualStorytellingApproach: "I approach storytelling through environmental design and visual metaphor. Instead of relying on dialogue or conventional narrative, I create precisely designed spaces and situations that communicate ideas through form, scale, color, and movement.",
      uniqueDirectorialQuality: "My architectural training brings mathematical precision to visual problem-solving. I can conceptualize complex spatial relationships and translate them into buildable designs that create unique visual moments impossible to achieve through CGI alone."
    }
  },
  
  // 6. Priya Sharma - Mumbai Fashion Director
  {
    user: {
      name: "Priya Sharma",
      email: "priya.sharma@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Former fashion photographer who transitioned to directing after a major Vogue India cover shoot. Now directs high-end fashion films and commercials with her signature vibrant color palette and dynamic camera movements.",
      location: "Mumbai, India",
      experienceLevel: "9 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example6",
      gender: "Female",
      nationality: "Indian",
      territories: "Asia, Middle East, Global",
      passports: ["India", "UK"]
    },
    tags: [
      { name: "Fashion", category: "Style" },
      { name: "Beauty", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Luxury", category: "Industry" },
      { name: "Fashion", category: "Industry" },
      { name: "Beauty", category: "Industry" },
      { name: "8-12 Years", category: "Experience" },
      { name: "Mumbai", category: "Location" },
      { name: "Cannes Lions", category: "Award" },
      { name: "Color Theory", category: "Technical" },
      { name: "180-degree", category: "Technical" },
      { name: "Fashion Photography", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Highly stylized/design-focused", "Emotionally driven", "Cinematic/filmic"],
      influencingDirectors: ["Tarsem Singh", "Wong Kar-wai", "Park Chan-wook"],
      influenceAspects: ["Visual composition", "Use of color", "Production design"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 7,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 3,
        "Comedy/humorous": 2,
        "Product demonstration": 6,
        "Celebrity/talent-focused": 8
      },
      projectTypesAvoid: [
        "Those with insufficient budget for the concept",
        "Those with creative direction I disagree with",
        "Those for brands/products I don't support"
      ],
      productionScenarios: [
        "Location shooting with natural elements",
        "Studio-controlled environments",
        "Working with professional actors",
        "Spontaneous/reactive shooting situations"
      ]
    },
    workingStyle: {
      directingStyle: "Balanced - planned but open to organic discoveries",
      talentApproach: "I create controlled environments for authentic moments",
      clientCollaboration: "I present options and guide them to the best solution"
    },
    careerFocus: {
      developmentAreas: [
        "Expanding into new commercial genres",
        "Refining my unique visual style",
        "Expanding into longer-form content"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "I direct to translate the ephemeral beauty of fashion into motion and narrative. My photography background taught me to capture decisive moments; directing allows me to create and choreograph those moments. Each project is an opportunity to expand the visual language of fashion and beauty beyond static imagery.",
      commercialSuccessDefinition: "Success is when the client's brand story merges seamlessly with my visual approach to create something neither of us could have achieved alone. The best fashion commercials function as both effective branding and standalone artistic statements - that's always my goal.",
      reelSelectionCriteria: "My reel showcases my distinctive use of color, movement, and composition. I select pieces that demonstrate my ability to bring fashion to life in dynamic ways, particularly sequences that transform clothing and beauty into emotional narrative elements rather than just products.",
      problemSolvingExample: "During a major fashion film shoot in Rajasthan, unprecedented rains threatened our desert location. Rather than relocate, I rewrote the concept overnight to incorporate the rain, using reflections in unexpected water pools to create mirroring effects that ended up defining the campaign's visual identity.",
      preferredBriefType: "I prefer briefs that clearly articulate the brand's identity and emotional territory, while giving me freedom to explore visual approaches. The best briefs feel like creative conversations rather than instructions.",
      visualStorytellingApproach: "I approach visual storytelling through choreographed movement - of camera, subjects, fabric, light, and color. My work often uses fashion itself as a storytelling device, finding ways to make clothing express emotion and character.",
      uniqueDirectorialQuality: "I bring a deep understanding of how cultural context shapes visual perception. My Indian heritage combined with my international experience allows me to create work that resonates across cultures while maintaining authentic local touches that give my work specificity and character."
    }
  },
  
  // 7. Klaus Bergmann - Berlin VFX Director
  {
    user: {
      name: "Klaus Bergmann",
      email: "klaus.bergmann@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Former VFX supervisor for major Hollywood studios who left to pursue directorial work combining practical effects with cutting-edge digital techniques. Known for dark, moody automotive and technology commercials with distinctive German precision.",
      location: "Berlin, Germany",
      experienceLevel: "17 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example7",
      gender: "Male",
      nationality: "German",
      territories: "Europe, Global",
      passports: ["Germany", "EU"]
    },
    tags: [
      { name: "VFX/Animation", category: "Style" },
      { name: "Cinematic", category: "Style" },
      { name: "Commercial", category: "Style" },
      { name: "Automotive", category: "Industry" },
      { name: "Technology", category: "Industry" },
      { name: "Entertainment", category: "Industry" },
      { name: "12+ Years", category: "Experience" },
      { name: "Berlin", category: "Location" },
      { name: "VES Award", category: "Award" },
      { name: "CGI Integration", category: "Technical" },
      { name: "Motion Control", category: "Technical" },
      { name: "Compositing", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["VFX/technically innovative", "Cinematic/filmic", "Highly stylized/design-focused"],
      influencingDirectors: ["Christopher Nolan", "Denis Villeneuve", "David Fincher"],
      influenceAspects: ["Technical innovation", "Visual composition", "Use of music/sound"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 6,
        "Visually striking/design-focused": 9,
        "Documentary/interview-based": 2,
        "Comedy/humorous": 3,
        "Product demonstration": 10,
        "Celebrity/talent-focused": 4
      },
      projectTypesAvoid: [
        "Those with insufficient budget for the concept",
        "Those requiring capabilities outside my expertise",
        "Those with unrealistic timelines"
      ],
      productionScenarios: [
        "Technical/VFX-heavy productions",
        "Studio-controlled environments",
        "Large crew productions",
        "Working with professional actors"
      ]
    },
    workingStyle: {
      directingStyle: "Highly preparatory - extensive storyboarding and planning",
      talentApproach: "I use careful casting and minimal dialogue",
      clientCollaboration: "I prefer clear boundaries - they define goals, I execute creative"
    },
    careerFocus: {
      developmentAreas: [
        "Incorporating new technology/techniques",
        "Building relationships with higher-tier agencies/brands",
        "Expanding into new commercial genres"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "I direct to bring impossible visions into reality. My background in VFX taught me that technical limitations are often psychological rather than actual. I'm driven to push visual boundaries while maintaining absolute technical precision - creating worlds and moments that appear completely real despite being physically impossible.",
      commercialSuccessDefinition: "Success means creating visual moments so technically flawless and conceptually striking that viewers pause to wonder how they were achieved. When technology enhances rather than distracts from the story and the brand message becomes part of a memorable visual experience, I've succeeded.",
      reelSelectionCriteria: "My reel demonstrates technical mastery and innovation. I select pieces where technical execution serves a conceptual purpose rather than existing for its own sake. Each piece must showcase a different approach to integrating VFX with live action in ways that feel organic and necessary.",
      problemSolvingExample: "For a luxury car commercial requiring a car to transform while driving, we developed a new camera rig that could maintain perfect registration while tracking at high speeds. This allowed us to shoot minimal plates and reconstruct the entire sequence digitally while maintaining photorealism - something the client thought would require full CGI.",
      preferredBriefType: "I prefer technically specific briefs that clearly outline what needs to be achieved visually, while allowing me to determine how to execute it. Technical constraints actually inspire me more than complete freedom.",
      visualStorytellingApproach: "I build visual stories through precise technical execution that enhances concept rather than distracting from it. My work often uses visual effects as metaphors that communicate product attributes or brand values in ways that words cannot.",
      uniqueDirectorialQuality: "I bring scientific precision to creative execution. My engineering background allows me to communicate effectively with technical teams, translating complex technical requirements into achievable workflows while maintaining the creative vision throughout."
    }
  },
  
  // 8. Sofia Rodriguez - San Juan Mixed Media Director
  {
    user: {
      name: "Sofia Rodriguez",
      email: "sofia.rodriguez@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Puerto Rican director working at the intersection of traditional animation, stop-motion, and digital techniques. Creates distinctive mixed-media campaigns for non-profits and cause-related marketing with a focus on environmental and social justice themes.",
      location: "San Juan, Puerto Rico",
      experienceLevel: "7 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example8",
      gender: "Female",
      nationality: "American",
      territories: "North America, Latin America",
      passports: ["USA"]
    },
    tags: [
      { name: "Animation", category: "Style" },
      { name: "Mixed Media", category: "Style" },
      { name: "Documentary", category: "Style" },
      { name: "Non-profit", category: "Industry" },
      { name: "Education", category: "Industry" },
      { name: "Environmental", category: "Industry" },
      { name: "4-7 Years", category: "Experience" },
      { name: "San Juan", category: "Location" },
      { name: "Stop Motion", category: "Technical" },
      { name: "Hand-drawn Animation", category: "Technical" },
      { name: "Mixed Media", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Experimental/avant-garde", "Documentary/observational", "Emotionally driven"],
      influencingDirectors: ["Hayao Miyazaki", "Michel Gondry", "Agnès Varda"],
      influenceAspects: ["Conceptual thinking", "Visual composition", "Editing style"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 9,
        "Visually striking/design-focused": 8,
        "Documentary/interview-based": 10,
        "Comedy/humorous": 6,
        "Product demonstration": 3,
        "Celebrity/talent-focused": 2
      },
      projectTypesAvoid: [
        "Those for brands/products I don't support",
        "Those with creative direction I disagree with",
        "Those that feel too similar to work I've already done"
      ],
      productionScenarios: [
        "Small, nimble team setups",
        "Location shooting with natural elements",
        "Working with non-actors/real people",
        "Spontaneous/reactive shooting situations"
      ]
    },
    workingStyle: {
      directingStyle: "Balanced - planned but open to organic discoveries",
      talentApproach: "I thrive capturing authentic moments with real people",
      clientCollaboration: "I invite deep collaboration throughout the process"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Expanding into longer-form content",
        "Incorporating new technology/techniques"
      ],
      projectScalePreference: "Social media/digital content (smaller budgets, faster turnaround)"
    },
    openEndedResponses: {
      directorMotivation: "I create to amplify overlooked voices and stories, particularly environmental and indigenous perspectives. Animation and mixed media allow me to blend reality with imagination, creating visual metaphors that communicate complex issues in accessible, emotionally resonant ways that transcend language barriers.",
      commercialSuccessDefinition: "Success means creating work that genuinely advances a cause or changes perspectives while reaching its intended audience. The metrics I value most are actual social impact measurements - changes in behavior, awareness, or support for the organizations I work with.",
      reelSelectionCriteria: "My reel showcases the range of techniques I've mastered while maintaining a consistent commitment to meaningful storytelling. I select pieces that demonstrate how different animation and documentary approaches can be combined to create something more impactful than either alone.",
      problemSolvingExample: "For an ocean conservation piece, we lost our underwater filming equipment to a sudden storm. Instead of postponing, I gathered beach plastic overnight and created an impromptu stop-motion sequence using the actual pollution as our animation medium. This constraint became the most distinctive aspect of the campaign.",
      preferredBriefType: "I prefer briefs that clearly identify the cause or issue to be addressed, provide relevant research and perspectives, and then give me creative freedom to determine the most effective visual approach. The best briefs focus on the change they want to create rather than specific execution ideas.",
      visualStorytellingApproach: "I approach storytelling through emotional authenticity and visual surprise. My work combines documentary reality with animated elements that express emotional and conceptual dimensions that can't be captured directly. This juxtaposition creates moments of revelation and connection.",
      uniqueDirectorialQuality: "I bring cultural authenticity and environmental consciousness to every project. My Puerto Rican heritage and commitment to sustainability inform both what stories I tell and how I tell them - often incorporating local crafts, recycled materials, and indigenous art forms into my mixed-media approach."
    }
  },
  
  // 9. Omar Al-Farsi - Dubai Luxury Director
  {
    user: {
      name: "Omar Al-Farsi",
      email: "omar.alfarsi@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Former professional soccer player who transitioned to directing after producing viral sports content. Now specializes in luxury lifestyle, sports, and automotive commercials with a distinctive Middle Eastern perspective and high-energy visual style.",
      location: "Dubai, UAE",
      experienceLevel: "5 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example9",
      gender: "Male",
      nationality: "Emirati",
      territories: "Middle East, Global",
      passports: ["UAE"]
    },
    tags: [
      { name: "Cinematic", category: "Style" },
      { name: "Sports", category: "Style" },
      { name: "Commercial", category: "Style" },
      { name: "Luxury", category: "Industry" },
      { name: "Sports", category: "Industry" },
      { name: "Automotive", category: "Industry" },
      { name: "4-7 Years", category: "Experience" },
      { name: "Dubai", category: "Location" },
      { name: "Drone", category: "Technical" },
      { name: "Slow Motion", category: "Technical" },
      { name: "Performance Capture", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Cinematic/filmic", "Highly stylized/design-focused", "Emotionally driven"],
      influencingDirectors: ["Michael Bay", "Guy Ritchie", "Francis Lawrence"],
      influenceAspects: ["Visual composition", "Editing style", "Production design"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 7,
        "Visually striking/design-focused": 9,
        "Documentary/interview-based": 6,
        "Comedy/humorous": 3,
        "Product demonstration": 8,
        "Celebrity/talent-focused": 10
      },
      projectTypesAvoid: [
        "Those with unrealistic timelines",
        "Those with insufficient budget for the concept",
        "Those requiring capabilities outside my expertise"
      ],
      productionScenarios: [
        "Location shooting with natural elements",
        "Large crew productions",
        "Technical/VFX-heavy productions",
        "Working with professional actors"
      ]
    },
    workingStyle: {
      directingStyle: "Balanced - planned but open to organic discoveries",
      talentApproach: "I spend extensive time making them comfortable",
      clientCollaboration: "I adapt my approach based on the client's experience"
    },
    careerFocus: {
      developmentAreas: [
        "Building relationships with higher-tier agencies/brands",
        "Incorporating new technology/techniques",
        "Refining my unique visual style"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "My athletic background taught me that physical movement can communicate emotion more powerfully than words. I direct to capture the poetry of motion - whether it's an athlete's performance, a luxury car's handling, or the choreography of lifestyle moments. I create to showcase excellence in motion.",
      commercialSuccessDefinition: "Success means creating aspirational content that genuinely inspires viewers while achieving the client's objectives. I measure this through engagement metrics, client ROI, and whether the work elevates both the featured talent/product and Middle Eastern creative representation globally.",
      reelSelectionCriteria: "My reel demonstrates my ability to capture authentic human movement and emotion alongside technical excellence. I select pieces that showcase my distinctive visual energy and cultural perspective while highlighting different production approaches and environments.",
      problemSolvingExample: "For a luxury car commercial in the desert, a major sandstorm threatened our night shoot with rare supercars. Rather than cancel, I quickly developed a new concept incorporating the storm, using powerful lights to illuminate the sand patterns and creating a supernatural atmosphere that became the campaign's signature look.",
      preferredBriefType: "I prefer briefs that clearly articulate the desired emotional impact and target audience, while providing room for creative interpretation. Technical specifications and logistical constraints are helpful, but I need freedom to develop the visual approach.",
      visualStorytellingApproach: "I build visual stories through rhythm and contrast. My editing background influences my shooting style - I capture sequences knowing exactly how they'll cut together to create dynamic energy and emotional progression.",
      uniqueDirectorialQuality: "I bring authentic representation of modern Middle Eastern luxury and culture to my work. My perspective allows me to showcase the region's beauty and innovation in ways that avoid orientalist clichés while connecting with global luxury audiences."
    }
  },
  
  // 10. Javier Torres - Colombia Doc Director
  {
    user: {
      name: "Javier Torres",
      email: "javier.torres@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Fine art photographer turned director who brings a documentary approach to commercial work, specializing in tourism, lifestyle, and food & beverage categories with a distinct Latin American aesthetic emphasizing color, culture, and authentic human moments.",
      location: "Bogotá, Colombia",
      experienceLevel: "10 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example10",
      gender: "Male",
      nationality: "Colombian",
      territories: "Latin America, Global",
      passports: ["Colombia", "Spain"]
    },
    tags: [
      { name: "Documentary", category: "Style" },
      { name: "Naturalistic", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Travel", category: "Industry" },
      { name: "Food & Beverage", category: "Industry" },
      { name: "Hospitality", category: "Industry" },
      { name: "8-12 Years", category: "Experience" },
      { name: "Bogotá", category: "Location" },
      { name: "Handheld", category: "Technical" },
      { name: "Natural Light", category: "Technical" },
      { name: "Available Light", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Naturalistic/authentic", "Documentary/observational", "Emotionally driven"],
      influencingDirectors: ["Emmanuel Lubezki", "Alfonso Cuarón", "Terrence Malick"],
      influenceAspects: ["Visual composition", "Use of light", "Storytelling approach"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 9,
        "Visually striking/design-focused": 7,
        "Documentary/interview-based": 10,
        "Comedy/humorous": 4,
        "Product demonstration": 6,
        "Celebrity/talent-focused": 3
      },
      projectTypesAvoid: [
        "Those for brands/products I don't support",
        "Those with creative direction I disagree with",
        "Those requiring capabilities outside my expertise"
      ],
      productionScenarios: [
        "Location shooting with natural elements",
        "Small, nimble team setups",
        "Working with non-actors/real people",
        "Spontaneous/reactive shooting situations"
      ]
    },
    workingStyle: {
      directingStyle: "Improvisational - minimal pre-planning, discover on set",
      talentApproach: "I thrive capturing authentic moments with real people",
      clientCollaboration: "I educate clients and manage expectations actively"
    },
    careerFocus: {
      developmentAreas: [
        "Expanding into longer-form content",
        "Building relationships with higher-tier agencies/brands",
        "Expanding into new commercial genres"
      ],
      projectScalePreference: "Mid-range commercials (moderate budgets, standard production)"
    },
    openEndedResponses: {
      directorMotivation: "I create to share the extraordinary beauty in ordinary moments. My fine art photography background taught me to find transcendence in daily life - the perfect light on a weathered face, the grace in a worker's movements, the poetry in everyday rituals. Commercial work is an opportunity to elevate authentic human experiences.",
      commercialSuccessDefinition: "Success means creating work that feels truthful while fulfilling brand objectives. I want viewers to feel something genuine even while being marketed to. The highest compliment is when locals from places I've filmed feel their home was captured honestly.",
      reelSelectionCriteria: "My reel showcases my eye for authentic moments and natural beauty. I select pieces that demonstrate my ability to find emotional truth in commercial contexts, particularly work that captures culture and place with respect and nuance.",
      problemSolvingExample: "For a coffee brand commercial in rural Colombia, unexpected political protests blocked our access to planned locations. Rather than force our way through, I pivoted to making the protests part of our story - documenting how local coffee farmers were adapting during social change, creating a more timely and relevant campaign than originally planned.",
      preferredBriefType: "I prefer briefs that identify the emotional territory and audience connection the brand wants to establish, while giving me freedom to discover authentic ways to achieve it. The best briefs focus on why rather than what.",
      visualStorytellingApproach: "I approach storytelling through found moments and visual poetry. Rather than forcing narratives, I create conditions for authentic moments to emerge naturally, then capture them with an artistic eye that elevates their emotional impact.",
      uniqueDirectorialQuality: "I bring cultural authenticity to global commercial contexts. My deep connection to Latin American cultures allows me to showcase these regions with genuine understanding, avoiding stereotypes while capturing the vibrant reality that makes these places and people unique."
    }
  }
];

// Main function to insert sample directors
async function insertSampleDirectors() {
  console.log("Starting sample director insertion...");
  
  try {
    // Process each director
    for (const directorData of sampleDirectors) {
      console.log(`\nProcessing director: ${directorData.user.name}`);
      
      // Check if user already exists
      const existingUsers = await db.select().from(users).where(eq(users.email, directorData.user.email));
      
      if (existingUsers.length > 0) {
        console.log(`User with email ${directorData.user.email} already exists. Skipping.`);
        continue;
      }
      
      // 1. Create user
      const hashedPassword = await hashPassword(directorData.user.password);
      const [user] = await db.insert(users)
        .values({
          name: directorData.user.name,
          email: directorData.user.email,
          password: hashedPassword,
          role: directorData.user.role
        })
        .returning();
      
      console.log(`Created user with ID: ${user.id}`);
      
      // 2. Create director profile
      const [directorProfile] = await db.insert(directorProfiles)
        .values({
          userId: user.id,
          bio: directorData.profile.bio,
          location: directorData.profile.location,
          experienceLevel: directorData.profile.experienceLevel,
          availableForWork: directorData.profile.availableForWork,
          reelUrl: directorData.profile.reelUrl,
          gender: directorData.profile.gender,
          nationality: directorData.profile.nationality,
          territories: directorData.profile.territories,
          passports: directorData.profile.passports
        })
        .returning();
      
      console.log(`Created director profile with ID: ${directorProfile.id}`);
      
      // 3. Add tags
      await addTagsToDirector(directorProfile.id, directorData.tags);
      
      // 4. Create creative style
      const [creativeStyle] = await db.insert(directorCreativeStyles)
        .values({
          directorId: directorProfile.id,
          visualStyles: directorData.creativeStyle.visualStyles,
          influencingDirectors: directorData.creativeStyle.influencingDirectors,
          influenceAspects: directorData.creativeStyle.influenceAspects
        })
        .returning();
      
      console.log(`Created creative style with ID: ${creativeStyle.id}`);
      
      // 5. Create project preferences
      const [projectPreference] = await db.insert(directorProjectPreferences)
        .values({
          directorId: directorProfile.id,
          projectTypeRankings: directorData.projectPreferences.projectTypeRankings,
          projectTypesAvoid: directorData.projectPreferences.projectTypesAvoid,
          productionScenarios: directorData.projectPreferences.productionScenarios
        })
        .returning();
      
      console.log(`Created project preferences with ID: ${projectPreference.id}`);
      
      // 6. Create working style
      const [workingStyle] = await db.insert(directorWorkingStyles)
        .values({
          directorId: directorProfile.id,
          directingStyle: directorData.workingStyle.directingStyle,
          talentApproach: directorData.workingStyle.talentApproach,
          clientCollaboration: directorData.workingStyle.clientCollaboration
        })
        .returning();
      
      console.log(`Created working style with ID: ${workingStyle.id}`);
      
      // 7. Create career focus
      const [careerFocus] = await db.insert(directorCareerFocus)
        .values({
          directorId: directorProfile.id,
          developmentAreas: directorData.careerFocus.developmentAreas,
          projectScalePreference: directorData.careerFocus.projectScalePreference
        })
        .returning();
      
      console.log(`Created career focus with ID: ${careerFocus.id}`);
      
      // 8. Create open-ended responses
      const [openEndedResponses] = await db.insert(directorOpenEndedResponses)
        .values({
          directorId: directorProfile.id,
          directorMotivation: directorData.openEndedResponses.directorMotivation,
          commercialSuccessDefinition: directorData.openEndedResponses.commercialSuccessDefinition,
          reelSelectionCriteria: directorData.openEndedResponses.reelSelectionCriteria,
          problemSolvingExample: directorData.openEndedResponses.problemSolvingExample,
          preferredBriefType: directorData.openEndedResponses.preferredBriefType,
          visualStorytellingApproach: directorData.openEndedResponses.visualStorytellingApproach,
          uniqueDirectorialQuality: directorData.openEndedResponses.uniqueDirectorialQuality
        })
        .returning();
      
      console.log(`Created open-ended responses with ID: ${openEndedResponses.id}`);
      
      // 9. Create questionnaire record linking everything
      const [questionnaire] = await db.insert(directorQuestionnaires)
        .values({
          directorId: directorProfile.id,
          creativeStyleId: creativeStyle.id,
          projectPreferenceId: projectPreference.id,
          workingStyleId: workingStyle.id,
          careerFocusId: careerFocus.id,
          openEndedResponseId: openEndedResponses.id,
          completedAt: new Date(),
          completionPercentage: 100
        })
        .returning();
      
      console.log(`Created complete questionnaire with ID: ${questionnaire.id}`);
    }
    
    console.log("\nSample director creation completed!");
  } catch (error) {
    console.error("Error inserting sample directors:", error);
  }
}

// Run the insertion
insertSampleDirectors()
  .then(() => {
    console.log("Script completed!");
    process.exit(0);
  })
  .catch(error => {
    console.error("Script failed:", error);
    process.exit(1);
  });