// Enhanced questionnaire types for multi-role system
export enum QuestionnaireUserRole {
  CREATOR = 'creator',
  DIRECTOR = 'director', 
  EDITOR = 'editor',
  PHOTOGRAPHER = 'photographer'
}

export const ROLE_DISPLAY_NAMES = {
  [QuestionnaireUserRole.CREATOR]: 'Content Creator',
  [QuestionnaireUserRole.DIRECTOR]: 'Director',
  [QuestionnaireUserRole.EDITOR]: 'Editor',
  [QuestionnaireUserRole.PHOTOGRAPHER]: 'Photographer'
};

export interface QuestionnaireProps {
  role: QuestionnaireUserRole;
  userId: number;
}

export interface FormSectionProps {
  role: QuestionnaireUserRole;
  userId: number;
  directorId?: number | null;
  editorId?: number | null;
  photographerId?: number | null;
  creatorId?: number | null;
  initialData?: any;
  onComplete: () => void;
}

// Visual style options
export const VISUAL_STYLES = {
  common: [
    { id: "cinematic", label: "Cinematic" },
    { id: "authentic", label: "Authentic/Documentary" },
    { id: "stylized", label: "Stylized" },
    { id: "minimalist", label: "Minimalist" },
    { id: "abstract", label: "Abstract/Experimental" },
    { id: "comedy", label: "Comedy/Humorous" },
    { id: "narrative", label: "Narrative-driven" },
    { id: "technical", label: "Technical/VFX-heavy" },
    { id: "fashion", label: "Fashion/Beauty" },
    { id: "performance", label: "Performance-focused" },
  ],
  creator: [
    { id: "lifestyle", label: "Lifestyle" },
    { id: "ugc", label: "User-Generated Style" },
    { id: "educational", label: "Educational/How-to" },
    { id: "vlog", label: "Vlog/Personal" },
  ],
  photographer: [
    { id: "editorial", label: "Editorial" },
    { id: "commercial", label: "Commercial" },
    { id: "portrait", label: "Portrait" },
    { id: "product", label: "Product" },
  ],
  editor: [
    { id: "fastpaced", label: "Fast-paced/Dynamic" },
    { id: "smooth", label: "Smooth/Seamless" },
    { id: "rhythmic", label: "Rhythmic/Musical" },
    { id: "montage", label: "Montage" },
  ],
  director: []
};

// Content niches for creators
export const CONTENT_NICHES = [
  { id: "fashion", label: "Fashion & Style" },
  { id: "beauty", label: "Beauty & Makeup" },
  { id: "fitness", label: "Fitness & Wellness" },
  { id: "food", label: "Food & Cooking" },
  { id: "travel", label: "Travel & Adventure" },
  { id: "tech", label: "Tech & Gaming" },
  { id: "comedy", label: "Comedy & Entertainment" },
  { id: "education", label: "Education & How-to" },
  { id: "lifestyle", label: "Lifestyle & Vlog" },
  { id: "business", label: "Business & Entrepreneurship" },
];

// Software proficiency for editors
export const EDITING_SOFTWARE = [
  { id: "premiere", label: "Adobe Premiere Pro" },
  { id: "finalcut", label: "Final Cut Pro" },
  { id: "davinci", label: "DaVinci Resolve" },
  { id: "avid", label: "Avid Media Composer" },
  { id: "aftereffects", label: "After Effects" },
  { id: "cinema4d", label: "Cinema 4D" },
];

// Photography specialties
export const PHOTOGRAPHY_SPECIALTIES = [
  { id: "fashion", label: "Fashion" },
  { id: "beauty", label: "Beauty" },
  { id: "product", label: "Product" },
  { id: "lifestyle", label: "Lifestyle" },
  { id: "food", label: "Food & Beverage" },
  { id: "automotive", label: "Automotive" },
  { id: "architecture", label: "Architecture" },
  { id: "portrait", label: "Portrait" },
  { id: "event", label: "Event" },
];

// Experience levels
export const EXPERIENCE_LEVELS = [
  { id: "emerging", label: "Emerging (0-2 years)" },
  { id: "developing", label: "Developing (2-5 years)" },
  { id: "established", label: "Established (5-10 years)" },
  { id: "veteran", label: "Veteran (10+ years)" },
];

// Project scales
export const PROJECT_SCALES = [
  { id: "small", label: "Small/Local projects" },
  { id: "medium", label: "Medium/Regional projects" },
  { id: "large", label: "Large/National projects" },
  { id: "enterprise", label: "Enterprise/Global projects" },
];