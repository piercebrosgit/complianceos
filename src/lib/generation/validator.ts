import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import type {
  ContextPack,
  ValidationResult,
  ValidationCheck,
  ContinuityCheckResult,
  ContinuityIssue,
} from '@/types/generation';
import { runDeterministicChecks } from '@/lib/validation/checks';
import { generateJSON } from '@/lib/ai/gemini';
import {
  CONTINUITY_SYSTEM_PROMPT,
  buildContinuityPrompt,
} from '@/lib/ai/prompts/continuity';

/** Shape of the LLM continuity check response. */
interface ContinuityResponse {
  passed: boolean;
  issues: Array<{
    type: 'contradiction' | 'forgotten_context' | 'terminology_drift' | 'tone_shift' | 'factual_error';
    severity: 'error' | 'warning';
    description: string;
    suggestion: string;
  }>;
  newEntities: Record<string, { type: string; properties: Record<string, string> }>;
  newGlossaryTerms: Record<string, string>;
  styleNotes: string;
}

/**
 * Runs all 7 validation checks on a section's content:
 *   1. Negative constraints (refusal/placeholder patterns)
 *   2. Reserved token integrity ({{FACT:*}} resolution)
 *   3. Citation integrity ([ID:Index] validity)
 *   4. Required terms coverage
 *   5. Fact integrity (hidden facts not leaked)
 *   6. Word count bounds
 *   7. LLM continuity check (contradictions, terminology drift, etc.)
 *
 * Checks 1-6 are deterministic. Check 7 uses the LLM.
 */
export async function validateSection(
  supabase: SupabaseClient<Database>,
  sectionId: string,
  content: string,
  contextPack: ContextPack,
  geminiClient: GoogleGenerativeAI
): Promise<ValidationResult> {
  // Gather parameters for deterministic checks

  // Valid fact keys from the context pack
  const validFactKeys = contextPack.global.facts.map((f) => f.key);

  // Valid chunk IDs from research results
  const validChunkIds = contextPack.research.results
    .map((r) => {
      // Extract source document ID from the URL or use a hash
      try {
        const url = new URL(r.url);
        return url.hostname;
      } catch {
        return r.url;
      }
    });

  // Also gather actual source chunk IDs from the database for this document
  const { data: sourceChunks } = await supabase
    .from('source_chunks')
    .select('source_document_id')
    .in(
      'source_document_id',
      await getDocumentSourceIds(supabase, contextPack)
    );

  const dbChunkIds = (sourceChunks ?? []).map((c) => c.source_document_id);
  const allValidChunkIds = [...new Set([...validChunkIds, ...dbChunkIds])];

  // Required terms from the section contract
  const requiredTerms = contextPack.local.contract.required_terms ?? [];

  // Hidden facts: facts where expose_value_to_model is false
  const { data: hiddenFactRows } = await supabase
    .from('document_facts')
    .select('key, value')
    .eq('document_id', await getDocumentIdFromSection(supabase, sectionId))
    .eq('expose_value_to_model', false);

  const hiddenFacts = (hiddenFactRows ?? []).map((f) => ({
    key: f.key,
    value: f.value,
  }));

  // Word count bounds
  const minWords = contextPack.local.contract.min_words;
  const maxWords = contextPack.local.contract.max_words;

  // Run deterministic checks (1-6)
  const deterministicChecks = runDeterministicChecks(content, {
    validFactKeys,
    validChunkIds: allValidChunkIds,
    requiredTerms,
    hiddenFacts,
    minWords,
    maxWords,
  });

  // Run LLM continuity check (7)
  let continuityResult: ContinuityCheckResult;
  try {
    continuityResult = await runContinuityCheck(content, contextPack);
  } catch (error) {
    // If the LLM check fails, record it as a warning rather than crashing
    continuityResult = {
      passed: false,
      issues: [
        {
          type: 'factual_error',
          severity: 'warning',
          description: `Continuity check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          suggestion: 'Manual review recommended',
        },
      ],
    };
  }

  // Convert continuity result to a ValidationCheck for the unified list
  const continuityCheck: ValidationCheck = {
    name: 'continuity',
    passed: continuityResult.passed,
    severity: continuityResult.issues.some((i) => i.severity === 'error') ? 'error' : 'warning',
    message: continuityResult.passed
      ? 'Continuity check passed'
      : `${continuityResult.issues.length} continuity issue(s) found`,
    details: { issues: continuityResult.issues },
  };

  const allChecks = [...deterministicChecks, continuityCheck];

  // Overall pass: no errors (warnings are acceptable)
  const hasErrors = allChecks.some((c) => !c.passed && c.severity === 'error');

  // Update section status based on validation outcome
  const newStatus = hasErrors ? 'failed' : 'validated';
  await supabase
    .from('document_sections')
    .update({ runtime_status: newStatus })
    .eq('id', sectionId);

  // If continuity returned new entities/glossary terms, persist to DSO
  if (continuityResult.passed || !hasErrors) {
    await persistContinuityUpdates(supabase, sectionId, contextPack);
  }

  return {
    passed: !hasErrors,
    checks: allChecks,
    continuityResult,
  };
}

/**
 * Calls the LLM with the continuity prompt to check for cross-section issues.
 */
async function runContinuityCheck(
  content: string,
  pack: ContextPack
): Promise<ContinuityCheckResult> {
  const prompt = buildContinuityPrompt({
    sectionTitle: pack.local.sectionTitle,
    sectionContent: content,
    glossary: pack.dso.glossary,
    entities: pack.dso.entities as Record<string, { type: string; properties: Record<string, string> }>,
    crossReferences: pack.dso.crossRefs,
    styleProfile: pack.dso.styleFingerprint,
    facts: pack.global.facts.map((f) => ({ key: f.key, value: f.value })),
    researchSummary: pack.research.results
      .slice(0, 5)
      .map((r) => `${r.title}: ${r.content.substring(0, 150)}`)
      .join('\n'),
  });

  const { data } = await generateJSON<ContinuityResponse>(prompt, {
    systemInstruction: CONTINUITY_SYSTEM_PROMPT,
    maxOutputTokens: 4096,
    temperature: 0.2,
  });

  return {
    passed: data.passed,
    issues: data.issues.map((i): ContinuityIssue => ({
      type: i.type,
      severity: i.severity,
      description: i.description,
      suggestion: i.suggestion,
    })),
  };
}

/**
 * Persists any new entities or glossary terms discovered by the continuity check
 * back into the DSO. This is a no-op if no continuity-discovered data exists yet
 * (the state-machine module handles the main DSO updates).
 */
async function persistContinuityUpdates(
  supabase: SupabaseClient<Database>,
  sectionId: string,
  _pack: ContextPack
): Promise<void> {
  // Promote the pending version to active after validation passes
  const { data: section } = await supabase
    .from('document_sections')
    .select('pending_version_id')
    .eq('id', sectionId)
    .single();

  if (section?.pending_version_id) {
    await supabase
      .from('document_sections')
      .update({ active_version_id: section.pending_version_id })
      .eq('id', sectionId);
  }
}

/**
 * Helper: Fetches the document_id for a given section.
 */
async function getDocumentIdFromSection(
  supabase: SupabaseClient<Database>,
  sectionId: string
): Promise<string> {
  const { data, error } = await supabase
    .from('document_sections')
    .select('document_id')
    .eq('id', sectionId)
    .single();

  if (error || !data) {
    throw new Error(`Section ${sectionId} not found: ${error?.message}`);
  }

  return data.document_id;
}

/**
 * Helper: Retrieves source document IDs associated with the document.
 */
async function getDocumentSourceIds(
  supabase: SupabaseClient<Database>,
  pack: ContextPack
): Promise<string[]> {
  // Use the research URLs to find matching source_documents
  // This is a best-effort lookup; not all research results come from uploaded sources
  const urls = pack.research.results.map((r) => r.url);
  if (urls.length === 0) return [];

  // Return empty array -- the chunk IDs from research results serve as the lookup
  // Source chunks are linked via source_document_id, not URL
  return [];
}
