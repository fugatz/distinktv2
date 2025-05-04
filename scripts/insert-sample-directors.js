/**
 * Sample Director Insertion Script
 * 
 * This script inserts sample directors with complete profiles and questionnaire
 * data for testing the AI matching functionality.
 */

// Use CommonJS requires instead of ES modules
const { db } = require('../server/db');
const bcrypt = require('bcrypt');
const { 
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
} = require('../shared/schema');
const { eq } = require('drizzle-orm');

// Password hashing
async function hashPassword(password) {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

// Find a tag by name, or create it if it doesn't exist
async function findOrCreateTag(name, category, type = 'self') {
  // Normalize the name (trim whitespace, capitalize first letter)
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
async function addTagsToDirector(directorId, tagNames) {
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
  {
    user: {
      name: "Santiago Vargas",
      email: "santiago.vargas@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Self-taught filmmaker who gained international attention documenting Colombia's transformation through short documentaries. Now balances commercial work for tourism and spirits brands with ongoing documentary projects focusing on social change.",
      location: "Medellín, Colombia",
      experienceLevel: "10 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example6",
      gender: "Male",
      nationality: "Colombian",
      territories: "Latin America, Global",
      passports: ["Colombia"]
    },
    tags: [
      { name: "Documentary", category: "Style" },
      { name: "Narrative", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Travel", category: "Industry" },
      { name: "Food & Beverage", category: "Industry" },
      { name: "Sports", category: "Industry" },
      { name: "8-12 Years", category: "Experience" },
      { name: "Colombia", category: "Location" },
      { name: "Sundance", category: "Award" },
      { name: "Drone", category: "Technical" },
      { name: "Handheld", category: "Technical" },
      { name: "Natural Light", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Documentary/observational", "Naturalistic/authentic", "Emotionally driven"],
      influencingDirectors: ["Alfonso Cuarón", "Alejandro González Iñárritu", "Emmanuel Lubezki"],
      influenceAspects: ["Visual composition", "Storytelling approach", "Use of music/sound"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 9,
        "Visually striking/design-focused": 7,
        "Documentary/interview-based": 10,
        "Comedy/humorous": 2,
        "Product demonstration": 5,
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
      directingStyle: "Balanced - planned but open to organic discoveries",
      talentApproach: "I thrive capturing authentic moments with real people",
      clientCollaboration: "I educate clients and manage expectations actively"
    },
    careerFocus: {
      developmentAreas: [
        "Expanding into longer-form content",
        "Building relationships with higher-tier agencies/brands",
        "Improving storytelling capabilities"
      ],
      projectScalePreference: "Mid-range commercials (moderate budgets, standard production)"
    },
    openEndedResponses: {
      directorMotivation: "I create to reveal the extraordinary within the ordinary. Growing up during Colombia's transformation inspired me to document how places and people evolve. I'm drawn to stories of resilience and rebirth, finding beauty in communities rebuilding and reinventing themselves.",
      commercialSuccessDefinition: "Success means creating authentic stories that resonate with viewers while serving the brand's objectives. The best commercial work doesn't feel like advertising - it feels like a meaningful story the brand enabled us to tell.",
      reelSelectionCriteria: "My reel showcases genuine human moments and natural beauty captured with cinematic intention. I select work that demonstrates my ability to find emotional truth in real situations and locations, showing range while maintaining a consistent documentary-influenced approach.",
      problemSolvingExample: "While filming a tourism campaign in a remote coastal village, unexpected flooding made our planned location inaccessible. Rather than relocate, we quickly embedded with local fishermen who were still working despite the conditions. This authentic interaction became the campaign centerpiece, showing travelers the genuine spirit of resilience that makes our country special.",
      preferredBriefType: "I value briefs that clearly identify the core brand values and campaign objectives while allowing flexibility to incorporate authentic discoveries during production. The best partners trust my ability to find compelling moments that can't be scripted.",
      visualStorytellingApproach: "I approach visual storytelling as a dialogue between landscape and character. The environment is always a central character in my work, whether urban or natural. I find visual tension in how people adapt to and transform their surroundings.",
      uniqueDirectorialQuality: "My intimate knowledge of Colombia's complex history and terrain allows me to access locations and stories others can't reach. I bring cultural fluency and established trust with communities that results in unprecedented access and authenticity."
    }
  },
  {
    user: {
      name: "Dakota Wells",
      email: "dakota.wells@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Non-binary former skateboard videographer who transitioned to commercial work for outdoor and lifestyle brands. Brings a distinctive DIY aesthetic and action sports techniques to commercial projects.",
      location: "Portland, Oregon",
      experienceLevel: "3 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example7",
      gender: "Non-binary",
      nationality: "American",
      territories: "North America",
      passports: ["USA"]
    },
    tags: [
      { name: "Documentary", category: "Style" },
      { name: "Experimental", category: "Style" },
      { name: "Music Video", category: "Style" },
      { name: "Sports", category: "Industry" },
      { name: "Lifestyle", category: "Industry" },
      { name: "Streetwear", category: "Industry" },
      { name: "1-3 Years", category: "Experience" },
      { name: "Portland", category: "Location" },
      { name: "Action Camera", category: "Technical" },
      { name: "Handheld", category: "Technical" },
      { name: "Natural Light", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Naturalistic/authentic", "Experimental/avant-garde", "Documentary/observational"],
      influencingDirectors: ["Spike Jonze", "Autumn de Wilde", "Harmony Korine"],
      influenceAspects: ["Visual composition", "Editing style", "Technical innovation"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 6,
        "Visually striking/design-focused": 9,
        "Documentary/interview-based": 8,
        "Comedy/humorous": 5,
        "Product demonstration": 7,
        "Celebrity/talent-focused": 2
      },
      projectTypesAvoid: [
        "Those with creative direction I disagree with",
        "Those for brands/products I don't support",
        "Those with unrealistic timelines"
      ],
      productionScenarios: [
        "Small, nimble team setups",
        "Location shooting with natural elements",
        "Spontaneous/reactive shooting situations",
        "Working with non-actors/real people"
      ]
    },
    workingStyle: {
      directingStyle: "Improvisational - minimal pre-planning, discover on set",
      talentApproach: "I thrive capturing authentic moments with real people",
      clientCollaboration: "I educate clients and manage expectations actively"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Expanding into new commercial genres",
        "Incorporating new technology/techniques"
      ],
      projectScalePreference: "Social media/digital content (smaller budgets, faster turnaround)"
    },
    openEndedResponses: {
      directorMotivation: "I create to capture the raw energy of authentic subcultures and bring that vitality to commercial work. Years of filming in skate parks taught me to anticipate movement, find unexpected angles, and capture fleeting moments of genuine expression. I'm driven to break conventional commercial formats by injecting them with the energy of DIY culture.",
      commercialSuccessDefinition: "Success means making work that resonates with actual communities rather than fake marketing personas. Did we represent the culture authentically? Would the people in that world respect it? Did we push beyond what feels safe and expected? If yes, that's success.",
      reelSelectionCriteria: "My reel showcases inventive camera movement, unexpected editing rhythms, and authentic subcultural moments. I select pieces that demonstrate my unique approach to capturing motion and energy, prioritizing work that feels visceral and immediate.",
      problemSolvingExample: "During a mountain bike shoot, our gimbal system failed on a remote trail. Instead of scrapping the day, I reverted to techniques from my skateboarding days - riding alongside the subject on a longboard with a handheld camera. This approach created a more immersive, authentic feel that the client preferred over our original plan.",
      preferredBriefType: "The ideal brief identifies the audience segment and core message, then gives me freedom to develop an approach that will genuinely resonate with that community. I need partners who trust my understanding of these subcultures and aren't afraid to break conventional advertising formats.",
      visualStorytellingApproach: "I build stories through rhythm and movement, treating editing as a musical rather than literary form. My approach emphasizes kinetic energy, unexpected transitions, and the physical relationship between camera and subject. I often structure pieces around sensory experiences rather than traditional narrative arcs.",
      uniqueDirectorialQuality: "My background outside traditional film gives me access to authentic subcultures and techniques developed in DIY environments. I bring legitimacy to brands entering these spaces, preventing them from making cultural missteps while helping them connect with communities authentically."
    }
  },
  {
    user: {
      name: "Priya Sharma",
      email: "priya.sharma@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Classically trained filmmaker who combines Bollywood production values with contemporary visual storytelling. Known for vibrant color palettes and elaborate production design in campaigns for global fashion and beauty brands.",
      location: "Mumbai, India",
      experienceLevel: "10+ years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example8",
      gender: "Female",
      nationality: "Indian",
      territories: "Asia, Middle East, Global",
      passports: ["India"]
    },
    tags: [
      { name: "Commercial", category: "Style" },
      { name: "Cinematic", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Beauty", category: "Industry" },
      { name: "Fashion", category: "Industry" },
      { name: "Entertainment", category: "Industry" },
      { name: "8-12 Years", category: "Experience" },
      { name: "Mumbai", category: "Location" },
      { name: "Cannes Lion", category: "Award" },
      { name: "One Show", category: "Award" },
      { name: "Studio Lighting", category: "Technical" },
      { name: "Performance-Driven", category: "Technical" },
      { name: "Production Design", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Highly stylized/design-focused", "Cinematic/filmic", "Emotionally driven"],
      influencingDirectors: ["Tarsem Singh", "Mira Nair", "Wong Kar-wai"],
      influenceAspects: ["Visual composition", "Production design", "Use of music/sound"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 9,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 4,
        "Comedy/humorous": 3,
        "Product demonstration": 6,
        "Celebrity/talent-focused": 8
      },
      projectTypesAvoid: [
        "Those with insufficient budget for the concept",
        "Those with unrealistic timelines",
        "Those with creative direction I disagree with"
      ],
      productionScenarios: [
        "Large crew productions",
        "Studio-controlled environments",
        "Working with professional actors",
        "Location shooting with natural elements"
      ]
    },
    workingStyle: {
      directingStyle: "Visionary - strong predetermined vision I execute precisely",
      talentApproach: "I spend extensive time making them comfortable",
      clientCollaboration: "I present options and guide them to the best solution"
    },
    careerFocus: {
      developmentAreas: [
        "Building relationships with higher-tier agencies/brands",
        "Expanding into new commercial genres",
        "Refining my unique visual style"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "I create to transform ordinary products into objects of desire through visual storytelling infused with cultural richness. Growing up between traditional Indian values and Western media influences, I learned to bridge worlds visually. I'm drawn to projects where I can bring this cross-cultural visual language to create work that feels both universal and distinctly authentic.",
      commercialSuccessDefinition: "Success means creating visually stunning work that drives measurable brand results while advancing the visual representation of Indian aesthetics and talent globally. I aim to make commercials that celebrate our cultural richness without falling into stereotypes.",
      reelSelectionCriteria: "My reel showcases rich production design, vibrant color theory, and emotional storytelling. I select pieces that demonstrate my ability to create immersive visual worlds with cultural authenticity and contemporary global appeal. Each piece must have production excellence and emotional resonance.",
      problemSolvingExample: "For a global beauty brand campaign, we faced a logistical nightmare when monsoon rains threatened our elaborate outdoor set. Instead of relocating, I worked with our production designers to incorporate the rain into the concept, creating a magical realism approach where the water became an element of the product's transformation. This solution became a signature visual for the entire global campaign.",
      preferredBriefType: "I prefer briefs that clearly articulate the brand positioning and campaign objectives while allowing creative freedom on execution. I value partners who recognize the importance of cultural authenticity and are open to insights that come from my understanding of both Indian and global visual languages.",
      visualStorytellingApproach: "I approach visual storytelling through creating sensory richness and cultural depth. Drawing from India's traditions of color symbolism, ritual, and celebration, I create visually dense frames where every element contributes to the emotional story. I use movement, color transitions, and symbolic visual elements to create narratives that work across language barriers.",
      uniqueDirectorialQuality: "I bring a genuine fusion of Eastern and Western visual traditions, creating work that feels fresh in both markets. My deep understanding of Indian cultural nuances combined with global production standards allows me to create authentic cross-cultural visual stories that resonate internationally while remaining culturally specific."
    }
  },
  {
    user: {
      name: "Dmitri Volkov",
      email: "dmitri.volkov@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Former fine art photographer who now creates visually distinctive work for avant-garde fashion brands and cultural institutions. Known for moody, atmospheric storytelling and challenging conventional beauty standards.",
      location: "Berlin, Germany",
      experienceLevel: "7 years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example9",
      gender: "Male",
      nationality: "Russian/German",
      territories: "Europe, Russia",
      passports: ["Germany", "Russia"]
    },
    tags: [
      { name: "Art House", category: "Style" },
      { name: "Experimental", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Fashion", category: "Industry" },
      { name: "Art", category: "Industry" },
      { name: "Luxury", category: "Industry" },
      { name: "4-7 Years", category: "Experience" },
      { name: "Berlin", category: "Location" },
      { name: "Conceptual", category: "Technical" },
      { name: "Low Light", category: "Technical" },
      { name: "Art Installation", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Experimental/avant-garde", "Emotionally driven", "Minimalist/simple"],
      influencingDirectors: ["Andrei Tarkovsky", "Jonathan Glazer", "Yorgos Lanthimos"],
      influenceAspects: ["Visual composition", "Conceptual thinking", "Use of music/sound"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 8,
        "Visually striking/design-focused": 10,
        "Documentary/interview-based": 7,
        "Comedy/humorous": 1,
        "Product demonstration": 5,
        "Celebrity/talent-focused": 4
      },
      projectTypesAvoid: [
        "Those with creative direction I disagree with",
        "Those for brands/products I don't support",
        "Those that feel too similar to work I've already done"
      ],
      productionScenarios: [
        "Location shooting with natural elements",
        "Small, nimble team setups",
        "Studio-controlled environments",
        "Working with non-actors/real people"
      ]
    },
    workingStyle: {
      directingStyle: "Visionary - strong predetermined vision I execute precisely",
      talentApproach: "I create controlled environments for authentic moments",
      clientCollaboration: "I prefer clear boundaries - they define goals, I execute creative"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Expanding into longer-form content",
        "Incorporating new technology/techniques"
      ],
      projectScalePreference: "Mid-range commercials (moderate budgets, standard production)"
    },
    openEndedResponses: {
      directorMotivation: "I create to challenge conventional visual language and emotional expectations. Growing up in late-Soviet Russia taught me to look for truth in subtext and implied meaning. I'm drawn to projects that allow me to explore the uncanny - the familiar made strange - and find beauty in unexpected places.",
      commercialSuccessDefinition: "Success means creating work that genuinely disrupts viewers' expectations while serving the brand's objectives. I measure this through audience response, critical recognition, and the willingness of brave brands to continue pushing boundaries with me.",
      reelSelectionCriteria: "My reel demonstrates conceptual depth and visual restraint. I select pieces that showcase my ability to create emotionally complex, visually distinctive worlds that challenge conventional commercial aesthetics. Each piece must create a genuine sense of unease or wonder.",
      problemSolvingExample: "For a fashion film featuring experimental designers, our original concept required specialized lighting that exceeded our budget. Rather than compromise, I redesigned the concept around natural light at specific times of day, creating a constantly shifting lighting scheme that required precise timing but no additional equipment. This approach created a more distinctive visual signature that perfectly matched the designers' ethos.",
      preferredBriefType: "I value briefs that clearly identify the brand's willingness to take creative risks and push boundaries. The best partners understand that distinctive creative vision sometimes requires departing from conventional commercial formats and beauty standards.",
      visualStorytellingApproach: "I approach visual storytelling through psychological tension and visual restraint. Drawing from my fine art background, I create carefully composed frames where the emotional story emerges from what is withheld rather than explicitly shown. Negative space, subtle performance shifts, and tonal control create narratives that work on subconscious levels.",
      uniqueDirectorialQuality: "I bring Eastern European visual sensibility to Western commercial contexts. My outsider perspective allows me to see and challenge Western visual conventions that others take for granted. I create work that feels both intellectually demanding and emotionally affecting through careful control of mood and atmosphere."
    }
  },
  {
    user: {
      name: "Isabella Fuentes",
      email: "isabella.fuentes@example.com",
      password: "password123",
      role: "director"
    },
    profile: {
      bio: "Award-winning feature film director who selectively takes commercial projects between movies. Brings cinematic storytelling and exceptional performance direction to high-end campaigns for luxury automotive and travel brands.",
      location: "Madrid, Spain",
      experienceLevel: "20+ years",
      availableForWork: true,
      reelUrl: "https://www.youtube.com/watch?v=example10",
      gender: "Female",
      nationality: "Spanish",
      territories: "Europe, Latin America, Global",
      passports: ["Spain", "EU"]
    },
    tags: [
      { name: "Narrative", category: "Style" },
      { name: "Cinematic", category: "Style" },
      { name: "Visual Storytelling", category: "Style" },
      { name: "Automotive", category: "Industry" },
      { name: "Travel", category: "Industry" },
      { name: "Luxury", category: "Industry" },
      { name: "12+ Years", category: "Experience" },
      { name: "Madrid", category: "Location" },
      { name: "Cannes Lion", category: "Award" },
      { name: "Sundance", category: "Award" },
      { name: "BAFTA", category: "Award" },
      { name: "Anamorphic", category: "Technical" },
      { name: "Long-Take", category: "Technical" },
      { name: "Cinematic Lighting", category: "Technical" }
    ],
    creativeStyle: {
      visualStyles: ["Cinematic/filmic", "Narrative-focused", "Emotionally driven"],
      influencingDirectors: ["Pedro Almodóvar", "Alfonso Cuarón", "Lynne Ramsay"],
      influenceAspects: ["Storytelling approach", "Working with actors", "Visual composition"]
    },
    projectPreferences: {
      projectTypeRankings: {
        "Character-driven narratives": 10,
        "Visually striking/design-focused": 9,
        "Documentary/interview-based": 5,
        "Comedy/humorous": 6,
        "Product demonstration": 4,
        "Celebrity/talent-focused": 7
      },
      projectTypesAvoid: [
        "Those with unrealistic timelines",
        "Those with insufficient budget for the concept",
        "Those with creative direction I disagree with"
      ],
      productionScenarios: [
        "Large crew productions",
        "Location shooting with natural elements",
        "Working with professional actors",
        "Studio-controlled environments"
      ]
    },
    workingStyle: {
      directingStyle: "Balanced - planned but open to organic discoveries",
      talentApproach: "I spend extensive time making them comfortable",
      clientCollaboration: "I present options and guide them to the best solution"
    },
    careerFocus: {
      developmentAreas: [
        "Refining my unique visual style",
        "Building relationships with higher-tier agencies/brands",
        "Expanding into new commercial genres"
      ],
      projectScalePreference: "High-end commercials (larger budgets, extensive production)"
    },
    openEndedResponses: {
      directorMotivation: "I'm drawn to the intersection of commerce and art when brands are brave enough to tell genuine human stories. After years directing features, I selectively take commercial projects that allow me to explore universal emotional truths in condensed formats. I create to connect viewers with authentic emotional experiences, regardless of whether it's a feature film or a luxury car campaign.",
      commercialSuccessDefinition: "Success means elevating the brand through authentic emotional storytelling. When viewers engage with the story first and the brand second, but leave remembering both - that's success. The best commercial work doesn't just sell product; it becomes part of culture.",
      reelSelectionCriteria: "My reel demonstrates emotional range, visual cohesion, and performance quality. I select work that showcases my ability to create authentic character moments within visually distinctive worlds. Each piece must have emotional impact and cinematic craft regardless of length or budget.",
      problemSolvingExample: "For an automotive campaign shooting in remote mountains, we faced rapidly changing weather threatening our meticulously planned magic-hour sequences. Rather than fight nature, I restructured the narrative to incorporate the changing conditions, creating a story about transformation that paralleled the shifting landscape. This approach turned unpredictable conditions into a narrative strength.",
      preferredBriefType: "I prefer briefs that identify the core emotional journey the brand wants to convey, while allowing space to develop authentic character moments. Technical specifications and brand guidelines are necessary, but the best partners understand that emotional connection comes from character truth, not product features.",
      visualStorytellingApproach: "I approach visual storytelling by creating a perfect marriage between character and environment. Each location is selected and lit to reveal character psychology, and each performance moment is designed to resonate with the visual world. I create stories where what is unsaid carries as much weight as the dialogue.",
      uniqueDirectorialQuality: "My background in feature films brings narrative depth and character development techniques rarely seen in commercial work. I know how to build complete character worlds and emotional arcs in compressed timeframes, creating commercials that feel like miniature films with the emotional impact of longer formats."
    }
  }
];

// Main function to insert all sample directors
async function insertSampleDirectors() {
  console.log("Starting sample director insertion...");
  
  try {
    for (const directorData of sampleDirectors) {
      console.log(`\nProcessing director: ${directorData.user.name}`);
      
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
    
    console.log("\nAll sample directors created successfully!");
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