import { Inngest, EventSchemas } from 'inngest';

export type DocumentorEvents = {
  'document/plan.requested': {
    data: { documentId: string; jobId: string; orgId: string; userId: string };
  };
  'document/generate.requested': {
    data: { documentId: string; jobId: string; orgId: string; userId: string };
  };
  'document/chapter.process': {
    data: {
      documentId: string;
      jobId: string;
      chapterId: string;
      orgId: string;
      sectionIds: string[];
    };
  };
  'document/review.requested': {
    data: { documentId: string; jobId: string; orgId: string };
  };
  'document/template.extract': {
    data: {
      documentId: string;
      templateId: string;
      orgId: string;
      userId: string;
    };
  };
  'document/plan.completed': {
    data: { documentId: string; jobId: string; orgId: string };
  };
  'document/generation.completed': {
    data: {
      documentId: string;
      jobId: string;
      orgId: string;
      success: boolean;
    };
  };
  'document/job.cancelled': {
    data: { jobId: string; documentId: string; orgId: string };
  };
  'document/classify.requested': {
    data: { documentId: string; orgId: string; userId: string };
  };
  'contract/clauses.extract': {
    data: { contractId: string; orgId: string; userId: string };
  };
  'contract/compare.requested': {
    data: {
      contractId: string;
      orgId: string;
      userId: string;
      comparedAgainstType: string;
      comparedAgainstId?: string;
      context?: string;
    };
  };
  'contract/redline.requested': {
    data: {
      contractId: string;
      orgId: string;
      userId: string;
      policyIds?: string[];
      concerns?: string;
    };
  };
  'contract/expiration.check': {
    data: Record<string, never>;
  };
  'knowledgebase/regulations.sync': {
    data: Record<string, never>;
  };
  'knowledgebase/standards.sync': {
    data: Record<string, never>;
  };
  'knowledgebase/source.scan': {
    data: { sourceId: string; orgId: string };
  };
  'knowledgebase/suggest-updates': {
    data: { regulationUpdateId: string; orgIds: string[] };
  };
  'compliance/extract-json.requested': {
    data: { documentId: string; orgId: string; userId: string; extractType?: string };
  };
  'compliance/auto-map.requested': {
    data: { standardId: string; framework: string; orgId: string; userId: string };
  };
  'compliance/check.weekly': {
    data: Record<string, never>;
  };
  'questionnaire/ai-answer.requested': {
    data: { questionnaireId: string; orgId: string; userId: string };
  };
  'grc/process-overdue.check': {
    data: Record<string, never>;
  };
  'vendor/website-scan.requested': {
    data: { vendorId: string; assessmentId: string; orgId: string; userId: string };
  };
  'vendor/assessment-due.check': {
    data: Record<string, never>;
  };
  'risk/auto-create': {
    data: { orgId: string; sourceType: string; sourceId: string; title: string; description: string; category: string; suggestedLikelihood: number; suggestedImpact: number };
  };
  'risk/snapshot.monthly': {
    data: Record<string, never>;
  };
  'policy/content.generate': {
    data: { documentId: string; policyId: string; orgId: string; userId: string };
  };
};

export const inngest = new Inngest({
  id: 'documentor',
  schemas: new EventSchemas().fromRecord<DocumentorEvents>(),
});
