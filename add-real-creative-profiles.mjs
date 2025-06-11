import { db } from './server/db.js';
import * as schema from './shared/schema.js';
import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString('hex')}.${salt}`;
}

// Real photographer profiles data
const photographerProfiles = [
  {
    email: 'sophia.martinez@photocraft.com',
    name: 'Sophia Martinez',
    profile: {
      bio: 'Fashion and portrait photographer with 8 years of experience shooting for major brands and magazines. Known for dramatic lighting and intimate storytelling.',
      location: 'Los Angeles, CA',
      website: 'https://sophiamartinez.photography',
      availableForWork: true,
      experienceLevel: 'established',
      portfolioUrls: [
        'https://sophiamartinez.photography/fashion',
        'https://sophiamartinez.photography/portraits'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786',
      specialty: ['fashion', 'portrait', 'editorial'],
      equipmentList: {
        cameras: ['Canon EOS R5', 'Leica Q2'],
        lenses: ['85mm f/1.4', '50mm f/1.2', '24-70mm f/2.8'],
        lighting: ['Profoto B10', 'Godox AD600', 'Various modifiers'],
        accessories: ['Gitzo tripod', 'Color checker', 'Tethering cables']
      },
      studioAccess: true,
      studioLocation: 'Downtown LA Studio - 2000 sq ft',
      portfolioWebsite: 'https://sophiamartinez.photography',
      publicationCredits: ['Vogue', 'Harper\'s Bazaar', 'Elle', 'GQ'],
      shootingStyle: 'Cinematic with natural light preference, bold compositions',
      postProductionCapable: true,
      gender: 'female',
      nationality: 'American',
      territories: 'US, Canada, Mexico',
      dayRate: 2500,
      passports: ['US'],
      instagramUrl: 'https://instagram.com/sophiamartinezphoto',
      phoneNumber: '+1-555-0123',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Featured in PDN Magazine as "Rising Star 2023". Work exhibited at LA Photo Gallery.',
      extendedBio: 'Sophia began her career as a fashion assistant before transitioning to photography. Her work combines technical precision with emotional depth, capturing authentic moments that resonate with viewers.',
      contactInfo: 'Available for bookings worldwide. Preferred contact via email or Instagram DM.'
    }
  },
  {
    email: 'james.rodriguez@jrphoto.co',
    name: 'James Rodriguez',
    profile: {
      bio: 'Commercial and product photographer specializing in lifestyle brands and e-commerce. Expert in high-volume product shoots and brand storytelling.',
      location: 'New York, NY',
      website: 'https://jamesrodriguezphoto.com',
      availableForWork: true,
      experienceLevel: 'veteran',
      portfolioUrls: [
        'https://jamesrodriguezphoto.com/commercial',
        'https://jamesrodriguezphoto.com/products'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d',
      specialty: ['commercial', 'product', 'lifestyle'],
      equipmentList: {
        cameras: ['Phase One XF', 'Sony A7R IV', 'Canon 5D Mark IV'],
        lenses: ['90mm macro', '24-70mm f/2.8', '70-200mm f/2.8'],
        lighting: ['Broncolor Siros', 'Elinchrom ELC Pro HD', 'LED panels'],
        accessories: ['Manfrotto tripods', 'Capture One tethering', 'Color management tools']
      },
      studioAccess: true,
      studioLocation: 'Brooklyn Studio Complex - 3500 sq ft with cyclorama',
      portfolioWebsite: 'https://jamesrodriguezphoto.com',
      publicationCredits: ['Advertising Age', 'Communication Arts', 'Luerzer\'s Archive'],
      shootingStyle: 'Clean, modern aesthetic with focus on product details and lifestyle integration',
      postProductionCapable: true,
      gender: 'male',
      nationality: 'American',
      territories: 'Worldwide',
      dayRate: 3200,
      passports: ['US', 'EU (Spanish)'],
      instagramUrl: 'https://instagram.com/jamesrodriguezphoto',
      phoneNumber: '+1-555-0456',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Winner of International Photography Awards 2022. Regular contributor to industry publications.',
      extendedBio: 'With over 12 years in commercial photography, James has worked with Fortune 500 companies and emerging brands alike. His systematic approach ensures consistent, high-quality results.',
      contactInfo: 'Available for projects globally. Studio rental also available for other photographers.'
    }
  },
  {
    email: 'elena.kim@elenakimphoto.com',
    name: 'Elena Kim',
    profile: {
      bio: 'Documentary and editorial photographer focusing on social issues and cultural stories. Published internationally with a focus on authentic storytelling.',
      location: 'San Francisco, CA',
      website: 'https://elenakimphoto.com',
      availableForWork: false,
      experienceLevel: 'established',
      portfolioUrls: [
        'https://elenakimphoto.com/documentary',
        'https://elenakimphoto.com/editorial'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80',
      specialty: ['documentary', 'editorial', 'portrait'],
      equipmentList: {
        cameras: ['Leica M11', 'Fujifilm X-T5', 'Canon EOS R6'],
        lenses: ['35mm f/1.4', '50mm f/1.4', '85mm f/1.8'],
        lighting: ['Natural light preferred', 'Portable LED panels', 'Reflectors'],
        accessories: ['Peak Design straps', 'Think Tank bags', 'Field recording equipment']
      },
      studioAccess: false,
      studioLocation: null,
      portfolioWebsite: 'https://elenakimphoto.com',
      publicationCredits: ['National Geographic', 'TIME', 'New York Times', 'Guardian'],
      shootingStyle: 'Intimate, observational style with emphasis on natural light and authentic moments',
      postProductionCapable: true,
      gender: 'female',
      nationality: 'Korean-American',
      territories: 'US, Asia, Europe',
      dayRate: 1800,
      passports: ['US', 'South Korea'],
      instagramUrl: 'https://instagram.com/elenakimphoto',
      phoneNumber: '+1-555-0789',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Recipient of World Press Photo Award 2023. TED speaker on visual storytelling.',
      extendedBio: 'Elena\'s work bridges cultures and highlights underrepresented communities. Currently working on a long-term project about climate change impact on coastal communities.',
      contactInfo: 'Currently booking for 2024. Prefers documentary and editorial assignments with social impact.'
    }
  }
];

// Real editor profiles data
const editorProfiles = [
  {
    email: 'alex.chen@cutandcolor.pro',
    name: 'Alex Chen',
    profile: {
      bio: 'Senior editor and colorist with 10+ years experience in commercials, music videos, and narrative films. Specializes in high-end color grading and motion graphics.',
      location: 'Los Angeles, CA',
      website: 'https://alexchen.pro',
      availableForWork: true,
      experienceLevel: 'veteran',
      portfolioUrls: [
        'https://vimeo.com/alexchen/commercial',
        'https://vimeo.com/alexchen/musicvideos'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e',
      softwareProficiency: {
        'Avid Media Composer': 'expert',
        'DaVinci Resolve': 'expert',
        'Adobe Premiere Pro': 'advanced',
        'After Effects': 'expert',
        'Cinema 4D': 'intermediate'
      },
      editingStyle: 'Dynamic, rhythm-driven cuts with emphasis on storytelling flow',
      specialties: ['commercials', 'music_videos', 'color_grading', 'motion_graphics'],
      colorGradingCapable: true,
      motionGraphicsCapable: true,
      soundDesignCapable: false,
      hardwareSetup: {
        workstation: 'Mac Studio M1 Ultra',
        monitors: 'EIZO ColorEdge CG279X (2x)',
        storage: 'Synology NAS + local NVMe arrays',
        audio: 'Genelec studio monitors',
        control_surfaces: 'DaVinci Resolve Speed Editor, Avid Artist Mix'
      },
      remoteCapable: true,
      gender: 'non-binary',
      nationality: 'Chinese-American',
      territories: 'US, Canada, Remote Worldwide',
      dayRate: 800,
      passports: ['US'],
      instagramUrl: 'https://instagram.com/alexchenedits',
      phoneNumber: '+1-555-1234',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Featured in Post Magazine. Work screened at Sundance Film Festival.',
      extendedBio: 'Alex started in post-production as an assistant editor and quickly moved up through technical expertise and creative vision. Known for innovative color workflows and seamless VFX integration.',
      contactInfo: 'Available for remote collaboration. Prefers long-form projects but open to various formats.'
    }
  },
  {
    email: 'maria.santos@storytedit.com',
    name: 'Maria Santos',
    profile: {
      bio: 'Documentary and narrative editor with expertise in long-form storytelling. Specializes in finding the emotional core of complex stories.',
      location: 'New York, NY',
      website: 'https://mariastorytelling.com',
      availableForWork: true,
      experienceLevel: 'established',
      portfolioUrls: [
        'https://vimeo.com/mariasantos/documentaries',
        'https://vimeo.com/mariasantos/narratives'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb',
      softwareProficiency: {
        'Avid Media Composer': 'expert',
        'Adobe Premiere Pro': 'advanced',
        'Final Cut Pro': 'intermediate',
        'DaVinci Resolve': 'intermediate',
        'Pro Tools': 'advanced'
      },
      editingStyle: 'Character-driven narrative structure with strong emotional pacing',
      specialties: ['documentaries', 'narrative', 'social_issue_content'],
      colorGradingCapable: false,
      motionGraphicsCapable: false,
      soundDesignCapable: true,
      hardwareSetup: {
        workstation: 'Mac Pro (Intel)',
        monitors: 'LG UltraFine 5K (2x)',
        storage: 'Promise Pegasus RAID systems',
        audio: 'Focal studio monitors + audio interface',
        control_surfaces: 'Avid S1 control surface'
      },
      remoteCapable: true,
      gender: 'female',
      nationality: 'Mexican-American',
      territories: 'US, Mexico, Remote',
      dayRate: 650,
      passports: ['US', 'Mexico'],
      instagramUrl: 'https://instagram.com/mariastoryedit',
      phoneNumber: '+1-555-5678',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Emmy nominee for documentary editing. Member of American Cinema Editors.',
      extendedBio: 'Maria has edited over 50 documentaries and 12 narrative features. Her work focuses on social justice stories and has been featured at film festivals worldwide.',
      contactInfo: 'Particularly interested in documentary projects with social impact. Available for remote work globally.'
    }
  },
  {
    email: 'tom.wilson@fastcutpro.net',
    name: 'Tom Wilson',
    profile: {
      bio: 'Fast-turnaround editor specializing in social media content, promos, and digital advertising. Expert in multi-platform content optimization.',
      location: 'Austin, TX',
      website: 'https://tomwilsonedits.com',
      availableForWork: true,
      experienceLevel: 'mid-level',
      portfolioUrls: [
        'https://vimeo.com/tomwilson/social',
        'https://vimeo.com/tomwilson/promos'
      ],
      photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e',
      softwareProficiency: {
        'Adobe Premiere Pro': 'expert',
        'After Effects': 'expert',
        'Final Cut Pro': 'advanced',
        'DaVinci Resolve': 'intermediate',
        'Photoshop': 'advanced'
      },
      editingStyle: 'High-energy, trend-aware editing optimized for digital platforms',
      specialties: ['social_media', 'advertising', 'promos', 'digital_content'],
      colorGradingCapable: true,
      motionGraphicsCapable: true,
      soundDesignCapable: true,
      hardwareSetup: {
        workstation: 'Custom PC (RTX 4080, 64GB RAM)',
        monitors: 'ASUS ProArt (3x monitor setup)',
        storage: 'NVMe SSD arrays + cloud storage',
        audio: 'Audio-Technica monitors',
        control_surfaces: 'Loupedeck CT, Stream Deck XL'
      },
      remoteCapable: true,
      gender: 'male',
      nationality: 'American',
      territories: 'US, Remote Worldwide',
      dayRate: 450,
      passports: ['US'],
      instagramUrl: 'https://instagram.com/tomwilsonedits',
      phoneNumber: '+1-555-9012',
      immigrationStatus: 'US Citizen',
      agreementAccepted: true,
      pressContent: 'Viral content creator with over 100M+ views across platforms. Featured in AdAge.',
      extendedBio: 'Tom transitioned from traditional editing to digital-first content creation. His understanding of platform algorithms and audience engagement drives highly effective content.',
      contactInfo: 'Rapid turnaround specialist. Available for rush projects and ongoing content series.'
    }
  }
];

async function addRealCreativeProfiles() {
  console.log('🎬 Adding real photographer and editor profiles...');

  try {
    // Add photographers
    for (const photographer of photographerProfiles) {
      console.log(`📸 Adding photographer: ${photographer.name}`);
      
      // Create user account
      const [user] = await db.insert(schema.users).values({
        email: photographer.email,
        password: await hashPassword('password123'),
        name: photographer.name,
        role: 'photographer',
        verified: true,
        status: 'active'
      }).returning();

      // Create photographer profile
      await db.insert(schema.photographerProfiles).values({
        userId: user.id,
        ...photographer.profile
      });

      console.log(`✅ Added photographer: ${photographer.name} (ID: ${user.id})`);
    }

    // Add editors
    for (const editor of editorProfiles) {
      console.log(`✂️ Adding editor: ${editor.name}`);
      
      // Create user account
      const [user] = await db.insert(schema.users).values({
        email: editor.email,
        password: await hashPassword('password123'),
        name: editor.name,
        role: 'editor',
        verified: true,
        status: 'active'
      }).returning();

      // Create editor profile
      await db.insert(schema.editorProfiles).values({
        userId: user.id,
        ...editor.profile
      });

      console.log(`✅ Added editor: ${editor.name} (ID: ${user.id})`);
    }

    console.log('🎉 All creative profiles added successfully!');
    console.log(`📸 Photographers added: ${photographerProfiles.length}`);
    console.log(`✂️ Editors added: ${editorProfiles.length}`);
    
  } catch (error) {
    console.error('❌ Error adding creative profiles:', error);
  } finally {
    await sql.end();
  }
}

addRealCreativeProfiles();