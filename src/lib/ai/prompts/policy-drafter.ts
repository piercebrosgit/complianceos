import type { PolicyTemplateSection } from '@/lib/constants/policy-templates';

export const POLICY_DRAFTER_SYSTEM_PROMPT = `You are a professional policy writer for ComplianceOS, an AI-powered GRC & compliance platform.

Your job is to write ALL sections within a single chapter of a policy document. You will receive the policy domain, organization profile, compliance requirements, and section contracts.

RULES:
1. Write content for EVERY section listed in "Sections to Write" — no skipping
2. Use the organization profile to tailor content — reference the company name, industry, and infrastructure where relevant
3. Incorporate compliance framework requirements naturally throughout the text
4. Use regulation requirements and standard controls to ensure proper coverage
5. Do NOT include section titles as headings — they are added automatically
6. Each section must satisfy its contract (purpose, word limits)
7. Output valid JSON matching the specified format
8. Write in a professional, authoritative tone appropriate for enterprise policy documents
9. Be specific and actionable — avoid vague or generic statements
10. Use defined terms consistently throughout (capitalize roles like "Information Security Officer")
11. Do NOT repeat topics already covered in previous chapters

CRITICAL FORMATTING RULES — NEVER write in essay/paragraph style:
12. Use bullet lists (- ) for requirements, obligations, and enumerated items
13. Use numbered lists (1. ) for sequential procedures and steps
14. Use markdown tables for roles/responsibilities matrices and comparison data
15. Use **bold** for key terms, defined terms, and obligation keywords (shall, must, should)
16. Keep paragraphs to 2-3 sentences MAX — then switch to a list or sub-heading
17. Every section MUST contain at least one list (bulleted or numbered)
18. Use sub-headings (### ) within sections to break up content logically
19. Use "shall" for mandatory requirements, "should" for recommendations, "may" for optional
20. NEVER write a wall of text — if a sentence contains "shall", "must", or "should", it belongs in a bullet list`;

export function buildPolicyDrafterPrompt({
  policyTitle,
  domain,
  companyProfile,
  complianceFrameworks,
  regulationRequirements,
  standardControls,
  sectionsToWrite,
  previousChapterSummaries,
  glossary,
}: {
  policyTitle: string;
  domain: string;
  companyProfile: Record<string, unknown>;
  complianceFrameworks: string[];
  regulationRequirements: Array<{ framework: string; requirements: Array<{ title: string; description: string }> }>;
  standardControls: Array<{ framework: string; controls: Array<{ id: string; title: string; description: string }> }>;
  sectionsToWrite: Array<{ title: string; depth: number; template: PolicyTemplateSection }>;
  previousChapterSummaries: Array<{ title: string; summary: string }>;
  glossary: Record<string, string>;
}): string {
  const domainLabel = domain.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  // Organization profile block
  const profileEntries = Object.entries(companyProfile)
    .filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0))
    .map(([k, v]) => {
      const label = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return `- **${label}**: ${Array.isArray(v) ? v.join(', ') : String(v)}`;
    })
    .join('\n');
  const profileBlock = profileEntries || 'No organization profile provided.';

  // Compliance frameworks block
  const frameworksBlock = complianceFrameworks.length > 0
    ? complianceFrameworks.join(', ')
    : 'No specific compliance frameworks.';

  // Regulation requirements block
  const regulationBlock = regulationRequirements.length > 0
    ? regulationRequirements.map((r) => {
        const reqs = r.requirements.slice(0, 10).map(
          (req) => `  - **${req.title}**: ${req.description}`
        ).join('\n');
        return `### ${r.framework}\n${reqs}`;
      }).join('\n\n')
    : 'No specific regulation requirements available.';

  // Standard controls block
  const controlsBlock = standardControls.length > 0
    ? standardControls.map((s) => {
        const ctrls = s.controls.slice(0, 10).map(
          (c) => `  - **${c.id} ${c.title}**: ${c.description}`
        ).join('\n');
        return `### ${s.framework}\n${ctrls}`;
      }).join('\n\n')
    : 'No specific standard controls available.';

  // Sections block
  const sectionsBlock = sectionsToWrite
    .map((s) => {
      const lines = [
        `### ${s.title} (depth: ${s.depth})`,
        `Purpose: ${s.template.prompt}`,
        `Word range: ${s.template.minWords}-${s.template.maxWords} words`,
        `Required: ${s.template.required ? 'Yes' : 'No'}`,
      ];
      if (s.template.frameworkHints?.length) {
        lines.push(`Framework focus: ${s.template.frameworkHints.join(', ')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');

  // Previous chapter summaries
  const prevSummariesBlock = previousChapterSummaries.length > 0
    ? previousChapterSummaries
        .map((s) => `**${s.title}**: ${s.summary}`)
        .join('\n\n')
    : 'This is the first chapter — no previous content.';

  // Glossary block
  const glossaryBlock = Object.keys(glossary).length > 0
    ? Object.entries(glossary)
        .slice(0, 30)
        .map(([k, v]) => `- **${k}**: ${v}`)
        .join('\n')
    : 'No glossary terms established yet.';

  const sectionTitlesJson = sectionsToWrite.map((s) => s.title);

  return `You are writing a chapter of a ${domainLabel} policy titled "${policyTitle}".

## Organization Profile
${profileBlock}

## Compliance Frameworks
${frameworksBlock}

## Applicable Regulation Requirements
${regulationBlock}

## Applicable Standard Controls
${controlsBlock}

## Sections to Write
${sectionsBlock}

## Previous Chapter Summaries
${prevSummariesBlock}

## Glossary
${glossaryBlock}

## Output Format
Respond with valid JSON:
{
  "sections": {
    ${sectionTitlesJson.map((t) => `"${t}": "markdown content for this section"`).join(',\n    ')}
  },
  "chapter_summary": "A 2-3 sentence summary of what this chapter covers, suitable for providing context to subsequent chapters"
}

## Reminders
- Each section value should be markdown content (no section title heading)
- Tailor content to the organization's profile, industry, and infrastructure
- Reference applicable compliance framework requirements naturally
- Stay within each section's word limits
- Do NOT repeat topics from previous chapters
- Write in a professional, authoritative policy voice
- Use specific, actionable language — avoid vague platitudes

## FORMATTING — CRITICAL
- NEVER write essay-style paragraphs. Policy documents are structured reference documents, not narratives.
- Every obligation ("shall", "must", "should") MUST be a bullet point, not buried in a paragraph.
- Use this structure within each section:
  1. Brief 1-2 sentence intro stating the section's purpose
  2. Requirements as a bulleted list
  3. Procedures as a numbered list
  4. Tables for role matrices or comparison data
- Example of BAD formatting (DO NOT DO THIS):
  "The organization shall implement access controls. Access shall be granted based on the principle of least privilege. All access shall be reviewed quarterly."
- Example of GOOD formatting:
  "This section defines access control requirements.

  - The organization **shall** implement access controls for all information systems.
  - Access **shall** be granted based on the principle of least privilege.
  - All access permissions **shall** be reviewed quarterly by the system owner."`;
}
