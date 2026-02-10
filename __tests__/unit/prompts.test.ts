import { describe, it, expect } from 'vitest';
import { buildPlannerPrompt, PLANNER_SYSTEM_PROMPT } from '@/lib/ai/prompts/planner';
import { buildDrafterPrompt, DRAFTER_SYSTEM_PROMPT } from '@/lib/ai/prompts/drafter';
import { buildContinuityPrompt, CONTINUITY_SYSTEM_PROMPT } from '@/lib/ai/prompts/continuity';

describe('PLANNER_SYSTEM_PROMPT', () => {
  it('contains expected instructions', () => {
    expect(PLANNER_SYSTEM_PROMPT).toContain('document planning');
    expect(PLANNER_SYSTEM_PROMPT).toContain('facts');
    expect(PLANNER_SYSTEM_PROMPT).toContain('outline');
    expect(PLANNER_SYSTEM_PROMPT).toContain('JSON');
  });
});

describe('buildPlannerPrompt', () => {
  it('includes document type and title', () => {
    const result = buildPlannerPrompt({
      docType: 'business_report',
      title: 'Q3 Report',
      description: '',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: [],
    });

    expect(result).toContain('Document Type: business_report');
    expect(result).toContain('Title: Q3 Report');
  });

  it('includes description when provided', () => {
    const result = buildPlannerPrompt({
      docType: 'prd',
      title: 'PRD',
      description: 'Product requirements document for widget X',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: [],
    });

    expect(result).toContain('Description: Product requirements document for widget X');
  });

  it('includes global prompt when provided', () => {
    const result = buildPlannerPrompt({
      docType: 'book',
      title: 'My Book',
      description: '',
      globalPrompt: 'Write in a casual tone',
      qaAnswers: {},
      contextSummaries: [],
    });

    expect(result).toContain('Global Instructions: Write in a casual tone');
  });

  it('includes QA answers', () => {
    const result = buildPlannerPrompt({
      docType: 'research',
      title: 'Research Paper',
      description: '',
      globalPrompt: '',
      qaAnswers: {
        target_audience: 'Engineers',
        scope: 'Cloud computing trends',
      },
      contextSummaries: [],
    });

    expect(result).toContain('Q&A Answers');
    expect(result).toContain('target_audience: Engineers');
    expect(result).toContain('scope: Cloud computing trends');
  });

  it('includes context summaries', () => {
    const result = buildPlannerPrompt({
      docType: 'legal',
      title: 'Contract',
      description: '',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: ['Summary of uploaded document 1', 'Summary of uploaded document 2'],
    });

    expect(result).toContain('Context Sources');
    expect(result).toContain('[Source 1] Summary of uploaded document 1');
    expect(result).toContain('[Source 2] Summary of uploaded document 2');
  });

  it('includes template outline when provided', () => {
    const result = buildPlannerPrompt({
      docType: 'prd',
      title: 'PRD',
      description: '',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: [],
      templateOutline: '1. Introduction\n  2. Requirements\n  3. Timeline',
    });

    expect(result).toContain('Template Outline');
    expect(result).toContain('1. Introduction');
  });

  it('omits empty sections', () => {
    const result = buildPlannerPrompt({
      docType: 'custom',
      title: 'Test',
      description: '',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: [],
    });

    expect(result).not.toContain('Description:');
    expect(result).not.toContain('Global Instructions:');
    expect(result).not.toContain('Q&A Answers');
    expect(result).not.toContain('Context Sources');
    expect(result).not.toContain('Template Outline');
  });

  it('includes JSON schema instructions', () => {
    const result = buildPlannerPrompt({
      docType: 'book',
      title: 'Test',
      description: '',
      globalPrompt: '',
      qaAnswers: {},
      contextSummaries: [],
    });

    expect(result).toContain('"facts"');
    expect(result).toContain('"sections"');
    expect(result).toContain('"chapterIntentCards"');
  });
});

describe('DRAFTER_SYSTEM_PROMPT', () => {
  it('contains expected rules', () => {
    expect(DRAFTER_SYSTEM_PROMPT).toContain('section writer');
    expect(DRAFTER_SYSTEM_PROMPT).toContain('required_terms');
    expect(DRAFTER_SYSTEM_PROMPT).toContain('{{FACT:key}}');
    expect(DRAFTER_SYSTEM_PROMPT).toContain('[ID:ChunkIndex]');
    expect(DRAFTER_SYSTEM_PROMPT).toContain('Markdown');
  });
});

describe('buildDrafterPrompt', () => {
  it('includes section title and contract', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Market Analysis',
      contract: { purpose: 'Analyze the target market' },
      facts: [],
      glossary: {},
      previousSections: [],
      researchResults: [],
    });

    expect(result).toContain('Section to Write: Market Analysis');
    expect(result).toContain('Purpose: Analyze the target market');
  });

  it('includes required terms from contract', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Tech Overview',
      contract: { purpose: 'Overview', required_terms: ['API', 'microservices', 'cloud'] },
      facts: [],
      glossary: {},
      previousSections: [],
      researchResults: [],
    });

    expect(result).toContain('Required Terms: API, microservices, cloud');
  });

  it('includes word count limits', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Summary',
      contract: { purpose: 'Summary', min_words: 200, max_words: 500 },
      facts: [],
      glossary: {},
      previousSections: [],
      researchResults: [],
    });

    expect(result).toContain('Minimum Words: 200');
    expect(result).toContain('Maximum Words: 500');
  });

  it('includes facts with token syntax', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Intro',
      contract: { purpose: 'Introduction' },
      facts: [
        { key: 'company_name', value: 'Acme Corp' },
        { key: 'year_founded', value: '2020' },
      ],
      glossary: {},
      previousSections: [],
      researchResults: [],
    });

    expect(result).toContain('{{FACT:company_name}} = Acme Corp');
    expect(result).toContain('{{FACT:year_founded}} = 2020');
  });

  it('includes glossary entries', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Glossary Section',
      contract: { purpose: 'Define terms' },
      facts: [],
      glossary: { API: 'Application Programming Interface', SDK: 'Software Development Kit' },
      previousSections: [],
      researchResults: [],
    });

    expect(result).toContain('**API**: Application Programming Interface');
    expect(result).toContain('**SDK**: Software Development Kit');
  });

  it('includes previous sections for continuity', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Section 3',
      contract: { purpose: 'Continue the narrative' },
      facts: [],
      glossary: {},
      previousSections: [
        { title: 'Section 1', content: 'Content of section 1...' },
        { title: 'Section 2', content: 'Content of section 2...' },
      ],
      researchResults: [],
    });

    expect(result).toContain('Previous Sections');
    expect(result).toContain('Section 1');
    expect(result).toContain('Section 2');
  });

  it('includes research results', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Research',
      contract: { purpose: 'Present findings' },
      facts: [],
      glossary: {},
      previousSections: [],
      researchResults: [
        { url: 'https://example.com', title: 'Study on AI', content: 'AI is transforming...', score: 0.9 },
      ],
    });

    expect(result).toContain('Research Results');
    expect(result).toContain('[Source 1] Study on AI');
    expect(result).toContain('https://example.com');
  });

  it('includes chapter intent card', () => {
    const result = buildDrafterPrompt({
      sectionTitle: 'Section',
      contract: { purpose: 'Test' },
      facts: [],
      glossary: {},
      previousSections: [],
      researchResults: [],
      chapterIntentCard: { title: 'Chapter 1', purpose: 'Set the stage', themes: ['innovation', 'growth'] },
    });

    expect(result).toContain('Chapter Context');
    expect(result).toContain('Chapter: Chapter 1');
    expect(result).toContain('innovation, growth');
  });
});

describe('CONTINUITY_SYSTEM_PROMPT', () => {
  it('contains expected check types', () => {
    expect(CONTINUITY_SYSTEM_PROMPT).toContain('CONTRADICTIONS');
    expect(CONTINUITY_SYSTEM_PROMPT).toContain('FORGOTTEN CONTEXT');
    expect(CONTINUITY_SYSTEM_PROMPT).toContain('TERMINOLOGY DRIFT');
    expect(CONTINUITY_SYSTEM_PROMPT).toContain('TONE SHIFT');
    expect(CONTINUITY_SYSTEM_PROMPT).toContain('FACTUAL ERRORS');
  });
});

describe('buildContinuityPrompt', () => {
  it('includes section title and content', () => {
    const result = buildContinuityPrompt({
      sectionTitle: 'Chapter 2',
      sectionContent: 'This chapter discusses advanced topics.',
      glossary: {},
      entities: {},
      crossReferences: [],
      styleProfile: {},
      facts: [],
      researchSummary: '',
    });

    expect(result).toContain('New Section: Chapter 2');
    expect(result).toContain('This chapter discusses advanced topics.');
  });

  it('includes glossary entries', () => {
    const result = buildContinuityPrompt({
      sectionTitle: 'Test',
      sectionContent: 'Content',
      glossary: { API: 'Application Programming Interface' },
      entities: {},
      crossReferences: [],
      styleProfile: {},
      facts: [],
      researchSummary: '',
    });

    expect(result).toContain('**API**: Application Programming Interface');
  });

  it('includes entities', () => {
    const result = buildContinuityPrompt({
      sectionTitle: 'Test',
      sectionContent: 'Content',
      glossary: {},
      entities: { 'Acme Corp': { type: 'organization', properties: { founded: '2020' } } },
      crossReferences: [],
      styleProfile: {},
      facts: [],
      researchSummary: '',
    });

    expect(result).toContain('**Acme Corp** (organization)');
  });

  it('includes cross references', () => {
    const result = buildContinuityPrompt({
      sectionTitle: 'Test',
      sectionContent: 'Content',
      glossary: {},
      entities: {},
      crossReferences: [{ fromSection: 'Intro', toSection: 'Chapter 1', reference: 'as discussed' }],
      styleProfile: {},
      facts: [],
      researchSummary: '',
    });

    expect(result).toContain('Intro -> Chapter 1');
  });

  it('includes facts and research', () => {
    const result = buildContinuityPrompt({
      sectionTitle: 'Test',
      sectionContent: 'Content',
      glossary: {},
      entities: {},
      crossReferences: [],
      styleProfile: { tone: 'formal', formality: 8 },
      facts: [{ key: 'company', value: 'Acme' }],
      researchSummary: 'Research shows 85% adoption rate.',
    });

    expect(result).toContain('company: Acme');
    expect(result).toContain('Research shows 85% adoption rate.');
    expect(result).toContain('"tone":"formal"');
  });
});
