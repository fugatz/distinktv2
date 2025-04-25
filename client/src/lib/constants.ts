export const API_BASE_URL = '/api';

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  DIRECTORS: '/directors',
  DIRECTOR_PROFILE: (id: string | number) => `/directors/${id}`,
  HOW_IT_WORKS: '/how-it-works',
};

export const API_ROUTES = {
  LOGIN: `${API_BASE_URL}/auth/login`,
  REGISTER: `${API_BASE_URL}/auth/register`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  CURRENT_USER: `${API_BASE_URL}/auth/me`,
  DIRECTORS: `${API_BASE_URL}/directors`,
  DIRECTOR: (id: string | number) => `${API_BASE_URL}/directors/${id}`,
  PROJECTS: `${API_BASE_URL}/projects`,
  PROJECT: (id: string | number) => `${API_BASE_URL}/projects/${id}`,
  SHORTLIST: (projectId: string | number) => `${API_BASE_URL}/projects/${projectId}/shortlist`,
  TAGS: `${API_BASE_URL}/tags`,
};

export const INDUSTRY_OPTIONS = [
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
];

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

export const EXPERIENCE_LEVELS = [
  { id: "emerging", label: "Emerging Talent" },
  { id: "established", label: "Established" },
  { id: "award-winning", label: "Award-Winning" },
  { id: "any", label: "Any Level" },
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
  matching: "Director Matching",
  shortlisting: "Shortlisting",
  selection: "Director Selection",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PROJECT_STATUS_COLORS = {
  draft: "gray",
  matching: "amber",
  shortlisting: "indigo",
  selection: "blue",
  completed: "emerald",
  cancelled: "red",
};
