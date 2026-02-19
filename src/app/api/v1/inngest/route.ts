import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { planDocument } from '@/inngest/functions/plan-document';
import { generateDocument } from '@/inngest/functions/generate-document';
import { chapterLane } from '@/inngest/functions/chapter-lane';
import { reviewDocument } from '@/inngest/functions/review-document';
import { extractTemplate } from '@/inngest/functions/extract-template';
import { classifyDocument } from '@/inngest/functions/classify-document';
import { extractClauses } from '@/inngest/functions/extract-clauses';
import { compareContract } from '@/inngest/functions/compare-contract';
import { redlineContract } from '@/inngest/functions/redline-contract';
import { checkContractExpirations } from '@/inngest/functions/check-contract-expirations';
import { syncRegulations } from '@/inngest/functions/sync-regulations';
import { syncStandards } from '@/inngest/functions/sync-standards';
import { scanChangeSource } from '@/inngest/functions/scan-change-source';
import { suggestUpdates } from '@/inngest/functions/suggest-updates';
import { extractDocumentJson } from '@/inngest/functions/extract-document-json';
import { checkCompliance } from '@/inngest/functions/check-compliance';
import { autoMapCompliance } from '@/inngest/functions/auto-map-compliance';
import { answerQuestionnaire } from '@/inngest/functions/answer-questionnaire';
import { checkProcessOverdue } from '@/inngest/functions/check-process-overdue';
import { scanVendorWebsite } from '@/inngest/functions/scan-vendor-website';
import { checkVendorAssessments } from '@/inngest/functions/check-vendor-assessments';
import { autoCreateRisk } from '@/inngest/functions/auto-create-risk';
import { createRiskSnapshot } from '@/inngest/functions/create-risk-snapshot';
import { generatePolicyContent } from '@/inngest/functions/generate-policy-content';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    planDocument,
    generateDocument,
    chapterLane,
    reviewDocument,
    extractTemplate,
    classifyDocument,
    extractClauses,
    compareContract,
    redlineContract,
    checkContractExpirations,
    syncRegulations,
    syncStandards,
    scanChangeSource,
    suggestUpdates,
    extractDocumentJson,
    checkCompliance,
    autoMapCompliance,
    answerQuestionnaire,
    checkProcessOverdue,
    scanVendorWebsite,
    checkVendorAssessments,
    autoCreateRisk,
    createRiskSnapshot,
    generatePolicyContent,
  ],
  servePath: '/api/v1/inngest',
});
