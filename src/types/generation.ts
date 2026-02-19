export type SectionRuntimeStatus =
  | 'planned'
  | 'queued'
  | 'running'
  | 'drafted'
  | 'validated'
  | 'failed';

export interface ContextPack {
  global: GlobalContext;
  chapter: ChapterContext;
  local: LocalContext;
  dso: DSOSummary;
}

export interface GlobalContext {
  facts: Array<{ key: string; value: string; data_type: string }>;
  glossary: Record<string, string>;
  globalPrompt: string;
}

export interface ChapterContext {
  intentCard: ChapterIntentCard;
  previousChapterSummaries?: Array<{ title: string; summary: string }>;
  fullOutline?: Array<{ title: string; depth: number; order: number; purpose: string }>;
  allocatedFacts?: Array<{ key: string; value: string }>;
  sectionsToWrite?: Array<{ title: string; depth: number; contract: SectionContract }>;
}

export interface ChapterIntentCard {
  chapterId: string;
  title: string;
  purpose: string;
  themes: string[];
  keyPoints: string[];
}

export interface LocalContext {
  sectionTitle: string;
  contract: SectionContract;
  skeleton: SectionSkeleton | null;
  previousSections: Array<{ title: string; content: string }>;
}

export interface SectionContract {
  purpose: string;
  required_terms?: string[];
  min_words?: number;
  max_words?: number;
  tone?: string;
  constraints?: string[];
}

export interface SectionSkeleton {
  headings: string[];
  bullet_points?: string[];
  key_topics?: string[];
}

export interface DSOSummary {
  glossary: Record<string, string>;
  entities: EntityMap;
  crossRefs: CrossRef[];
  styleFingerprint: StyleProfile;
  chapterSummaries: Record<number, string>;
  topicsCovered: string[];
  factUsage: Record<string, number[]>;
}

export interface EntityMap {
  [name: string]: {
    type: string;
    properties: Record<string, string>;
    firstOccurrence: string;
  };
}

export interface CrossRef {
  fromSection: string;
  toSection: string;
  reference: string;
}

export interface StyleProfile {
  tone: string;
  formality: number;
  technicalLevel: number;
  voice: string;
}

/** Shared default style profile — single source of truth for all generation modules. */
export const DEFAULT_STYLE_PROFILE: StyleProfile = {
  tone: 'professional',
  formality: 5,
  technicalLevel: 5,
  voice: 'active',
} as const;

export interface ChapterDraftResult {
  sections: Record<string, string>;
  chapter_summary: string;
}

export interface JobSpec {
  documentId: string;
  facts: Array<{ key: string; value: string }>;
  sources: Array<{ id: string; summary: string }>;
  settings: { model: string; maxRetries: number };
  frozenAt: string;
}

export interface JobProgress {
  totalSections: number;
  completedSections: number;
  currentSection?: string;
  chapters: Record<string, ChapterProgress>;
}

export interface ChapterProgress {
  chapterId: string;
  title: string;
  totalSections: number;
  completedSections: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

export interface ValidationResult {
  passed: boolean;
  checks: ValidationCheck[];
  continuityResult?: ContinuityCheckResult;
}

export interface ValidationCheck {
  name: string;
  passed: boolean;
  severity: 'error' | 'warning' | 'info';
  message: string;
  details?: unknown;
}

export interface ContinuityCheckResult {
  passed: boolean;
  issues: ContinuityIssue[];
}

export interface ContinuityIssue {
  type:
    | 'contradiction'
    | 'forgotten_context'
    | 'terminology_drift'
    | 'tone_shift'
    | 'factual_error';
  severity: 'error' | 'warning';
  description: string;
  suggestion: string;
}

export interface ReviewFixPlan {
  fixes: RegenOp[];
  summary: string;
}

export interface RegenOp {
  sectionId: string;
  instruction: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
}
