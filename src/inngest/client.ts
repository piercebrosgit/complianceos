import { Inngest } from 'inngest';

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
};

export const inngest = new Inngest({
  id: 'documentor',
});
