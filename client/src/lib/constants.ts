export const API_BASE_URL = '/api';

export const ROUTES = {
  HOME: '/',
  AUTH: '/auth',
  LOGIN: '/login',
  REGISTER: '/register',
  ROLE_SELECTION: '/auth/role-selection',
  REGISTER_DIRECTOR: '/register/director',
  REGISTER_PHOTOGRAPHER: '/register/photographer',
  REGISTER_EDITOR: '/register/editor',
  REGISTER_CREATOR: '/register/creator',
  REGISTER_CLIENT: '/register/client',
  DASHBOARD: '/dashboard',
  DIRECTOR_DASHBOARD: '/director-dashboard',
  DIRECTOR_PROFILE_EDIT: '/director-profile-edit',
  DIRECTOR_QUESTIONNAIRE: '/director-questionnaire',
  DIRECTOR_TAGS: '/director/tags',
  DIRECTORS: '/directors',
  DIRECTOR_PROFILE: (id: string | number) => `/directors/${id}`,
  DIRECTOR_PROFILE_EDIT_PAGE: (id: string | number) => `/directors/${id}/edit`,
  DIRECTOR_PROFILE_WIZARD: '/directors/:id/wizard',
  DIRECTOR_PROFILE_WIZARD_NEW: '/directors/wizard',
  HOW_IT_WORKS: '/how-it-works',
  SERVICES: '/services',
  CONTACT: '/contact',
  TERMS: '/terms',
  PRIVACY_POLICY: '/privacy-policy',
  DIRECTOR_AGREEMENT: '/director-agreement',
  ABOUT: '/about',
  WHY: '/why',
  FAQ: '/faq',
  TEAM_DASHBOARD: '/team-dashboard',
  MESSAGES: '/messages',
  
  // Client routes
  CLIENT_DASHBOARD: '/client/',
  CLIENT_PROFILE: '/client/profile',
  CLIENT_PROFILE_CREATE: '/client-profile/create',
  CLIENT_PROJECTS: '/client/projects',
  CLIENT_MESSAGES: '/client/messages',
  COMPANIES: '/companies',
  
  // Photographer routes
  PHOTOGRAPHER_DASHBOARD: '/photographer/dashboard',
  PHOTOGRAPHER_PROFILE_EDIT: '/photographer-profile-edit',
  PHOTOGRAPHER_QUESTIONNAIRE: '/photographer-questionnaire',
  
  // Editor routes
  EDITOR_DASHBOARD: '/editor/dashboard',
  EDITOR_PROFILE_EDIT: '/editor-profile-edit',
  EDITOR_QUESTIONNAIRE: '/editor-questionnaire',
  
  // Creator routes
  CREATOR_DASHBOARD: '/creator/dashboard',
  CREATOR_PROFILE_EDIT: '/creator-profile-edit',
  CREATOR_QUESTIONNAIRE: '/creator-questionnaire',
  
  // Admin routes
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_TAGS: '/admin/tags',
  ADMIN_PROJECTS: '/admin/projects',
  ADMIN_PROJECTS_PENDING: '/admin/projects/pending',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_MESSAGES: '/admin/messages',
  ADMIN_DIRECTOR_AGREEMENTS: '/admin/director-agreements',
  ADMIN_AGREEMENTS: '/admin/agreements',
  ADMIN_DIRECTOR_QUESTIONNAIRE: (id?: string | number) => 
    id ? `/admin/director-questionnaire/${id}` : '/admin/director-questionnaire',
};

export const EXPERIENCE_LEVELS = [
  { id: "emerging", label: "Emerging (0-2 years)", value: "emerging" },
  { id: "mid-level", label: "Mid-Level (3-7 years)", value: "mid-level" },
  { id: "established", label: "Established (8-15 years)", value: "established" },
  { id: "veteran", label: "Veteran (15+ years)", value: "veteran" }
];

export const API_ROUTES = {
  LOGIN: `${API_BASE_URL}/login`,
  REGISTER: `${API_BASE_URL}/auth/register`,
  LOGOUT: `${API_BASE_URL}/logout`,
  CURRENT_USER: `${API_BASE_URL}/user`,
  REPLIT_LOGIN: `${API_BASE_URL}/login`,
  REPLIT_LOGOUT: `${API_BASE_URL}/logout`,
  REPLIT_USER: `${API_BASE_URL}/auth/user`,
  DIRECTORS: `${API_BASE_URL}/directors`,
  DIRECTOR: (id: string | number) => `${API_BASE_URL}/directors/${id}`,
  DIRECTOR_PROFILE: (id: string | number) => `${API_BASE_URL}/directors/${id}`,
  DIRECTOR_PROFILE_UPDATE: (id: string | number) => `${API_BASE_URL}/directors/${id}`,
  DIRECTOR_PROFILE_CREATE: `${API_BASE_URL}/directors`,
  DIRECTOR_TAGS: (directorId: string | number) => `${API_BASE_URL}/directors/${directorId}/tags`,
  DIRECTOR_TAG: (directorId: string | number, tagId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/tags/${tagId}`,
  DIRECTOR_QUESTIONNAIRE: (userId: string | number) => 
    `${API_BASE_URL}/directors/${userId}/questionnaire`,
  DIRECTOR_PORTFOLIO: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/portfolio`,
  DIRECTOR_PORTFOLIO_ITEM: (directorId: string | number, itemId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/portfolio/${itemId}`,
  DIRECTOR_PORTFOLIO_IMAGE_UPLOAD: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/portfolio/image/upload`,
  DIRECTOR_REEL_THUMBNAIL: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/reel-thumbnail`,
  DIRECTOR_PHOTO: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/photo`,
  DIRECTOR_PHOTO_UPLOAD: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/profile-image`,
  DIRECTOR_MUSIC_PREFERENCES: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/music-preferences`,
  DIRECTOR_AGREEMENT_STATUS: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/agreement-status`,
  DIRECTOR_ACCEPT_AGREEMENT: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/accept-agreement`,
  DIRECTOR_SIGNATURE_REQUEST: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/signature-request`,
  DIRECTOR_SIGNATURE_STATUS: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/signature-status`,
  DIRECTOR_RESET_SIGNATURE: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/reset-signature`,
  DIRECTOR_AGREEMENT_VERSION_STATUS: (directorId: string | number) => 
    `${API_BASE_URL}/directors/${directorId}/agreement-version-status`,
  CLIENT_SIGNATURE_REQUEST: (clientId: string | number) => 
    `${API_BASE_URL}/clients/${clientId}/signature-request`,
  CLIENT_SIGNATURE_STATUS: (clientId: string | number) => 
    `${API_BASE_URL}/clients/${clientId}/signature-status`,
  PROJECTS: `${API_BASE_URL}/projects`,
  PROJECT: (id: string | number) => `${API_BASE_URL}/projects/${id}`,
  PROJECT_EDIT: (id: string | number) => `/projects/${id}/edit`,
  SHORTLIST: (projectId: string | number) => `${API_BASE_URL}/projects/${projectId}/shortlist`,
  TAGS: `${API_BASE_URL}/tags`,
  CONTACT: `${API_BASE_URL}/contact`,
  MESSAGES: `${API_BASE_URL}/messages`,
  COMPANIES: `${API_BASE_URL}/companies`,
  COMPANY: (id: string | number) => `${API_BASE_URL}/companies/${id}`,
  COMPANY_MEMBERS: (companyId: string | number) => `${API_BASE_URL}/companies/${companyId}/members`,
  COMPANY_MEMBER: (companyId: string | number, memberId: string | number) => 
    `${API_BASE_URL}/companies/${companyId}/members/${memberId}`,
  
  // Admin endpoints
  ADMIN_USERS: `${API_BASE_URL}/admin/users`,
  ADMIN_USER: (id: string | number) => `${API_BASE_URL}/admin/users/${id}`,
  ADMIN_VERIFY_USER: (id: string | number) => `${API_BASE_URL}/admin/users/${id}/verify`,
  ADMIN_TAGS: `${API_BASE_URL}/admin/tags`,
  ADMIN_TAG: (id: string | number) => `${API_BASE_URL}/admin/tags/${id}`,
  ADMIN_PROJECTS: `${API_BASE_URL}/admin/projects`,
  ADMIN_PROJECT: (id: string | number) => `${API_BASE_URL}/admin/projects/${id}`,
  ADMIN_STATS: `${API_BASE_URL}/admin/stats`,
  ADMIN_SETTINGS: `${API_BASE_URL}/admin/settings`,
  ADMIN_MESSAGES: `${API_BASE_URL}/admin/messages`,
  ADMIN_DIRECTOR_AGREEMENTS: `${API_BASE_URL}/admin/director-agreements`,
  
  // Multi-role admin endpoints
  PHOTOGRAPHERS: `${API_BASE_URL}/photographers`,
  PHOTOGRAPHER: (id: string | number) => `${API_BASE_URL}/photographers/${id}`,
  EDITORS: `${API_BASE_URL}/editors`,
  EDITOR: (id: string | number) => `${API_BASE_URL}/editors/${id}`,
  
  // Creator endpoints
  CREATORS: `${API_BASE_URL}/creators`,
  CREATOR: (id: string | number) => `${API_BASE_URL}/creators/${id}`,
  CREATOR_PROFILE: (id: string | number) => `${API_BASE_URL}/creators/${id}`,
  CREATOR_PROFILE_UPDATE: (id: string | number) => `${API_BASE_URL}/creators/${id}`,
  CREATOR_PROFILE_CURRENT: `${API_BASE_URL}/creator/profile/current`,
  CREATOR_PHOTO: (creatorId: string | number) => 
    `${API_BASE_URL}/creators/${creatorId}/profile-image`,
  CREATOR_PHOTO_UPLOAD: (creatorId: string | number) => 
    `${API_BASE_URL}/creators/${creatorId}/profile-image`,
  CREATOR_PORTFOLIO: (creatorId: string | number) => 
    `${API_BASE_URL}/creators/${creatorId}/portfolio`,
  CREATOR_AGREEMENT_STATUS: (creatorId: string | number) => 
    `${API_BASE_URL}/creators/${creatorId}/agreement-status`,
};

export const INDUSTRIES = [
  "Fashion",
  "Technology",
  "Food & Beverage",
  "Automotive",
  "Luxury",
  "Beauty",
  "Travel",
  "Financial",
  "Health & Wellness",
  "Sports",
  "Entertainment",
  "Telecommunications",
  "Pharmaceutical",
  "Insurance",
  "Real Estate",
  "Education",
  "Non-profit",
  "Retail",
  "Government",
  "Other"
];

export const INDUSTRY_OPTIONS = INDUSTRIES;

export const STYLE_OPTIONS = [
  "Cinematic",
  "Documentary",
  "Minimalist",
  "Narrative",
  "Character-driven",
  "Fast-paced",
  "Emotional",
  "Comedic",
  "Abstract",
  "Lifestyle",
  "Product-focused",
];



export const BUDGET_RANGES = [
  { min: 10000, max: 25000 },
  { min: 25000, max: 50000 },
  { min: 50000, max: 100000 },
  { min: 100000, max: 250000 },
  { min: 250000, max: 500000 },
  { min: 500000, max: null },
];

export const PROJECT_TYPES = [
  "Television Commercial",
  "Social Media Campaign",
  "Brand Film",
  "Web Series",
  "Product Launch",
  "Corporate Video",
  "Music Video",
  "Documentary",
];

export const PROJECT_STATUS_LABELS = {
  draft: "Draft",
  pending_review: "Pending Review",
  matching: "Director Matching",
  shortlisting: "Shortlisting",
  selection: "Director Selection",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PROJECT_STATUS_COLORS = {
  draft: "gray",
  pending_review: "orange",
  matching: "amber",
  shortlisting: "indigo",
  selection: "blue",
  completed: "emerald",
  cancelled: "red",
};

export const CLIENT_TYPES = [
  "Agency",
  "Production Company",
  "Brand",
  "Producer"
];

export const ADMIN_API_ROUTES = {
  PENDING_PROJECTS_COUNT: `${API_BASE_URL}/admin/projects/pending/count`,
  PENDING_PROJECTS: `${API_BASE_URL}/admin/projects/pending`,
  PHOTOGRAPHERS: `${API_BASE_URL}/admin/photographers`,
  EDITORS: `${API_BASE_URL}/admin/editors`,
};
