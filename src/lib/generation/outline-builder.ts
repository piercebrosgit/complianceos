import {
  DEFAULT_TEMPLATES,
  type DefaultTemplate,
} from '@/lib/constants/default-templates';
import { QUESTION_BANKS } from '@/lib/constants/question-banks';

export interface PopulatedOutlineSection {
  title: string;
  depth: number;
  order: number;
  contract: {
    purpose: string;
    required_terms?: string[];
    min_words?: number;
    max_words?: number;
  };
}

export interface PopulatedOutline {
  title: string;
  sections: PopulatedOutlineSection[];
  facts: Array<{ key: string; value: string; data_type: string; confidence: number }>;
  factAssignments: Record<number, string[]>;
}

/**
 * Deterministically builds an outline from a template and QA answers.
 * Zero AI calls — just template lookup, fact extraction, and word count scaling.
 */
export function buildOutlineFromTemplate(
  docType: string,
  templateId: string | null,
  qaAnswers: Record<string, string | string[]>,
  globalPrompt: string
): PopulatedOutline {
  // 1. Resolve template
  const template = resolveTemplate(docType, templateId);
  if (!template) {
    return {
      title: generateTitle(docType, qaAnswers),
      sections: [
        {
          title: 'Introduction',
          depth: 0,
          order: 0,
          contract: { purpose: 'Introduce the document topic', min_words: 200, max_words: 500 },
        },
        {
          title: 'Main Content',
          depth: 0,
          order: 1,
          contract: { purpose: 'Core document content', min_words: 500, max_words: 2000 },
        },
        {
          title: 'Conclusion',
          depth: 0,
          order: 2,
          contract: { purpose: 'Summarize key points', min_words: 200, max_words: 500 },
        },
      ],
      facts: [],
      factAssignments: {},
    };
  }

  // 2. Copy template sections
  const sections: PopulatedOutlineSection[] = template.sections.map((s) => ({
    title: s.title,
    depth: s.depth,
    order: s.order,
    contract: { ...s.contract },
  }));

  // 3. Extract facts from QA answers
  const facts = extractFacts(docType, qaAnswers);

  // 4. Build fact assignments using question mapping
  const factAssignments = buildFactAssignments(docType, qaAnswers, sections);

  // 5. Scale word counts based on length answer
  const lengthAnswer = qaAnswers['length'] as string | undefined;
  if (lengthAnswer) {
    const scale = getLengthScaleFactor(lengthAnswer);
    for (const section of sections) {
      if (section.contract.min_words) {
        section.contract.min_words = Math.round(section.contract.min_words * scale);
      }
      if (section.contract.max_words) {
        section.contract.max_words = Math.round(section.contract.max_words * scale);
      }
    }
  }

  // 6. Generate title
  const title = generateTitle(docType, qaAnswers);

  return { title, sections, facts, factAssignments };
}

function resolveTemplate(docType: string, templateId: string | null): DefaultTemplate | null {
  if (templateId) {
    const found = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (found) return found;
  }
  // Fall back to default template for this doc type
  return DEFAULT_TEMPLATES.find((t) => t.doc_type === docType) ?? null;
}

function extractFacts(
  docType: string,
  qaAnswers: Record<string, string | string[]>
): Array<{ key: string; value: string; data_type: string; confidence: number }> {
  const facts: Array<{ key: string; value: string; data_type: string; confidence: number }> = [];

  for (const [questionId, answer] of Object.entries(qaAnswers)) {
    const value = Array.isArray(answer) ? answer.join(', ') : answer;
    if (!value.trim()) continue;

    // Determine data type based on content
    let dataType = 'text';
    if (/^\d+(\.\d+)?$/.test(value.trim())) dataType = 'number';
    else if (/^\d{4}[-/]\d{2}[-/]\d{2}/.test(value.trim())) dataType = 'date';

    facts.push({
      key: questionId,
      value: value.trim(),
      data_type: dataType,
      confidence: 1.0,
    });
  }

  return facts;
}

function buildFactAssignments(
  docType: string,
  qaAnswers: Record<string, string | string[]>,
  sections: PopulatedOutlineSection[]
): Record<number, string[]> {
  const assignments: Record<number, string[]> = {};
  const questions = QUESTION_BANKS[docType] ?? [];

  for (const question of questions) {
    const answer = qaAnswers[question.id];
    if (!answer || (typeof answer === 'string' && !answer.trim())) continue;
    if (!question.mapping || question.mapping.length === 0) continue;

    // Find sections that match the mapping
    for (const sectionTitle of question.mapping) {
      const section = sections.find(
        (s) => s.title.toLowerCase() === sectionTitle.toLowerCase()
      );
      if (section) {
        if (!assignments[section.order]) {
          assignments[section.order] = [];
        }
        if (!assignments[section.order].includes(question.id)) {
          assignments[section.order].push(question.id);
        }
      }
    }
  }

  return assignments;
}

function getLengthScaleFactor(lengthAnswer: string): number {
  const lower = lengthAnswer.toLowerCase();
  if (lower.includes('short')) return 0.6;
  if (lower.includes('comprehensive') || lower.includes('very long') || lower.includes('thesis')) return 1.8;
  if (lower.includes('long')) return 1.4;
  return 1.0; // medium is the default scale
}

const DOC_TYPE_LABELS: Record<string, string> = {
  policy: 'Policy',
  compliance: 'Compliance Assessment',
  risk: 'Risk Assessment',
  contract: 'Agreement',
  vendor: 'Vendor Assessment',
  report: 'Report',
  questionnaire: 'Questionnaire',
  process: 'Standard Operating Procedure',
  general: 'Document',
};

function generateTitle(
  docType: string,
  qaAnswers: Record<string, string | string[]>
): string {
  const label = DOC_TYPE_LABELS[docType] ?? 'Document';
  const orgName = qaAnswers['org_name'] as string | undefined;

  // Try to generate a title from the most relevant answers
  const titleAnswer = qaAnswers['title'] as string | undefined;
  if (titleAnswer?.trim()) return titleAnswer.trim();

  const purpose = qaAnswers['purpose'] as string | undefined;
  if (purpose?.trim()) {
    const truncated = purpose.trim().substring(0, 80);
    if (truncated.includes(' ')) return truncated;
  }

  // Vendor-specific: use vendor name
  const vendorName = qaAnswers['vendor_name'] as string | undefined;
  if (vendorName?.trim() && (docType === 'vendor')) {
    return `${vendorName.trim()} — Vendor Assessment`;
  }

  // Contract-specific: use parties
  const parties = qaAnswers['parties'] as string | undefined;
  if (parties?.trim() && docType === 'contract') {
    const truncated = parties.trim().substring(0, 60);
    return `${truncated} — ${label}`;
  }

  // Framework-specific for compliance/questionnaire
  const framework = (qaAnswers['framework'] ?? qaAnswers['questionnaire_framework']) as string | undefined;
  if (framework?.trim() && (docType === 'compliance' || docType === 'questionnaire')) {
    return `${framework.trim()} ${label}`;
  }

  // Org name + doc type label
  if (orgName?.trim()) {
    return `${orgName.trim()} ${label}`;
  }

  const audience = qaAnswers['audience'] as string | undefined;
  const scope = qaAnswers['scope'] as string | undefined;
  if (audience && scope) {
    return `${label} — ${scope}`;
  }

  return `Untitled ${label}`;
}
