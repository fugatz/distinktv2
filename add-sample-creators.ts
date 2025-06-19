import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { 
  users, 
  creatorProfiles, 
  creatorSocialAccounts, 
  creatorContentPackages,
  creatorPortfolioItems 
} from './shared/schema';

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

const db = drizzle(pool);

const sampleCreators = [
  {
    name: "Alex Chen",
    email: "alex.chen@creator.test",
    displayName: "Alex Chen",
    bio: "Fashion and lifestyle content creator with a minimalist aesthetic. I create content around sustainable fashion, mindful living, and urban photography.",
    shortBio: "Minimalist fashion & lifestyle creator",
    location: "San Francisco, CA",
    website: "https://alexchen.co",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["fashion", "lifestyle", "photography"],
    totalFollowers: 85000,
    avgEngagementRate: "4.2",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "alexchen_minimal", followersCount: 85000, engagementRate: 4.2, isVerified: true }
    ]
  },
  {
    name: "Jordan Kim",
    email: "jordan.kim@creator.test",
    displayName: "Jordan Kim",
    bio: "Tech reviewer and digital creator focused on consumer electronics, gaming, and emerging technology trends.",
    shortBio: "Tech reviewer & digital creator",
    location: "Austin, TX",
    website: "https://jordankim.tech",
    experienceLevel: "established" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["technology", "gaming", "reviews"],
    totalFollowers: 150000,
    avgEngagementRate: "6.8",
    availableForWork: true,
    socialAccounts: [
      { platform: "youtube" as const, username: "JordanKimTech", followersCount: 150000, engagementRate: 6.8, isVerified: true }
    ]
  },
  {
    name: "Maria Santos",
    email: "maria.santos@creator.test",
    displayName: "Maria Santos",
    bio: "Food blogger and recipe developer specializing in Latin American cuisine and healthy cooking.",
    shortBio: "Food blogger & recipe developer",
    location: "Miami, FL",
    website: "https://mariasantos.food",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["food", "cooking", "health"],
    totalFollowers: 120000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "maria_cocina", followersCount: 120000, engagementRate: 5.3, isVerified: false }
    ]
  },
  {
    name: "David Thompson",
    email: "david.thompson@creator.test",
    displayName: "David Thompson",
    bio: "Fitness coach and wellness advocate helping people build sustainable healthy habits through practical workout routines.",
    shortBio: "Fitness coach & wellness advocate",
    location: "Denver, CO",
    website: "https://davidthompson.fit",
    experienceLevel: "established" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "tiktok" as const,
    contentNiche: ["fitness", "health", "wellness"],
    totalFollowers: 200000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "tiktok" as const, username: "davidfitcoach", followersCount: 200000, engagementRate: 7.1, isVerified: true }
    ]
  },
  {
    name: "Emma Wilson",
    email: "emma.wilson@creator.test",
    displayName: "Emma Wilson",
    bio: "Travel photographer and storyteller documenting hidden gems and cultural experiences around the world.",
    shortBio: "Travel photographer & storyteller",
    location: "Portland, OR",
    website: "https://emmawilson.travel",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["travel", "photography", "culture"],
    totalFollowers: 95000,
    avgEngagementRate: "5.3",
    availableForWork: false,
    socialAccounts: [
      { platform: "instagram" as const, username: "emma_wanderlust", followersCount: 95000, engagementRate: 4.7, isVerified: false }
    ]
  },
  {
    name: "Ryan Park",
    email: "ryan.park@creator.test",
    displayName: "Ryan Park",
    bio: "Business coach and entrepreneur sharing insights on startup growth, marketing strategies, and leadership.",
    shortBio: "Business coach & entrepreneur",
    location: "New York, NY",
    website: "https://ryanpark.biz",
    experienceLevel: "expert" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "linkedin" as const,
    contentNiche: ["business", "entrepreneurship", "marketing"],
    totalFollowers: 75000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "linkedin" as const, username: "ryanparkbiz", followersCount: 75000, engagementRate: 3.9, isVerified: true }
    ]
  },
  {
    name: "Sophie Martinez",
    email: "sophie.martinez@creator.test",
    displayName: "Sophie Martinez",
    bio: "Beauty and skincare content creator focused on clean beauty, product reviews, and self-care routines.",
    shortBio: "Beauty & skincare content creator",
    location: "Los Angeles, CA",
    website: "https://sophiemartinez.beauty",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["beauty", "skincare", "lifestyle"],
    totalFollowers: 180000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "youtube" as const, username: "SophieBeautyLab", followersCount: 180000, engagementRate: 5.8, isVerified: true }
    ]
  },
  {
    name: "Marcus Johnson",
    email: "marcus.johnson@creator.test",
    displayName: "Marcus Johnson",
    bio: "Music producer and artist sharing behind-the-scenes content, tutorials, and original compositions.",
    shortBio: "Music producer & artist",
    location: "Nashville, TN",
    website: "https://marcusjohnson.music",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "tiktok" as const,
    contentNiche: ["music", "entertainment", "education"],
    totalFollowers: 110000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "tiktok" as const, username: "marcusbeats", followersCount: 110000, engagementRate: 6.2, isVerified: false }
    ]
  },
  {
    name: "Isabella Rodriguez",
    email: "isabella.rodriguez@creator.test",
    displayName: "Isabella Rodriguez",
    bio: "Home design enthusiast and DIY expert creating content around interior decorating and budget-friendly home improvements.",
    shortBio: "Home design & DIY expert",
    location: "Phoenix, AZ",
    website: "https://isabellarodriguez.home",
    experienceLevel: "rising" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["home", "diy", "design"],
    totalFollowers: 65000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "isabella_designs", followersCount: 65000, engagementRate: 5.1, isVerified: false }
    ]
  },
  {
    name: "Tyler Brooks",
    email: "tyler.brooks@creator.test",
    displayName: "Tyler Brooks",
    bio: "Outdoor adventure creator documenting hiking, camping, and wilderness survival experiences.",
    shortBio: "Outdoor adventure creator",
    location: "Boulder, CO",
    website: "https://tylerbrooks.outdoor",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["outdoor", "adventure", "travel"],
    totalFollowers: 135000,
    avgEngagementRate: "5.3",
    availableForWork: false,
    socialAccounts: [
      { platform: "youtube" as const, username: "TylerOutdoors", followersCount: 135000, engagementRate: 4.9, isVerified: true }
    ]
  },
  {
    name: "Aisha Patel",
    email: "aisha.patel@creator.test",
    displayName: "Aisha Patel",
    bio: "Educational content creator focusing on science communication, STEM education, and making complex topics accessible.",
    shortBio: "Science educator & communicator",
    location: "Boston, MA",
    website: "https://aishapatel.edu",
    experienceLevel: "established" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "tiktok" as const,
    contentNiche: ["education", "science", "technology"],
    totalFollowers: 160000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "tiktok" as const, username: "aisha_science", followersCount: 160000, engagementRate: 7.3, isVerified: true }
    ]
  },
  {
    name: "Carlos Mendez",
    email: "carlos.mendez@creator.test",
    displayName: "Carlos Mendez",
    bio: "Automotive enthusiast and car reviewer covering everything from luxury vehicles to budget-friendly options.",
    shortBio: "Automotive enthusiast & reviewer",
    location: "Detroit, MI",
    website: "https://carlosmendez.auto",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["automotive", "reviews", "technology"],
    totalFollowers: 90000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "youtube" as const, username: "CarlosCarReviews", followersCount: 90000, engagementRate: 4.6, isVerified: false }
    ]
  },
  {
    name: "Lily Chang",
    email: "lily.chang@creator.test",
    displayName: "Lily Chang",
    bio: "Pet care specialist and animal lover sharing tips on pet health, training, and creating pet-friendly content.",
    shortBio: "Pet care specialist",
    location: "Seattle, WA",
    website: "https://lilychang.pets",
    experienceLevel: "rising" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["pets", "animals", "lifestyle"],
    totalFollowers: 55000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "lily_petlove", followersCount: 55000, engagementRate: 6.7, isVerified: false }
    ]
  },
  {
    name: "James Anderson",
    email: "james.anderson@creator.test",
    displayName: "James Anderson",
    bio: "Personal finance advisor helping young professionals build wealth through smart investing and budgeting strategies.",
    shortBio: "Personal finance advisor",
    location: "Chicago, IL",
    website: "https://jamesanderson.finance",
    experienceLevel: "expert" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "linkedin" as const,
    contentNiche: ["finance", "investing", "career"],
    totalFollowers: 125000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "linkedin" as const, username: "jamesfinanceadvisor", followersCount: 125000, engagementRate: 3.8, isVerified: true }
    ]
  },
  {
    name: "Nina Kowalski",
    email: "nina.kowalski@creator.test",
    displayName: "Nina Kowalski",
    bio: "Gaming content creator and esports enthusiast covering game reviews, streaming tips, and gaming culture.",
    shortBio: "Gaming content creator",
    location: "Las Vegas, NV",
    website: "https://ninakowalski.gaming",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "twitch" as const,
    contentNiche: ["gaming", "entertainment", "technology"],
    totalFollowers: 175000,
    avgEngagementRate: "5.3",
    availableForWork: false,
    socialAccounts: [
      { platform: "twitch" as const, username: "nina_gaming", followersCount: 175000, engagementRate: 8.1, isVerified: true }
    ]
  },
  {
    name: "Oliver Smith",
    email: "oliver.smith@creator.test",
    displayName: "Oliver Smith",
    bio: "Photography educator teaching composition, lighting techniques, and post-processing workflows for aspiring photographers.",
    shortBio: "Photography educator",
    location: "San Diego, CA",
    website: "https://oliversmith.photo",
    experienceLevel: "expert" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["photography", "education", "art"],
    totalFollowers: 105000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "youtube" as const, username: "OliverPhotoTech", followersCount: 105000, engagementRate: 5.4, isVerified: true }
    ]
  },
  {
    name: "Zoe Williams",
    email: "zoe.williams@creator.test",
    displayName: "Zoe Williams",
    bio: "Sustainable living advocate promoting zero-waste lifestyle, eco-friendly products, and environmental awareness.",
    shortBio: "Sustainable living advocate",
    location: "Portland, OR",
    website: "https://zoewilliams.eco",
    experienceLevel: "rising" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["sustainability", "lifestyle", "environment"],
    totalFollowers: 70000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "zoe_zerowaste", followersCount: 70000, engagementRate: 5.9, isVerified: false }
    ]
  },
  {
    name: "Hassan Ali",
    email: "hassan.ali@creator.test",
    displayName: "Hassan Ali",
    bio: "Cooking instructor and chef sharing Middle Eastern cuisine, cooking techniques, and cultural food stories.",
    shortBio: "Chef & cooking instructor",
    location: "Houston, TX",
    website: "https://hassanali.chef",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "tiktok" as const,
    contentNiche: ["food", "cooking", "culture"],
    totalFollowers: 140000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "tiktok" as const, username: "hassan_chef", followersCount: 140000, engagementRate: 6.5, isVerified: false }
    ]
  },
  {
    name: "Grace Lee",
    email: "grace.lee@creator.test",
    displayName: "Grace Lee",
    bio: "Mental health advocate and wellness coach sharing self-care tips, mindfulness practices, and personal growth content.",
    shortBio: "Mental health & wellness coach",
    location: "Minneapolis, MN",
    website: "https://gracelee.wellness",
    experienceLevel: "established" as const,
    creatorType: "influencer" as const,
    primaryPlatform: "instagram" as const,
    contentNiche: ["wellness", "mental health", "lifestyle"],
    totalFollowers: 115000,
    avgEngagementRate: "5.3",
    availableForWork: true,
    socialAccounts: [
      { platform: "instagram" as const, username: "grace_mindful", followersCount: 115000, engagementRate: 4.8, isVerified: true }
    ]
  },
  {
    name: "Ben Taylor",
    email: "ben.taylor@creator.test",
    displayName: "Ben Taylor",
    bio: "DIY and woodworking creator teaching furniture building, workshop organization, and traditional craftsmanship skills.",
    shortBio: "DIY & woodworking creator",
    location: "Asheville, NC",
    website: "https://bentaylor.woodwork",
    experienceLevel: "established" as const,
    creatorType: "content_creator" as const,
    primaryPlatform: "youtube" as const,
    contentNiche: ["diy", "crafts", "education"],
    totalFollowers: 80000,
    avgEngagementRate: "5.3",
    availableForWork: false,
    socialAccounts: [
      { platform: "youtube" as const, username: "BenWoodworks", followersCount: 80000, engagementRate: 5.2, isVerified: false }
    ]
  }
];

async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

async function addSampleCreators() {
  console.log('Adding sample creator profiles...');
  
  try {
    for (const creator of sampleCreators) {
      console.log(`Creating user and profile for ${creator.name}...`);
      
      // Check if user already exists
      const existingUser = await db.select().from(users).where(eq(users.email, creator.email)).limit(1);
      if (existingUser.length > 0) {
        console.log(`User ${creator.name} already exists, skipping...`);
        continue;
      }
      
      // Create user account
      const hashedPassword = await hashPassword('TempPass123!');
      const [user] = await db.insert(users).values({
        email: creator.email,
        password: hashedPassword,
        name: creator.name,
        role: 'creator',
        verified: true,
        status: 'active'
      }).returning();
      
      console.log(`Created user: ${user.name} (ID: ${user.id})`);
      
      // Create creator profile
      const [profile] = await db.insert(creatorProfiles).values({
        userId: user.id,
        displayName: creator.displayName,
        bio: creator.bio,
        shortBio: creator.shortBio,
        location: creator.location,
        website: creator.website,
        experienceLevel: creator.experienceLevel,
        creatorType: creator.creatorType,
        primaryPlatform: creator.primaryPlatform,
        contentNiche: creator.contentNiche,
        totalFollowers: creator.totalFollowers,
        avgEngagementRate: creator.avgEngagementRate,
        availableForWork: creator.availableForWork
      }).returning();
      
      console.log(`Created profile: ${profile.displayName} (ID: ${profile.id})`);
      
      // Create social accounts
      if (creator.socialAccounts) {
        for (const social of creator.socialAccounts) {
          await db.insert(creatorSocialAccounts).values({
            creatorId: profile.id,
            platform: social.platform,
            username: social.username,
            followersCount: social.followersCount,
            engagementRate: social.engagementRate,
            isVerified: social.isVerified,
            profileUrl: `https://${social.platform}.com/${social.username}`,
            isActive: true
          });
          
          console.log(`Added ${social.platform} account: ${social.username}`);
        }
      }
      
      // Create sample content packages
      await db.insert(creatorContentPackages).values({
        creatorId: profile.id,
        packageName: "Standard Content Package",
        description: "Comprehensive content creation package including posts, stories, and reels",
        packageType: "standard",
        contentTypes: ["post", "story", "reel"],
        platforms: [creator.primaryPlatform],
        deliverableCount: 9,
        basePrice: (Math.floor(Math.random() * 2000) + 500) * 100, // Convert to cents
        currency: "USD",
        turnaroundDays: 7,
        revisionRounds: 2,
        usageRights: {
          duration: "1_year",
          platforms: [creator.primaryPlatform],
          modifications: false,
          commercial: true,
          exclusivity: true,
          geography: ["US", "CA"]
        },
        isActive: true
      });
      
      // Create portfolio items
      const portfolioItems = [
        {
          title: `${creator.contentNiche[0]} Campaign`,
          description: `Successful campaign showcasing ${creator.contentNiche[0]} content`,
          mediaType: "image" as const,
          mediaUrls: [`https://example.com/portfolio/${profile.id}/1.jpg`],
          metrics: {
            views: Math.floor(Math.random() * 100000) + 10000,
            engagement: Math.floor(Math.random() * 10000) + 1000,
            shares: Math.floor(Math.random() * 1000) + 100
          }
        },
        {
          title: `Brand Collaboration`,
          description: `Partnership with leading brand in ${creator.contentNiche[1] || creator.contentNiche[0]} space`,
          mediaType: "video" as const,
          mediaUrls: [`https://example.com/portfolio/${profile.id}/2.mp4`],
          metrics: {
            views: Math.floor(Math.random() * 150000) + 20000,
            engagement: Math.floor(Math.random() * 15000) + 2000,
            shares: Math.floor(Math.random() * 2000) + 200
          }
        }
      ];
      
      for (const item of portfolioItems) {
        await db.insert(creatorPortfolioItems).values({
          creatorId: profile.id,
          title: item.title,
          description: item.description,
          mediaType: item.mediaType,
          mediaUrls: item.mediaUrls,
          platform: creator.primaryPlatform,
          metrics: item.metrics,
          isPublic: true
        });
      }
      
      console.log(`Added portfolio items for ${creator.name}`);
      console.log('---');
    }
    
    console.log(`Successfully created ${sampleCreators.length} sample creator profiles!`);
    
  } catch (error) {
    console.error('Error adding sample creators:', error);
  } finally {
    await pool.end();
  }
}

addSampleCreators();