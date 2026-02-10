export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// Document CRUD
export interface CreateDocumentRequest {
  title: string;
  doc_type: string;
  description?: string;
  global_prompt?: string;
  template_id?: string;
  project_id?: string;
}

export interface UpdateDocumentRequest {
  title?: string;
  description?: string;
  global_prompt?: string;
  status?: string;
}

// Project CRUD
export interface CreateProjectRequest {
  name: string;
  description?: string;
}

// Job management
export interface StartJobRequest {
  document_id: string;
  kind: 'plan' | 'generate' | 'regenerate' | 'review' | 'extract_template';
}

export interface CancelJobRequest {
  job_id: string;
}

// Source management
export interface AddUrlSourceRequest {
  url: string;
  document_id?: string;
  project_id?: string;
}

export interface AddNoteSourceRequest {
  title: string;
  content: string;
  document_id?: string;
  project_id?: string;
}

// Facts
export interface CreateFactRequest {
  key: string;
  value: string;
  data_type: string;
  confidence?: number;
  expose_value_to_model?: boolean;
  source?: string;
}

// Sections
export interface CreateSectionRequest {
  title: string;
  depth: number;
  order_index: number;
  parent_section_id?: string;
  chapter_id?: string;
  contract?: Record<string, unknown>;
  skeleton?: Record<string, unknown>;
}

export interface UpdateSectionRequest {
  title?: string;
  order_index?: number;
  contract?: Record<string, unknown>;
  skeleton?: Record<string, unknown>;
}

export interface ReorderSectionsRequest {
  sections: Array<{ id: string; order_index: number; parent_section_id?: string | null }>;
}

// User settings
export interface UpdateUserSettingsRequest {
  theme?: 'light' | 'dark' | 'system';
  density?: 'comfortable' | 'compact';
  gemini_api_key?: string;
  tavily_api_key?: string;
  preferences?: Record<string, unknown>;
}

// Trusted sources
export interface CreateTrustedSourceRequest {
  domain: string;
  name: string;
  category: string;
  reliability_score: number;
}

// Export
export interface ExportRequest {
  document_id: string;
  format: 'markdown' | 'pdf' | 'docx';
}

// Inline AI
export interface InlineAIRequest {
  document_id: string;
  section_id: string;
  selected_text: string;
  action: 'rewrite' | 'expand' | 'shorten' | 'fix_grammar' | 'change_tone' | 'custom';
  instruction?: string;
}

export interface InlineAIResponse {
  original: string;
  suggested: string;
}

// Research
export interface ResearchRequest {
  query: string;
  document_id: string;
  max_results?: number;
}

export interface ResearchResponse {
  results: Array<{
    url: string;
    title: string;
    content: string;
    score: number;
    domain: string;
    reliability: number;
  }>;
}
