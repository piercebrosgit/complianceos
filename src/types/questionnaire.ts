export type QuestionnaireSourceType = 'csv' | 'xlsx' | 'manual';

export type QuestionnaireStatus =
  | 'imported'
  | 'in_progress'
  | 'ai_review'
  | 'human_review'
  | 'submitted';

export type QuestionnaireItemStatus =
  | 'unanswered'
  | 'ai_draft'
  | 'human_edited'
  | 'approved'
  | 'flagged';

export interface SourceReference {
  document_id: string;
  section_id?: string;
  title: string;
  excerpt: string;
}

export interface Questionnaire {
  id: string;
  org_id: string;
  title: string;
  source_type: QuestionnaireSourceType;
  sender_name: string | null;
  due_date: string | null;
  status: QuestionnaireStatus;
  total_items: number;
  answered_items: number;
  ai_answered_items: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionnaireItem {
  id: string;
  questionnaire_id: string;
  order_index: number;
  category: string | null;
  question: string;
  answer: string | null;
  ai_suggested_answer: string | null;
  confidence: number | null;
  source_references: SourceReference[];
  status: QuestionnaireItemStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionnaireWithItems extends Questionnaire {
  items: QuestionnaireItem[];
}
