import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { planDocument } from '@/inngest/functions/plan-document';
import { generateDocument } from '@/inngest/functions/generate-document';
import { chapterLane } from '@/inngest/functions/chapter-lane';
import { reviewDocument } from '@/inngest/functions/review-document';
import { extractTemplate } from '@/inngest/functions/extract-template';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    planDocument,
    generateDocument,
    chapterLane,
    reviewDocument,
    extractTemplate,
  ],
  servePath: '/api/v1/inngest',
});
