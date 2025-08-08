// Typed payload we store in projects.intel

export type Extracted = {
  title?: string;
  client?: string;
  agency?: string;
  producer?: string;
  deliverables?: { type: string; count?: number; durationSec?: number }[];
  budgetRaw?: string;
  timelineRaw?: string;
  locations?: string[];
  notes?: string[];
  references?: { page: number; caption?: string }[];
};

export type Inferred = {
  genre: string[]; // e.g., ["Comedic","Documentary"]
  pacing: string[]; // e.g., ["Fast-paced","slow-motion"]
  audienceVibe: string[]; // e.g., ["families","parents","kids"]
  productionNotes: string[]; // e.g., ["practical-effects","natural-look"]
};

export type Signals = {
  fluidityScore: number; // 0..1 (moving fast, TBD)
  budgetCertainty: number; // 0..1 (hard caps/tables push up)
  timelineRigidity: number; // 0..1 (firm milestones push up)
  brandMentions: { name: string; domain?: string }[];
  styleKeywords: string[];
};

export type AssetsMeta = {
  posterPage: number; // chosen hero page (1-based)
  thumbnails: { page: number; url: string }[];
  palette: string[];
};

export type Evidence = {
  field: string;
  page?: number;
  block?: number;
  text?: string;
};

export type BriefIntel = {
  extracted: Extracted;
  inferred: Inferred;
  signals: Signals;
  assets: AssetsMeta;
  confidence: Record<string, number>;
  evidence: Evidence[];
};

export type RawDescriptor = {
  phrase: string;
  source: "email" | "deck";
  page?: number;
  score: number;
};

export type Tag = { id: number; name: string; category?: string };
export type TagSuggestion = {
  tagId: number;
  name: string;
  score: number;
  evidence?: Array<{ page?: number; text?: string }>;
};

export type TagMapResult = {
  mapped_tags: TagSuggestion[];
  canonicalTags: string[];
  rawTagInsights: string[];
};
