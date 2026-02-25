import { z } from "zod";
import { DOCUMENT_ROLES } from "@/types/policy";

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
    "policy",
  ]),
  description: z.string().max(2000).optional(),
  global_prompt: z.string().max(10000).optional(),
  template_id: z.string().uuid().nullish(),
  project_id: z.string().uuid().nullish(),
  origin: z.enum(["created", "uploaded"]).optional(),
  // GRC policy fields
  policy_domain: z.string().max(100).optional(),
  batch_id: z.string().uuid().optional(),
  classification: z.string().max(50).optional(),
});

export const updateDocumentSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  global_prompt: z.string().max(10000).optional(),
  status: z.enum(["draft", "generating", "review", "complete", "active"]).optional(),
  doc_type: z.enum(["business_report", "prd", "book", "legal", "research", "custom", "policy"]).optional(),
  categories: z.array(z.enum(['policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general'])).optional(),
  sub_category: z.string().max(100).nullable().optional(),
  folder_id: z.string().uuid().nullable().optional(),
  sensitivity: z.enum(['public', 'internal', 'confidential', 'restricted']).optional(),
  retention_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  reference_id: z.string().max(100).nullable().optional(),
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
  tavily_api_key: z.string().optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

// Profile schemas
export const updateProfileSchema = z.object({
  display_name: z.string().min(2, "Display name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  job_title: z.string().max(200).nullable().optional(),
  phone_number: z.string().max(50).nullable().optional(),
  location: z.string().max(200).nullable().optional(),
  bio: z.string().max(2000).nullable().optional(),
});

// Admin profile update (can change department and org role)
export const adminUpdateProfileSchema = z.object({
  department_id: z.string().uuid().nullable().optional(),
  org_role: z.enum(["admin", "editor", "viewer"]).optional(),
});

// Organization settings schema
export const updateOrganizationSchema = z.object({
  name: z.string().min(1, "Name is required").max(200).optional(),
  industry: z.string().max(200).nullable().optional(),
  country: z.string().max(200).nullable().optional(),
  employee_count: z.string().max(50).nullable().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

// Member role update schema
export const updateMemberRoleSchema = z.object({
  role: z.enum(["admin", "editor", "viewer"]),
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

// Policy schemas
export const createPolicySchema = z.object({
  department_id: z.string().uuid(),
  domain: z.string().min(1).max(100),
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().max(5000).optional(),
  compliance_frameworks: z.array(z.string()).optional(),
  policy_profile: z.record(z.string(), z.any()).optional(),
  review_cycle_days: z.number().int().min(1).max(3650).optional(),
  reviewer_id: z.string().uuid().optional(),
});

export const updatePolicySchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional(),
  domain: z.string().min(1).max(100).optional(),
  compliance_frameworks: z.array(z.string()).optional(),
  policy_profile: z.record(z.string(), z.any()).optional(),
  review_cycle_days: z.number().int().min(1).max(3650).optional(),
  reviewer_id: z.string().uuid().nullable().optional(),
});

// Policy document schemas
export const addPolicyDocumentSchema = z.object({
  document_id: z.string().uuid().optional(),
  title: z.string().min(1).max(200).optional(),
  document_role: z.string().min(1).max(100).optional(),
  order_index: z.number().int().min(0).optional(),
  is_required: z.boolean().optional(),
});

export const updatePolicyDocumentSchema = z.object({
  document_role: z.string().min(1).max(100).optional(),
  order_index: z.number().int().min(0).optional(),
  is_required: z.boolean().optional(),
});

// Review schemas
export const createReviewSchema = z.object({
  reviewer_id: z.string().uuid(),
  review_type: z.enum(['initial', 'periodic', 'change_triggered', 'manual']).optional(),
  trigger_event_id: z.string().uuid().optional(),
});

export const updateReviewSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'approved', 'changes_requested', 'rejected']).optional(),
  summary: z.string().max(10000).optional(),
});

export const createReviewCommentSchema = z.object({
  document_id: z.string().uuid().optional(),
  section_id: z.string().uuid().optional(),
  content: z.string().min(1).max(10000),
});

// Change event schemas
export const createChangeEventSchema = z.object({
  event_type: z.enum(['regulatory_update', 'legal_change', 'industry_standard', 'internal_change', 'vendor_change', 'org_restructure']),
  title: z.string().min(1).max(500),
  summary: z.string().max(10000).optional(),
  details: z.string().max(50000).optional(),
  source_url: z.string().url().optional(),
  affected_domains: z.array(z.string()),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'informational']),
});

export const updateChangeEventSchema = z.object({
  status: z.enum(['new', 'acknowledged', 'in_progress', 'resolved', 'dismissed']).optional(),
});

export const updateChangeImpactSchema = z.object({
  action_taken: z.enum(['none', 'auto_updated', 'manual_update', 'dismissed', 'review_requested']),
});

// Change source schemas
export const createChangeSourceSchema = z.object({
  name: z.string().min(1).max(200),
  source_type: z.enum(['regulatory_feed', 'news_api', 'legal_database', 'internal', 'manual']),
  config: z.record(z.string(), z.any()).optional(),
  domains: z.array(z.string()),
  scan_frequency: z.enum(['hourly', 'daily', 'weekly', 'manual']).optional(),
});

export const updateChangeSourceSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  config: z.record(z.string(), z.any()).optional(),
  domains: z.array(z.string()).optional(),
  is_active: z.boolean().optional(),
  scan_frequency: z.enum(['hourly', 'daily', 'weekly', 'manual']).optional(),
});

// Department schemas
export const createDepartmentSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(2000).optional(),
  policy_domains: z.array(z.string()).optional(),
});

export const updateDepartmentSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  policy_domains: z.array(z.string()).optional(),
});

// Notification preference schema
export const updateNotificationPrefsSchema = z.object({
  preferences: z.array(z.object({
    notification_type: z.string(),
    in_app: z.boolean(),
    email: z.boolean(),
    email_frequency: z.enum(['immediate', 'daily_digest', 'weekly_digest']),
  })),
});

// Document folder schemas
export const createFolderSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  parent_id: z.string().uuid().nullable().optional(),
  category: z.enum(['policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general']).optional(),
  color: z.string().max(20).nullable().optional(),
});

export const updateFolderSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  parent_id: z.string().uuid().nullable().optional(),
  category: z.enum(['policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general']).optional(),
  color: z.string().max(20).nullable().optional(),
});

// Document category/metadata update schema
export const updateDocumentCategorySchema = z.object({
  categories: z.array(z.enum(['policy', 'contract', 'audit_report', 'questionnaire', 'vendor_assessment', 'general'])).optional(),
  sub_category: z.string().max(100).nullable().optional(),
  folder_id: z.string().uuid().nullable().optional(),
  sensitivity: z.enum(['public', 'internal', 'confidential', 'restricted']).optional(),
  retention_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  reference_id: z.string().max(100).nullable().optional(),
});

// Document version schemas
export const createDocumentVersionSchema2 = z.object({
  version_label: z.string().min(1).max(100),
  change_summary: z.string().max(5000).optional(),
});

export const publishDocumentVersionSchema = z.object({
  version_id: z.string().uuid(),
});

// Contract schemas
export const createContractSchema = z.object({
  contract_type: z.enum(['client', 'third_party', 'employee', 'contractor', 'nda', 'sla', 'dpa', 'other']),
  title: z.string().min(1, "Title is required").max(500),
  parties: z.array(z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    email: z.string().email().optional(),
    organization: z.string().optional(),
  })).min(1, "At least one party is required"),
  document_id: z.string().uuid().nullable().optional(),
  effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  expiration_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  auto_renew: z.boolean().optional(),
  renewal_notice_days: z.number().int().min(1).max(365).nullable().optional(),
  renewal_terms: z.string().max(5000).nullable().optional(),
  value_amount: z.number().min(0).nullable().optional(),
  value_currency: z.string().max(10).optional(),
  key_terms: z.record(z.string(), z.any()).optional(),
  department_id: z.string().uuid().nullable().optional(),
});

export const updateContractSchema = z.object({
  contract_type: z.enum(['client', 'third_party', 'employee', 'contractor', 'nda', 'sla', 'dpa', 'other']).optional(),
  title: z.string().min(1).max(500).optional(),
  status: z.enum(['draft', 'negotiation', 'pending_signature', 'active', 'expired', 'terminated', 'renewed']).optional(),
  parties: z.array(z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    email: z.string().email().optional(),
    organization: z.string().optional(),
  })).min(1).optional(),
  document_id: z.string().uuid().nullable().optional(),
  effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  expiration_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  auto_renew: z.boolean().optional(),
  renewal_notice_days: z.number().int().min(1).max(365).nullable().optional(),
  renewal_terms: z.string().max(5000).nullable().optional(),
  value_amount: z.number().min(0).nullable().optional(),
  value_currency: z.string().max(10).optional(),
  key_terms: z.record(z.string(), z.any()).optional(),
  department_id: z.string().uuid().nullable().optional(),
});

export const updateClauseSchema = z.object({
  status: z.enum(['original', 'proposed', 'accepted', 'rejected', 'counter_proposed']).optional(),
  proposed_text: z.string().max(50000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export const contractCompareSchema = z.object({
  compared_against_type: z.enum(['regulation', 'standard', 'policy', 'template']),
  compared_against_id: z.string().uuid().optional(),
  context: z.string().max(5000).optional(),
});

// Regulation schemas
export const createRegulationSchema = z.object({
  jurisdiction: z.string().min(1).max(200),
  jurisdiction_type: z.enum(['federal', 'state', 'international', 'industry']),
  name: z.string().min(1, "Name is required").max(500),
  short_code: z.string().min(1).max(50),
  version: z.string().max(100).nullable().optional(),
  effective_date: z.string().nullable().optional(),
  last_amended_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  summary: z.string().max(10000).nullable().optional(),
  full_text_url: z.string().url().nullable().optional(),
  source_authority: z.string().max(500).nullable().optional(),
  requirements: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    section_ref: z.string().optional(),
    keywords: z.array(z.string()).optional(),
  })).optional(),
  affected_domains: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const updateRegulationSchema = z.object({
  summary: z.string().max(10000).nullable().optional(),
  requirements: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    section_ref: z.string().optional(),
    keywords: z.array(z.string()).optional(),
  })).optional(),
  affected_domains: z.array(z.string()).optional(),
  last_amended_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date (YYYY-MM-DD)").nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

// Standard schemas
export const createStandardSchema = z.object({
  framework: z.string().min(1).max(200),
  version: z.string().min(1).max(100),
  name: z.string().min(1, "Name is required").max(500),
  short_code: z.string().min(1).max(50),
  issuing_body: z.string().max(500).nullable().optional(),
  summary: z.string().max(10000).nullable().optional(),
  full_text_url: z.string().url().nullable().optional(),
  controls: z.array(z.object({
    id: z.string(),
    family: z.string(),
    title: z.string(),
    description: z.string(),
    sub_controls: z.array(z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
    })).optional(),
  })).optional(),
  domains: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

export const updateStandardSchema = z.object({
  summary: z.string().max(10000).nullable().optional(),
  controls: z.array(z.object({
    id: z.string(),
    family: z.string(),
    title: z.string(),
    description: z.string(),
    sub_controls: z.array(z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
    })).optional(),
  })).optional(),
  domains: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

// Compliance mapping schemas
export const createComplianceMappingSchema = z.object({
  policy_id: z.string().uuid().nullable().optional(),
  document_id: z.string().uuid().nullable().optional(),
  standard_id: z.string().uuid().nullable().optional(),
  regulation_id: z.string().uuid().nullable().optional(),
  control_id: z.string().min(1).max(200),
  control_title: z.string().max(500).nullable().optional(),
  coverage_status: z.enum(['full', 'partial', 'none', 'not_applicable', 'compensating']).optional(),
  evidence_notes: z.string().max(10000).nullable().optional(),
  evidence_document_ids: z.array(z.string().uuid()).optional(),
}).refine(
  (data) => data.policy_id != null || data.document_id != null,
  { message: 'Either policy_id or document_id must be provided' }
);

export const updateComplianceMappingSchema = z.object({
  coverage_status: z.enum(['full', 'partial', 'none', 'not_applicable', 'compensating']).optional(),
  evidence_notes: z.string().max(10000).nullable().optional(),
  evidence_document_ids: z.array(z.string().uuid()).optional(),
});

export const bulkCreateComplianceMappingsSchema = z.object({
  mappings: z.array(
    z.object({
      policy_id: z.string().uuid().nullable().optional(),
      document_id: z.string().uuid().nullable().optional(),
      standard_id: z.string().uuid().nullable().optional(),
      regulation_id: z.string().uuid().nullable().optional(),
      control_id: z.string().min(1).max(200),
      control_title: z.string().max(500).nullable().optional(),
      coverage_status: z.enum(['full', 'partial', 'none', 'not_applicable', 'compensating']).optional(),
      evidence_notes: z.string().max(10000).nullable().optional(),
      evidence_document_ids: z.array(z.string().uuid()).optional(),
    })
  ).min(1).max(500),
});

export const createComplianceAssessmentSchema = z.object({
  framework: z.string().min(1).max(200),
  standard_id: z.string().uuid().nullable().optional(),
  assessment_type: z.enum(['automated', 'manual', 'hybrid']).optional(),
  notes: z.string().max(10000).nullable().optional(),
});

export const autoMapSchema = z.object({
  standard_id: z.string().uuid(),
  framework: z.string().min(1).max(200),
});

export const extractDocumentJsonSchema = z.object({
  extract_type: z.enum(['full', 'clauses', 'requirements', 'terms', 'obligations']).optional().default('full'),
});

// Type exports
export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

// Questionnaire schemas
export const createQuestionnaireSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  sender_name: z.string().max(200).optional(),
  due_date: z.string().optional(),
  source_type: z.enum(['csv', 'xlsx', 'manual']),
});

export const createQuestionnaireItemSchema = z.object({
  question: z.string().min(1, "Question is required").max(10000),
  category: z.string().max(200).optional(),
  order_index: z.number().int().min(0),
});

export const bulkCreateQuestionnaireItemsSchema = z.object({
  items: z.array(
    z.object({
      question: z.string().min(1).max(10000),
      category: z.string().max(200).optional(),
      order_index: z.number().int().min(0),
    })
  ).min(1).max(1000),
});

export const updateQuestionnaireItemSchema = z.object({
  answer: z.string().max(50000).optional(),
  status: z.enum(['unanswered', 'ai_draft', 'human_edited', 'approved', 'flagged']).optional(),
  notes: z.string().max(10000).optional(),
});

// GRC Process schemas
export const createGrcProcessSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().max(5000).optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual']),
  category: z.string().max(200).optional(),
  checklist_template: z.array(
    z.object({
      label: z.string().min(1).max(500),
      description: z.string().max(2000).optional(),
      required: z.boolean(),
    })
  ).min(1),
  owner_id: z.string().uuid().optional(),
});

export const updateGrcProcessSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual']).optional(),
  category: z.string().max(200).optional(),
  checklist_template: z.array(
    z.object({
      label: z.string().min(1).max(500),
      description: z.string().max(2000).optional(),
      required: z.boolean(),
    })
  ).optional(),
  owner_id: z.string().uuid().nullable().optional(),
});

export const createProcessRunSchema = z.object({
  process_id: z.string().uuid(),
  period_label: z.string().min(1).max(100),
  due_at: z.string(),
});

export const updateProcessRunSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'overdue', 'skipped']).optional(),
  checklist_state: z.array(
    z.object({
      label: z.string(),
      checked: z.boolean(),
      checked_by: z.string().optional(),
      checked_at: z.string().optional(),
      notes: z.string().optional(),
    })
  ).optional(),
  notes: z.string().max(10000).optional(),
});

// Vendor schemas
export const createVendorSchema = z.object({
  name: z.string().min(1, "Name is required").max(500),
  website_url: z.string().url().nullable().optional(),
  category: z.enum(['technology','cloud_infrastructure','saas','security','professional_services','financial','legal','hr','facilities','marketing','data_processing','other']).optional(),
  criticality: z.enum(['critical','high','medium','low']).optional(),
  status: z.enum(['active','under_review','approved','suspended','terminated']).optional(),
  primary_contact: z.object({
    name: z.string(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    title: z.string().optional(),
  }).optional(),
  contract_id: z.string().uuid().nullable().optional(),
  department_id: z.string().uuid().nullable().optional(),
  description: z.string().max(5000).optional(),
  tags: z.array(z.string()).optional(),
});

export const updateVendorSchema = z.object({
  name: z.string().min(1).max(500).optional(),
  website_url: z.string().url().nullable().optional(),
  category: z.enum(['technology','cloud_infrastructure','saas','security','professional_services','financial','legal','hr','facilities','marketing','data_processing','other']).optional(),
  criticality: z.enum(['critical','high','medium','low']).optional(),
  status: z.enum(['active','under_review','approved','suspended','terminated']).optional(),
  primary_contact: z.object({
    name: z.string(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    title: z.string().optional(),
  }).optional(),
  contract_id: z.string().uuid().nullable().optional(),
  department_id: z.string().uuid().nullable().optional(),
  description: z.string().max(5000).optional(),
  tags: z.array(z.string()).optional(),
  next_assessment_due: z.string().nullable().optional(),
});

export const createVendorAssessmentSchema = z.object({
  vendor_id: z.string().uuid(),
  assessment_type: z.enum(['initial','periodic','incident_triggered']).optional(),
  notes: z.string().max(10000).optional(),
  security_materials: z.array(z.object({
    name: z.string(),
    type: z.string(),
    url: z.string().url().optional(),
    verified: z.boolean(),
    notes: z.string().optional(),
  })).optional(),
});

export const updateVendorAssessmentSchema = z.object({
  status: z.enum(['pending','in_progress','completed','cancelled']).optional(),
  risk_score: z.number().min(0).max(100).optional(),
  risk_level: z.enum(['critical','high','medium','low','none']).optional(),
  findings: z.array(z.object({
    id: z.string(),
    category: z.string(),
    title: z.string(),
    description: z.string(),
    severity: z.enum(['critical','high','medium','low']),
    recommendation: z.string(),
  })).optional(),
  security_materials: z.array(z.object({
    name: z.string(),
    type: z.string(),
    url: z.string().url().optional(),
    verified: z.boolean(),
    notes: z.string().optional(),
  })).optional(),
  notes: z.string().max(10000).optional(),
});

// Risk schemas
export const createRiskSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
  description: z.string().max(10000).optional(),
  category: z.enum(['operational','compliance','security','financial','strategic','vendor','legal']).optional(),
  source_type: z.enum(['vendor_assessment','compliance_gap','change_event','contract_non_compliance','manual']).nullable().optional(),
  source_id: z.string().uuid().nullable().optional(),
  likelihood: z.number().int().min(1).max(5),
  impact: z.number().int().min(1).max(5),
  status: z.enum(['open','mitigating','accepted','transferred','closed']).optional(),
  mitigation_plan: z.string().max(10000).optional(),
  mitigation_status: z.enum(['not_started','in_progress','completed','not_applicable']).optional(),
  owner_id: z.string().uuid().optional(),
  due_date: z.string().optional(),
  review_date: z.string().optional(),
});

export const updateRiskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(10000).optional(),
  category: z.enum(['operational','compliance','security','financial','strategic','vendor','legal']).optional(),
  source_type: z.enum(['vendor_assessment','compliance_gap','change_event','contract_non_compliance','manual']).nullable().optional(),
  source_id: z.string().uuid().nullable().optional(),
  likelihood: z.number().int().min(1).max(5).optional(),
  impact: z.number().int().min(1).max(5).optional(),
  status: z.enum(['open','mitigating','accepted','transferred','closed']).optional(),
  mitigation_plan: z.string().max(10000).optional(),
  mitigation_status: z.enum(['not_started','in_progress','completed','not_applicable']).optional(),
  owner_id: z.string().uuid().nullable().optional(),
  due_date: z.string().nullable().optional(),
  review_date: z.string().nullable().optional(),
});

// Policy content generation schema
export const generatePolicyContentSchema = z.object({
  document_role: z.enum(DOCUMENT_ROLES).optional().default('policy-statement'),
});

// Validation request schemas
export const validateDocumentSchema = z.object({
  checks: z.array(z.string()).min(1, "At least one check must be specified"),
  sectionIds: z.array(z.string().uuid()).optional(),
  checkParams: z.record(z.string(), z.record(z.string(), z.string())).optional(),
});

export const saveValidationReportSchema = z.object({
  name: z.string().max(200).nullable().optional(),
  checks_run: z.array(z.string()).min(1),
  document_level: z.array(z.unknown()),
  per_section: z.array(z.unknown()),
  error_count: z.number().int().min(0),
  warning_count: z.number().int().min(0),
  passed_count: z.number().int().min(0),
  token_usage: z.object({
    promptTokens: z.number().int().min(0),
    completionTokens: z.number().int().min(0),
  }).nullable().optional(),
});

// AI inline action schema — supports both selection-based edits and free-form chat
export const aiInlineActionSchema = z.object({
  action: z.string().min(1, "Action is required"),
  selectedText: z.string().optional(),
  customInstruction: z.string().max(2000).optional(),
  message: z.string().max(4000).optional(),
  documentContext: z.string().optional(),
  documentId: z.string().optional(),
});

// Contract clause creation schema
export const createContractClauseSchema = z.object({
  clause_type: z.string().default("other"),
  original_text: z.string().default(""),
  proposed_text: z.string().nullable().optional(),
  status: z.enum(["original", "proposed", "accepted", "rejected", "counter_proposed"]).default("original"),
  risk_level: z.enum(["critical", "high", "medium", "low", "none"]).default("none"),
  notes: z.string().nullable().optional(),
});

// Contract redline request schema
export const contractRedlineSchema = z.object({
  policyIds: z.array(z.string().uuid()).optional(),
  concerns: z.string().max(5000).optional(),
});
