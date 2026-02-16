import { z } from "zod";

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  display_name: z
    .string()
    .min(2, "Display name must be at least 2 characters")
    .max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

// Project schemas
export const createProjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(2000).optional(),
});

// Document schemas
export const createDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  doc_type: z.enum([
    "business_report",
    "prd",
    "book",
    "legal",
    "research",
    "custom",
  ]),
  description: z.string().max(2000).optional(),
  global_prompt: z.string().max(10000).optional(),
  template_id: z.string().uuid().nullish(),
  project_id: z.string().uuid().nullish(),
  origin: z.enum(["created", "uploaded"]).optional(),
});

export const updateDocumentSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  global_prompt: z.string().max(10000).optional(),
  status: z.enum(["draft", "generating", "review", "complete"]).optional(),
});

// Section schemas
export const sectionContractSchema = z.object({
  purpose: z.string().min(1, "Purpose is required"),
  required_terms: z.array(z.string()).optional(),
  min_words: z.number().int().positive().optional(),
  max_words: z.number().int().positive().optional(),
  tone: z.string().optional(),
  constraints: z.array(z.string()).optional(),
});

export const sectionSkeletonSchema = z.object({
  headings: z.array(z.string()),
  bullet_points: z.array(z.string()).optional(),
  key_topics: z.array(z.string()).optional(),
});

export const createSectionSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  depth: z.number().int().min(0).max(6),
  order_index: z.number().int().min(0),
  parent_section_id: z.string().uuid().nullable().optional(),
  chapter_id: z.string().uuid().nullable().optional(),
  contract: sectionContractSchema.optional(),
  skeleton: sectionSkeletonSchema.optional(),
});

export const updateSectionSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  order_index: z.number().int().min(0).optional(),
  contract: sectionContractSchema.optional(),
  skeleton: sectionSkeletonSchema.optional(),
});

export const reorderSectionsSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string().uuid(),
      order_index: z.number().int().min(0),
      parent_section_id: z.string().uuid().nullable().optional(),
    })
  ),
});

// Fact schemas
export const createFactSchema = z.object({
  key: z.string().min(1, "Key is required").max(200),
  value: z.string().min(1, "Value is required"),
  data_type: z.string().min(1).max(50),
  confidence: z.number().min(0).max(1).optional().default(1),
  expose_value_to_model: z.boolean().optional().default(true),
  source: z.string().optional(),
});

export const updateFactSchema = z.object({
  value: z.string().min(1).optional(),
  data_type: z.string().min(1).max(50).optional(),
  confidence: z.number().min(0).max(1).optional(),
  expose_value_to_model: z.boolean().optional(),
  source: z.string().optional(),
});

// Job schemas
export const startJobSchema = z.object({
  document_id: z.string().uuid(),
  kind: z.enum([
    "plan",
    "generate",
    "regenerate",
    "review",
    "extract_template",
  ]),
});

// Source schemas
export const addUrlSourceSchema = z.object({
  url: z.string().url("Invalid URL"),
  document_id: z.string().uuid().optional(),
  project_id: z.string().uuid().optional(),
});

export const addNoteSourceSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  content: z.string().min(1, "Content is required").max(100000),
  document_id: z.string().uuid().optional(),
  project_id: z.string().uuid().optional(),
});

// User settings schemas
export const userSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  density: z.enum(["comfortable", "compact"]).optional(),
  gemini_api_key: z.string().optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

// Trusted source schemas
export const trustedSourceSchema = z.object({
  domain: z.string().min(1, "Domain is required").max(500),
  name: z.string().min(1, "Name is required").max(200),
  category: z.string().min(1, "Category is required").max(100),
  reliability_score: z.number().min(0).max(1),
});

// QA answer schema
export const qaAnswerSchema = z.object({
  question_id: z.string(),
  answer: z.union([z.string(), z.array(z.string())]),
});

// Export schema
export const exportSchema = z.object({
  document_id: z.string().uuid(),
  format: z.enum(["markdown", "pdf", "docx"]),
});

// Inline AI schema
export const inlineAISchema = z.object({
  document_id: z.string().uuid(),
  section_id: z.string().uuid(),
  selected_text: z.string().min(1),
  action: z.enum([
    "rewrite",
    "expand",
    "shorten",
    "fix_grammar",
    "change_tone",
    "custom",
  ]),
  instruction: z.string().optional(),
});

// Section version schema
export const createSectionVersionSchema = z.object({
  content: z.string(),
  content_html: z.string().optional(),
  edit_source: z.enum(['manual', 'ai']).default('manual'),
});

// Bulk save schema
export const bulkSaveSchema = z.object({
  sections: z.array(
    z.object({
      sectionId: z.string().uuid(),
      content: z.string(),
      contentHtml: z.string().optional(),
    })
  ).min(1),
  editSource: z.enum(['manual', 'ai']).default('manual'),
});

// Template schema
export const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  doc_type: z.enum([
    "business_report",
    "prd",
    "book",
    "legal",
    "research",
    "custom",
  ]),
  style_profile: z.record(z.string(), z.unknown()).optional(),
});

// Invitation schema
export const invitationSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "editor", "viewer"]),
});

// Widget config schema
export const widgetConfigSchema = z.object({
  widgets: z.array(
    z.object({
      id: z.string(),
      type: z.enum([
        "recent_docs",
        "activity_feed",
        "quick_create",
        "usage_stats",
        "editor_shortcut",
        "validator_shortcut",
      ]),
      position: z.object({
        x: z.number(),
        y: z.number(),
        w: z.number(),
        h: z.number(),
      }),
      visible: z.boolean(),
    })
  ),
});

// Type exports
export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type CreateFactInput = z.infer<typeof createFactSchema>;
export type StartJobInput = z.infer<typeof startJobSchema>;
export type UserSettingsInput = z.infer<typeof userSettingsSchema>;
export type TrustedSourceInput = z.infer<typeof trustedSourceSchema>;
export type ExportInput = z.infer<typeof exportSchema>;
export type InlineAIInput = z.infer<typeof inlineAISchema>;
export type CreateSectionVersionInput = z.infer<typeof createSectionVersionSchema>;
export type BulkSaveInput = z.infer<typeof bulkSaveSchema>;
