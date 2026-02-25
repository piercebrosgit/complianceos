export type { Database } from '@/lib/supabase/database.types';
import type { Database } from '@/lib/supabase/database.types';

// Convenience type aliases
export type Organization = Database['public']['Tables']['organizations']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type OrgMember = Database['public']['Tables']['org_members']['Row'];
export type UserSettings = Database['public']['Tables']['user_settings']['Row'];
export type Project = Database['public']['Tables']['projects']['Row'];
export type Document = Database['public']['Tables']['documents']['Row'];
export type DocumentSection = Database['public']['Tables']['document_sections']['Row'];
export type SectionVersion = Database['public']['Tables']['section_versions']['Row'];
export type DocumentVersion = Database['public']['Tables']['document_versions']['Row'];
export type DocumentFact = Database['public']['Tables']['document_facts']['Row'];
export type DocumentStateObject = Database['public']['Tables']['document_state_objects']['Row'];
export type SourceDocument = Database['public']['Tables']['source_documents']['Row'];
export type SourceChunk = Database['public']['Tables']['source_chunks']['Row'];
export type Template = Database['public']['Tables']['templates']['Row'];
export type TemplateSection = Database['public']['Tables']['template_sections']['Row'];
export type Job = Database['public']['Tables']['jobs']['Row'];
export type JobStep = Database['public']['Tables']['job_steps']['Row'];
export type DocumentLock = Database['public']['Tables']['document_locks']['Row'];
export type TrustedSource = Database['public']['Tables']['trusted_sources']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];
export type DashboardWidgetConfig = Database['public']['Tables']['dashboard_widget_configs']['Row'];
export type UsageLog = Database['public']['Tables']['usage_logs']['Row'];
export type Invitation = Database['public']['Tables']['invitations']['Row'];
export type AppAdmin = Database['public']['Tables']['app_admins']['Row'];
export type ValidationReportRow = Database['public']['Tables']['validation_reports']['Row'];

// Enum types
export type OrgTier = 'free' | 'pro' | 'enterprise';
export type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer';
export type ThemePreference = 'light' | 'dark' | 'system';
export type Density = 'comfortable' | 'compact';
export type DocType = 'policy' | 'compliance' | 'risk' | 'contract' | 'vendor' | 'report' | 'questionnaire' | 'process' | 'general';
export type DocumentStatus = 'draft' | 'generating' | 'review' | 'complete' | 'active';
export type SectionRuntimeStatus = 'planned' | 'queued' | 'running' | 'drafted' | 'validated' | 'failed';
export type EditSource = 'ai' | 'manual' | 'import';
export type SourceDocStatus = 'uploading' | 'processing' | 'ready' | 'error';
export type JobKind = 'plan' | 'generate' | 'regenerate' | 'review' | 'extract_template';
export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type StepStatus = 'pending' | 'running' | 'completed' | 'failed';
export type LockMode = 'generation' | 'editing';
export type DocumentOrigin = 'created' | 'uploaded';
