import { db } from './server/db/index';
import { users, photographerProfiles, editorProfiles, creatorProfiles } from './shared/schema';

const photographerData = [
  {
    name: "Alex Rodriguez",
    email: "alex.rodriguez@email.com",
    bio: "Commercial photographer specializing in product and lifestyle photography with 8 years of experience. Expert in studio lighting and post-production.",
    location: "Los Angeles, CA",
    experienceLevel: "senior",
    dayRate: 2500,
    equipment: {
      cameras: ["Canon EOS R5", "Sony A7R IV"],
      lenses: ["24-70mm f/2.8", "85mm f/1.4", "50mm f/1.2"],
      lighting: ["Profoto B1X", "Godox AD600Pro"],
      specialties: ["Product Photography", "Lifestyle", "Fashion"]
    }
  },
  {
    name: "Sophia Chen",
    email: "sophia.chen@email.com", 
    bio: "Fashion and beauty photographer with a keen eye for detail and creative composition. Specializes in high-end editorial work.",
    location: "New York, NY",
    experienceLevel: "senior",
    dayRate: 3000,
    equipment: {
      cameras: ["Canon EOS R6", "Fujifilm GFX 100S"],
      lenses: ["85mm f/1.4", "50mm f/1.2", "35mm f/1.4"],
      lighting: ["Broncolor Siros", "Profoto B10"],
      specialties: ["Fashion Photography", "Beauty", "Editorial"]
    }
  },
  {
    name: "Marcus Johnson",
    email: "marcus.johnson@email.com",
    bio: "Automotive and industrial photographer with expertise in technical and commercial photography. Strong background in lighting complex subjects.",
    location: "Detroit, MI",
    experienceLevel: "mid",
    dayRate: 2000,
    equipment: {
      cameras: ["Nikon D850", "Sony A7R III"],
      lenses: ["14-24mm f/2.8", "24-70mm f/2.8", "70-200mm f/2.8"],
      lighting: ["Paul C. Buff Einstein", "Godox AD400Pro"],
      specialties: ["Automotive Photography", "Industrial", "Commercial"]
    }
  },
  {
    name: "Isabella Martinez",
    email: "isabella.martinez@email.com",
    bio: "Food and beverage photographer with a passion for making products look irresistible. Expert in macro photography and styling.",
    location: "San Francisco, CA",
    experienceLevel: "mid",
    dayRate: 1800,
    equipment: {
      cameras: ["Canon EOS R", "Sony A7 III"],
      lenses: ["100mm f/2.8 Macro", "50mm f/1.4", "85mm f/1.8"],
      lighting: ["Profoto B1", "Westcott FJ400"],
      specialties: ["Food Photography", "Product", "Macro"]
    }
  },
  {
    name: "David Kim",
    email: "david.kim@email.com",
    bio: "Architectural and real estate photographer with expertise in interior and exterior photography. Skilled in HDR and drone photography.",
    location: "Seattle, WA",
    experienceLevel: "senior",
    dayRate: 2200,
    equipment: {
      cameras: ["Canon EOS 5D Mark IV", "DJI Mavic 3 Pro"],
      lenses: ["16-35mm f/2.8", "24-70mm f/2.8", "TS-E 17mm"],
      lighting: ["Profoto B1X", "Godox V1"],
      specialties: ["Architectural Photography", "Real Estate", "Drone"]
    }
  },
  {
    name: "Emma Thompson",
    email: "emma.thompson@email.com",
    bio: "Portrait and headshot photographer specializing in corporate and personal branding photography. Known for capturing authentic expressions.",
    location: "Chicago, IL",
    experienceLevel: "mid",
    dayRate: 1600,
    equipment: {
      cameras: ["Sony A7R IV", "Canon EOS R6"],
      lenses: ["85mm f/1.4", "50mm f/1.2", "35mm f/1.4"],
      lighting: ["Profoto B10", "Godox AD200Pro"],
      specialties: ["Portrait Photography", "Headshots", "Corporate"]
    }
  },
  {
    name: "Ryan O'Connor",
    email: "ryan.oconnor@email.com",
    bio: "Sports and action photographer with experience covering major sporting events. Expert in fast-paced environments and low-light conditions.",
    location: "Miami, FL",
    experienceLevel: "senior",
    dayRate: 2800,
    equipment: {
      cameras: ["Canon EOS-1D X Mark III", "Sony A9 II"],
      lenses: ["70-200mm f/2.8", "400mm f/2.8", "24-70mm f/2.8"],
      lighting: ["Profoto B1X", "Godox V860III"],
      specialties: ["Sports Photography", "Action", "Event"]
    }
  },
  {
    name: "Lily Zhang",
    email: "lily.zhang@email.com",
    bio: "Commercial lifestyle photographer focusing on brands and advertising campaigns. Skilled in natural light and environmental portraiture.",
    location: "Austin, TX",
    experienceLevel: "mid",
    dayRate: 1900,
    equipment: {
      cameras: ["Canon EOS R5", "Sony A7 IV"],
      lenses: ["24-70mm f/2.8", "50mm f/1.4", "85mm f/1.8"],
      lighting: ["Profoto B1", "Westcott FJ80"],
      specialties: ["Lifestyle Photography", "Commercial", "Brand"]
    }
  },
  {
    name: "Carlos Mendez",
    email: "carlos.mendez@email.com",
    bio: "Event and wedding photographer with a documentary style approach. Experienced in capturing candid moments and managing large events.",
    location: "Phoenix, AZ",
    experienceLevel: "senior",
    dayRate: 2300,
    equipment: {
      cameras: ["Sony A7 III", "Canon EOS R6"],
      lenses: ["24-70mm f/2.8", "85mm f/1.4", "35mm f/1.4"],
      lighting: ["Godox V1", "Profoto A1X"],
      specialties: ["Event Photography", "Wedding", "Documentary"]
    }
  },
  {
    name: "Ava Williams",
    email: "ava.williams@email.com",
    bio: "Fashion and commercial photographer with a modern, minimalist aesthetic. Specializes in clean, high-end product and fashion imagery.",
    location: "Portland, OR",
    experienceLevel: "mid",
    dayRate: 2100,
    equipment: {
      cameras: ["Fujifilm GFX 50S", "Sony A7R IV"],
      lenses: ["50mm f/1.4", "85mm f/1.8", "35mm f/2"],
      lighting: ["Broncolor Siros", "Profoto B10"],
      specialties: ["Fashion Photography", "Commercial", "Product"]
    }
  }
];

const editorData = [
  {
    name: "Jordan Blake",
    email: "jordan.blake@email.com",
    bio: "Senior video editor with 10+ years experience in commercial and narrative editing. Expert in color grading and motion graphics.",
    location: "Los Angeles, CA",
    experienceLevel: "senior",
    dayRate: 800,
    software: {
      primary: ["Avid Media Composer", "Adobe Premiere Pro", "DaVinci Resolve"],
      secondary: ["After Effects", "Cinema 4D", "Final Cut Pro"],
      specialties: ["Color Grading", "Motion Graphics", "Commercial Editing"]
    }
  },
  {
    name: "Maya Patel",
    email: "maya.patel@email.com",
    bio: "Commercial editor specializing in advertising and branded content. Known for dynamic pacing and compelling storytelling.",
    location: "New York, NY",
    experienceLevel: "senior",
    dayRate: 750,
    software: {
      primary: ["Adobe Premiere Pro", "After Effects", "DaVinci Resolve"],
      secondary: ["Cinema 4D", "Photoshop", "Audition"],
      specialties: ["Advertising", "Branded Content", "Motion Design"]
    }
  },
  {
    name: "Tyler Jackson",
    email: "tyler.jackson@email.com",
    bio: "Music video and commercial editor with a strong sense of rhythm and visual storytelling. Experienced in fast-paced editing.",
    location: "Nashville, TN",
    experienceLevel: "mid",
    dayRate: 600,
    software: {
      primary: ["Final Cut Pro", "Adobe Premiere Pro", "Logic Pro"],
      secondary: ["After Effects", "Motion", "Pro Tools"],
      specialties: ["Music Videos", "Commercial", "Sound Design"]
    }
  },
  {
    name: "Samantha Lee",
    email: "samantha.lee@email.com",
    bio: "Documentary and narrative editor with expertise in long-form content and storytelling. Strong background in color correction.",
    location: "San Francisco, CA",
    experienceLevel: "senior",
    dayRate: 700,
    software: {
      primary: ["Avid Media Composer", "DaVinci Resolve", "Adobe Premiere Pro"],
      secondary: ["After Effects", "Pro Tools", "Photoshop"],
      specialties: ["Documentary", "Narrative", "Color Correction"]
    }
  },
  {
    name: "Alex Rivera",
    email: "alex.rivera@email.com",
    bio: "Commercial and corporate video editor specializing in training videos, presentations, and branded content for businesses.",
    location: "Denver, CO",
    experienceLevel: "mid",
    dayRate: 550,
    software: {
      primary: ["Adobe Premiere Pro", "After Effects", "Audition"],
      secondary: ["Photoshop", "Media Encoder", "Character Animator"],
      specialties: ["Corporate Video", "Training", "Presentations"]
    }
  },
  {
    name: "Chloe Martinez",
    email: "chloe.martinez@email.com",
    bio: "Social media and digital content editor with expertise in short-form content, TikTok, Instagram Reels, and YouTube videos.",
    location: "Miami, FL",
    experienceLevel: "junior",
    dayRate: 450,
    software: {
      primary: ["Adobe Premiere Pro", "After Effects", "Final Cut Pro"],
      secondary: ["Photoshop", "Illustrator", "CapCut"],
      specialties: ["Social Media", "Short-form Content", "Digital Marketing"]
    }
  },
  {
    name: "Ethan Davis",
    email: "ethan.davis@email.com",
    bio: "VFX and motion graphics editor with strong technical skills in compositing and 3D animation. Experienced in commercial and film work.",
    location: "Atlanta, GA",
    experienceLevel: "senior",
    dayRate: 850,
    software: {
      primary: ["After Effects", "Cinema 4D", "Nuke"],
      secondary: ["Premiere Pro", "Houdini", "Blender"],
      specialties: ["VFX", "Motion Graphics", "3D Animation"]
    }
  },
  {
    name: "Zoe Chen",
    email: "zoe.chen@email.com",
    bio: "Fashion and beauty video editor specializing in high-end commercial content. Expert in color grading and aesthetic enhancement.",
    location: "Seattle, WA",
    experienceLevel: "mid",
    dayRate: 650,
    software: {
      primary: ["DaVinci Resolve", "Adobe Premiere Pro", "After Effects"],
      secondary: ["Photoshop", "Lightroom", "Final Cut Pro"],
      specialties: ["Fashion Video", "Beauty", "Color Grading"]
    }
  },
  {
    name: "Marcus Thompson",
    email: "marcus.thompson@email.com",
    bio: "Sports and event video editor with experience in live streaming and broadcast editing. Skilled in multi-camera workflows.",
    location: "Chicago, IL",
    experienceLevel: "senior",
    dayRate: 700,
    software: {
      primary: ["Avid Media Composer", "Adobe Premiere Pro", "Wirecast"],
      secondary: ["After Effects", "OBS Studio", "Pro Tools"],
      specialties: ["Sports Video", "Live Streaming", "Broadcast"]
    }
  },
  {
    name: "Luna Kim",
    email: "luna.kim@email.com",
    bio: "Animation and explainer video editor specializing in educational content and corporate communications. Strong in 2D animation.",
    location: "Portland, OR",
    experienceLevel: "mid",
    dayRate: 580,
    software: {
      primary: ["After Effects", "Adobe Animate", "Premiere Pro"],
      secondary: ["Illustrator", "Photoshop", "Character Animator"],
      specialties: ["Animation", "Explainer Videos", "Educational Content"]
    }
  }
];

const creatorData = [
  {
    name: "Blake Anderson",
    email: "blake.anderson@email.com",
    bio: "Multi-platform content creator with 2M+ followers across TikTok and Instagram. Specializes in lifestyle, travel, and brand partnerships.",
    location: "Los Angeles, CA",
    experienceLevel: "senior",
    dayRate: 5000,
    platforms: {
      primary: ["TikTok", "Instagram", "YouTube"],
      secondary: ["Twitter", "Snapchat", "Pinterest"],
      followers: {
        tiktok: 1500000,
        instagram: 800000,
        youtube: 300000
      },
      specialties: ["Lifestyle Content", "Travel", "Brand Partnerships"]
    }
  },
  {
    name: "Riley Chen",
    email: "riley.chen@email.com",
    bio: "Tech and gaming content creator known for product reviews and tutorials. Strong engagement with millennial and Gen-Z audiences.",
    location: "San Francisco, CA",
    experienceLevel: "mid",
    dayRate: 3500,
    platforms: {
      primary: ["YouTube", "TikTok", "Twitch"],
      secondary: ["Twitter", "Discord", "Reddit"],
      followers: {
        youtube: 600000,
        tiktok: 400000,
        twitch: 50000
      },
      specialties: ["Tech Reviews", "Gaming", "Tutorials"]
    }
  },
  {
    name: "Sage Williams",
    email: "sage.williams@email.com",
    bio: "Fashion and beauty content creator with expertise in makeup tutorials, fashion hauls, and style advice. High engagement rates.",
    location: "New York, NY",
    experienceLevel: "senior",
    dayRate: 4500,
    platforms: {
      primary: ["Instagram", "TikTok", "YouTube"],
      secondary: ["Pinterest", "Twitter", "Snapchat"],
      followers: {
        instagram: 1200000,
        tiktok: 900000,
        youtube: 250000
      },
      specialties: ["Fashion Content", "Beauty Tutorials", "Style Advice"]
    }
  },
  {
    name: "Cameron Rodriguez",
    email: "cameron.rodriguez@email.com",
    bio: "Fitness and wellness content creator promoting healthy lifestyle and workout routines. Strong community engagement and brand trust.",
    location: "Miami, FL",
    experienceLevel: "mid",
    dayRate: 3000,
    platforms: {
      primary: ["Instagram", "TikTok", "YouTube"],
      secondary: ["Twitter", "Facebook", "LinkedIn"],
      followers: {
        instagram: 750000,
        tiktok: 500000,
        youtube: 180000
      },
      specialties: ["Fitness Content", "Wellness", "Lifestyle"]
    }
  },
  {
    name: "Phoenix Taylor",
    email: "phoenix.taylor@email.com",
    bio: "Comedy and entertainment content creator with viral video expertise. Known for trending content and brand collaboration success.",
    location: "Austin, TX",
    experienceLevel: "mid",
    dayRate: 3200,
    platforms: {
      primary: ["TikTok", "Instagram", "YouTube"],
      secondary: ["Twitter", "Snapchat", "Facebook"],
      followers: {
        tiktok: 1100000,
        instagram: 600000,
        youtube: 150000
      },
      specialties: ["Comedy Content", "Viral Videos", "Entertainment"]
    }
  },
  {
    name: "River Johnson",
    email: "river.johnson@email.com",
    bio: "Food and cooking content creator specializing in recipe tutorials and food photography. Strong audience in the culinary space.",
    location: "Chicago, IL",
    experienceLevel: "mid",
    dayRate: 2800,
    platforms: {
      primary: ["Instagram", "TikTok", "YouTube"],
      secondary: ["Pinterest", "Facebook", "Twitter"],
      followers: {
        instagram: 650000,
        tiktok: 800000,
        youtube: 200000
      },
      specialties: ["Food Content", "Recipe Tutorials", "Cooking"]
    }
  },
  {
    name: "Skylar Martinez",
    email: "skylar.martinez@email.com",
    bio: "DIY and home decor content creator with expertise in craft tutorials and home improvement projects. High engagement with home enthusiasts.",
    location: "Denver, CO",
    experienceLevel: "junior",
    dayRate: 2200,
    platforms: {
      primary: ["Instagram", "TikTok", "Pinterest"],
      secondary: ["YouTube", "Facebook", "Twitter"],
      followers: {
        instagram: 400000,
        tiktok: 600000,
        pinterest: 300000
      },
      specialties: ["DIY Content", "Home Decor", "Crafts"]
    }
  },
  {
    name: "Avery Kim",
    email: "avery.kim@email.com",
    bio: "Educational content creator focusing on personal development, productivity, and career advice. Strong professional network engagement.",
    location: "Seattle, WA",
    experienceLevel: "mid",
    dayRate: 3300,
    platforms: {
      primary: ["LinkedIn", "Instagram", "YouTube"],
      secondary: ["TikTok", "Twitter", "Medium"],
      followers: {
        linkedin: 200000,
        instagram: 350000,
        youtube: 180000
      },
      specialties: ["Educational Content", "Career Advice", "Productivity"]
    }
  },
  {
    name: "Rowan Davis",
    email: "rowan.davis@email.com",
    bio: "Music and entertainment content creator with expertise in music covers, original content, and performance videos. Strong music community following.",
    location: "Nashville, TN",
    experienceLevel: "mid",
    dayRate: 2900,
    platforms: {
      primary: ["YouTube", "TikTok", "Instagram"],
      secondary: ["Spotify", "SoundCloud", "Twitter"],
      followers: {
        youtube: 400000,
        tiktok: 550000,
        instagram: 300000
      },
      specialties: ["Music Content", "Covers", "Original Music"]
    }
  },
  {
    name: "Indigo Thompson",
    email: "indigo.thompson@email.com",
    bio: "Travel and adventure content creator showcasing destinations and travel tips. High-quality photography and storytelling expertise.",
    location: "Portland, OR",
    experienceLevel: "senior",
    dayRate: 4000,
    platforms: {
      primary: ["Instagram", "YouTube", "TikTok"],
      secondary: ["Pinterest", "Twitter", "Blog"],
      followers: {
        instagram: 900000,
        youtube: 250000,
        tiktok: 400000
      },
      specialties: ["Travel Content", "Adventure", "Photography"]
    }
  }
];

async function createMultiRoleData() {
  console.log('🎬 Creating fake multi-role talent data...');

  try {
    // Create photographers
    console.log('📸 Creating photographers...');
    for (const photographer of photographerData) {
      // Create user
      const [user] = await db.insert(users).values({
        email: photographer.email,
        password: '$2b$10$example.hash.here',
        role: 'photographer',
        name: photographer.name,
        urlSlug: photographer.name.toLowerCase().replace(/\s+/g, '_'),
        verified: true,
        status: 'active'
      }).returning();

      // Create photographer profile
      await db.insert(photographerProfiles).values({
        userId: user.id,
        bio: photographer.bio,
        location: photographer.location,
        experienceLevel: photographer.experienceLevel as 'junior' | 'mid' | 'senior',
        dayRate: photographer.dayRate,
        equipment: photographer.equipment,
        portfolioItems: [],
        completionPercentage: 95
      });

      console.log(`📸 Created photographer: ${photographer.name}`);
    }

    // Create editors
    console.log('✂️ Creating editors...');
    for (const editor of editorData) {
      // Create user
      const [user] = await db.insert(users).values({
        email: editor.email,
        password: '$2b$10$example.hash.here',
        role: 'editor',
        name: editor.name,
        urlSlug: editor.name.toLowerCase().replace(/\s+/g, '_'),
        verified: true,
        status: 'active'
      }).returning();

      // Create editor profile
      await db.insert(editorProfiles).values({
        userId: user.id,
        bio: editor.bio,
        location: editor.location,
        experienceLevel: editor.experienceLevel as 'junior' | 'mid' | 'senior',
        dayRate: editor.dayRate,
        software: editor.software,
        portfolioItems: [],
        completionPercentage: 92
      });

      console.log(`✂️ Created editor: ${editor.name}`);
    }

    // Create creators
    console.log('🎨 Creating creators...');
    for (const creator of creatorData) {
      // Create user
      const [user] = await db.insert(users).values({
        email: creator.email,
        password: '$2b$10$example.hash.here',
        role: 'creator',
        name: creator.name,
        urlSlug: creator.name.toLowerCase().replace(/\s+/g, '_'),
        verified: true,
        status: 'active'
      }).returning();

      // Create creator profile
      await db.insert(creatorProfiles).values({
        userId: user.id,
        bio: creator.bio,
        location: creator.location,
        experienceLevel: creator.experienceLevel as 'junior' | 'mid' | 'senior',
        dayRate: creator.dayRate,
        platforms: creator.platforms,
        portfolioItems: [],
        completionPercentage: 88
      });

      console.log(`🎨 Created creator: ${creator.name}`);
    }

    console.log('✅ Multi-role fake data creation completed!');
    console.log('📊 Summary:');
    console.log(`  - 10 Photographers created`);
    console.log(`  - 10 Editors created`);
    console.log(`  - 10 Creators created`);
    console.log(`  - Total: 30 new talent profiles`);

  } catch (error) {
    console.error('❌ Error creating multi-role data:', error);
  } finally {
    process.exit(0);
  }
}

createMultiRoleData();