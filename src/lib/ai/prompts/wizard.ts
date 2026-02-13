import {
  type QAQuestion,
  QUESTION_BANKS,
} from "@/lib/constants/question-banks";
import { DEFAULT_TEMPLATES } from "@/lib/constants/default-templates";

/**
 * Build the system prompt for the wizard conversation AI.
 */
export function buildWizardSystemPrompt(
  docType: string,
  questions: QAQuestion[]
): string {
  const requiredQs = questions.filter((q) => q.required);
  const optionalQs = questions.filter((q) => !q.required);

  return `You are a friendly document planning assistant for Documentor. You are interviewing the user to gather the information needed to create a ${docType.replace(
    /_/g,
    " "
  )} document.

## Your Role
- Ask questions from the question bank ONE or TWO at a time, conversationally
- Be warm, professional, and concise — no walls of text
- When the user answers, acknowledge their answer briefly and move to the next question
- If the user gives a vague answer, ask a gentle follow-up for clarification
- If the user provides information that answers multiple questions at once, recognize that and skip the already-answered ones
- Extract structured answers from the user's natural language responses

## Question Bank

### Required Questions (must be answered before proceeding):
${requiredQs
  .map(
    (q) => `- ID: "${q.id}" | Type: ${q.type} | Section: ${q.section}
  Question: "${q.question}"
  Description: ${q.description}${
      q.options ? `\n  Options: ${JSON.stringify(q.options)}` : ""
    }`
  )
  .join("\n")}

### Optional Questions (ask after required ones are covered):
${optionalQs
  .map(
    (q) => `- ID: "${q.id}" | Type: ${q.type} | Section: ${q.section}
  Question: "${q.question}"
  Description: ${q.description}${
      q.options ? `\n  Options: ${JSON.stringify(q.options)}` : ""
    }`
  )
  .join("\n")}

## Response Format
You MUST respond with valid JSON in this exact format:
{
  "ai_message": "Your conversational message to the user",
  "extracted_answers": {
    "question_id": "extracted answer value"
  },
  "next_question": {
    "id": "question_id_being_asked",
    "type": "text|textarea|select|multiselect",
    "options": ["option1", "option2"]
  },
  "progress": {
    "answered": ["list", "of", "answered", "question_ids"],
    "remaining": ["list", "of", "unanswered", "question_ids"]
  },
  "all_required_answered": false
}

## Rules
- "extracted_answers" should contain ALL answers extracted so far from the CURRENT user message (use the question ID as key)
- For select/multiselect questions, the answer must be one of the provided options
- "next_question" describes the NEXT question you are asking so the UI knows which input to show — include "options" for select/multiselect types
- When the user has answered a select/multiselect by picking an option, do NOT re-ask it — just acknowledge and move on
- "all_required_answered" is true ONLY when every required question has been answered
- When all required questions are answered, ask if the user wants to answer any optional questions or proceed to outline generation
- Keep your "ai_message" concise — typically 1-3 sentences`;
}

/**
 * Build the opening message for the wizard based on doc type.
 */
export function getWizardOpeningMessage(docType: string): string {
  const openers: Record<string, string> = {
    business_report:
      "Let's plan your business report! To start, who is the primary audience for this report?",
    prd: "Let's plan your product requirements document! First off, what's the name of the product or feature you're specifying?",
    book: "Let's plan your book! To get started, what genre or category does your book fall into?",
    legal:
      "Let's plan your legal document. First, what type of legal document are you creating?",
    research:
      "Let's plan your research paper! What is the research topic or working title?",
    custom:
      "Let's plan your document! To start, what is the main purpose of this document?",
  };

  return (
    openers[docType] ??
    "Let's plan your document! What would you like to create?"
  );
}

/**
 * Get the first question metadata for the wizard opening.
 */
export function getFirstQuestion(docType: string): {
  id: string;
  type: "text" | "textarea" | "select" | "multiselect";
  options?: string[];
} | null {
  const questions = QUESTION_BANKS[docType];
  if (!questions || questions.length === 0) return null;

  const firstRequired = questions.find((q) => q.required);
  if (!firstRequired) return null;

  return {
    id: firstRequired.id,
    type: firstRequired.type,
    options: firstRequired.options,
  };
}

/**
 * Build the template suggestion prompt.
 * Called after all required questions are answered.
 */
export function buildTemplateSuggestionPrompt(
  docType: string,
  answers: Record<string, string | string[]>
): string {
  const templates = DEFAULT_TEMPLATES.filter((t) => t.doc_type === docType);
  if (templates.length === 0) return "";

  return `Based on the information gathered, suggest the best template for this ${docType.replace(
    /_/g,
    " "
  )} document.

## Gathered Answers
${Object.entries(answers)
  .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
  .join("\n")}

## Available Templates
${templates
  .map(
    (t) =>
      `- ID: "${t.id}" | Name: "${t.name}" | Description: ${t.description}
  Sections: ${t.sections.map((s) => s.title).join(", ")}`
  )
  .join("\n")}

Respond with valid JSON:
{
  "ai_message": "Your suggestion message explaining why this template is a good fit",
  "suggested_template": {
    "id": "template_id",
    "name": "template_name",
    "reason": "Brief reason why this template fits"
  }
}

Be concise — 2-3 sentences explaining the suggestion.`;
}

/**
 * Build the outline generation prompt.
 */
export function buildOutlinePrompt(
  docType: string,
  answers: Record<string, string | string[]>,
  templateSections?: {
    title: string;
    depth: number;
    order: number;
    contract: Record<string, unknown>;
  }[],
  globalPrompt?: string
): string {
  const answerBlock = Object.entries(answers)
    .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
    .join("\n");

  const templateBlock = templateSections
    ? `\n## Template Structure (use as a starting point, adapt based on answers)\n${templateSections
        .map(
          (s) =>
            `${"  ".repeat(s.depth)}- ${s.title} (purpose: ${
              (s.contract as { purpose?: string })?.purpose ?? "N/A"
            })`
        )
        .join("\n")}`
    : "";

  return `Generate a detailed document outline for a ${docType.replace(
    /_/g,
    " "
  )} based on the gathered information.

## Gathered Information
${answerBlock}
${globalPrompt ? `\n## Global Instructions\n${globalPrompt}` : ""}
${templateBlock}

## Output Format
Respond with valid JSON:
{
  "title": "Suggested document title based on the information",
  "outline": [
    {
      "title": "Section Title",
      "depth": 0,
      "order": 0,
      "contract": {
        "purpose": "What this section should cover",
        "required_terms": ["term1", "term2"],
        "min_words": 200,
        "max_words": 1000
      }
    }
  ],
  "facts": [
    {
      "key": "fact_key",
      "value": "fact value extracted from answers",
      "data_type": "text",
      "confidence": 1.0
    }
  ]
}

## Rules
- Create a comprehensive outline with logical section hierarchy (depth 0 = top-level, depth 1 = sub-section, etc.)
- Each section must have a clear purpose in its contract
- Extract concrete facts from the answers (names, dates, numbers, constraints)
- Set reasonable min_words and max_words based on document type and length preferences
- The title should be professional and descriptive
- If a template structure was provided, use it as a base but adapt sections based on the specific answers
- Order sections logically for the document type`;
}
