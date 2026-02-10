import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { GoogleGenerativeAI } from '@google/generative-ai';
import type { ContextPack } from '@/types/generation';
import { generateContent } from '@/lib/ai/gemini';
import { DRAFTER_SYSTEM_PROMPT, buildDrafterPrompt } from '@/lib/ai/prompts/drafter';
import { estimateContextPackTokens, trimContextToFit } from '@/lib/ai/token-counter';

/** Maximum context tokens to send to the model (leaving room for output). */
const MAX_CONTEXT_TOKENS = 100_000;

/** Result of drafting a single section. */
export interface DraftSectionResult {
  content: string;
  contentHtml: string;
  tokensUsed: { prompt: number; completion: number };
}

/**
 * Drafts a single section by assembling its prompt from the ContextPack,
 * calling Gemini, and returning the generated Markdown + basic HTML.
 */
export async function draftSection(
  supabase: SupabaseClient<Database>,
  sectionId: string,
  documentId: string,
  contextPack: ContextPack,
  geminiClient: GoogleGenerativeAI
): Promise<DraftSectionResult> {
  // Update section status to running
  await supabase
    .from('document_sections')
    .update({ runtime_status: 'running' })
    .eq('id', sectionId);

  try {
    // Trim context if it exceeds budget
    const packTokens = estimateContextPackTokens(contextPack);
    const pack = packTokens > MAX_CONTEXT_TOKENS
      ? trimContextToFit(contextPack, MAX_CONTEXT_TOKENS)
      : contextPack;

    // Build the DSO summary string for the drafter
    const dsoSummary = buildDSOSummary(pack);

    // Assemble the drafter prompt
    const prompt = buildDrafterPrompt({
      sectionTitle: pack.local.sectionTitle,
      contract: pack.local.contract,
      skeleton: pack.local.skeleton,
      facts: pack.global.facts.map((f) => ({ key: f.key, value: f.value })),
      glossary: pack.global.glossary,
      previousSections: pack.local.previousSections,
      researchResults: pack.research.results.map((r) => ({
        url: r.url,
        title: r.title,
        content: r.content,
        score: r.score,
      })),
      chapterIntentCard: pack.chapter.intentCard.purpose
        ? {
            title: pack.chapter.intentCard.title,
            purpose: pack.chapter.intentCard.purpose,
            themes: pack.chapter.intentCard.themes,
          }
        : null,
      dsoSummary,
    });

    // Call Gemini
    const { text, promptTokens, completionTokens } = await generateContent(prompt, {
      systemInstruction: DRAFTER_SYSTEM_PROMPT,
      maxOutputTokens: 8192,
      temperature: 0.7,
    });

    const content = text.trim();
    const contentHtml = markdownToBasicHtml(content);

    // Persist the draft as a section version
    await persistDraft(supabase, sectionId, documentId, content, contentHtml, pack);

    // Update section status to drafted
    await supabase
      .from('document_sections')
      .update({ runtime_status: 'drafted' })
      .eq('id', sectionId);

    return {
      content,
      contentHtml,
      tokensUsed: { prompt: promptTokens, completion: completionTokens },
    };
  } catch (error) {
    // Mark the section as failed
    await supabase
      .from('document_sections')
      .update({ runtime_status: 'failed' })
      .eq('id', sectionId);

    throw error;
  }
}

/**
 * Builds a compact string summary of the DSO for inclusion in the prompt.
 */
function buildDSOSummary(pack: ContextPack): string {
  const parts: string[] = [];

  const entityCount = Object.keys(pack.dso.entities).length;
  if (entityCount > 0) {
    const entityList = Object.entries(pack.dso.entities)
      .slice(0, 20)
      .map(([name, e]) => `${name} (${e.type})`)
      .join(', ');
    parts.push(`Entities: ${entityList}`);
  }

  if (pack.dso.crossRefs.length > 0) {
    const refList = pack.dso.crossRefs
      .slice(0, 10)
      .map((r) => `${r.fromSection} -> ${r.toSection}`)
      .join(', ');
    parts.push(`Cross-refs: ${refList}`);
  }

  const style = pack.dso.styleFingerprint;
  parts.push(
    `Style: tone=${style.tone}, formality=${style.formality}/10, ` +
    `technical=${style.technicalLevel}/10, voice=${style.voice}`
  );

  return parts.join('\n');
}

/**
 * Persists the drafted content as a new section_version row and
 * sets it as the section's pending_version_id.
 */
async function persistDraft(
  supabase: SupabaseClient<Database>,
  sectionId: string,
  documentId: string,
  content: string,
  contentHtml: string,
  pack: ContextPack
): Promise<void> {
  // Get the org_id and current version count
  const { data: section } = await supabase
    .from('document_sections')
    .select('org_id, pending_version_id')
    .eq('id', sectionId)
    .single();

  if (!section) {
    throw new Error(`Section ${sectionId} not found`);
  }

  // Count existing versions to determine version_number
  const { count } = await supabase
    .from('section_versions')
    .select('id', { count: 'exact', head: true })
    .eq('section_id', sectionId);

  const versionNumber = (count ?? 0) + 1;

  // Extract cited chunk IDs and fact tokens from the content
  const citedChunkIds = extractCitedChunkIds(content);
  const citedTokens = extractFactTokens(content);

  // Build a compact representation of the context used
  const contextUsed = {
    factCount: pack.global.facts.length,
    researchResultCount: pack.research.results.length,
    previousSectionCount: pack.local.previousSections.length,
    chapterTitle: pack.chapter.intentCard.title,
  };

  // Supersede the current pending version if one exists
  if (section.pending_version_id) {
    await supabase
      .from('section_versions')
      .update({ superseded: true })
      .eq('id', section.pending_version_id);
  }

  // Insert new version
  const { data: newVersion, error: versionError } = await supabase
    .from('section_versions')
    .insert({
      section_id: sectionId,
      document_id: documentId,
      org_id: section.org_id,
      content,
      content_html: contentHtml,
      edit_source: 'ai',
      cited_source_chunk_ids: citedChunkIds,
      cited_tokens: citedTokens,
      context_used: JSON.parse(JSON.stringify(contextUsed)),
      superseded: false,
      version_number: versionNumber,
    })
    .select('id')
    .single();

  if (versionError || !newVersion) {
    throw new Error(`Failed to persist section version: ${versionError?.message}`);
  }

  // Point the section to this new pending version
  await supabase
    .from('document_sections')
    .update({ pending_version_id: newVersion.id })
    .eq('id', sectionId);
}

/**
 * Extracts [ID:Index] citation patterns from content.
 */
function extractCitedChunkIds(content: string): string[] {
  const matches = content.match(/\[([a-f0-9-]+):\d+\]/g) ?? [];
  const ids = new Set<string>();
  for (const match of matches) {
    const idMatch = match.match(/\[([a-f0-9-]+):\d+\]/);
    if (idMatch) {
      ids.add(idMatch[1]);
    }
  }
  return Array.from(ids);
}

/**
 * Extracts {{FACT:key}} tokens from content.
 */
function extractFactTokens(content: string): string[] {
  const matches = content.match(/\{\{FACT:(\w+)\}\}/g) ?? [];
  return [...new Set(matches)];
}

/**
 * Converts Markdown to basic HTML for preview rendering.
 * Handles headings, bold, italic, lists, code blocks, paragraphs, and links.
 */
function markdownToBasicHtml(markdown: string): string {
  let html = markdown;

  // Code blocks (fenced)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_match, _lang, code) => {
    return `<pre><code>${escapeHtml(code.trim())}</code></pre>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Headings
  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  // Unordered lists
  html = html.replace(/^[-*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);

  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

  // Paragraphs: wrap remaining plain text lines
  const lines = html.split('\n');
  const processed: string[] = [];
  let inBlock = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('<pre>') || trimmed.startsWith('<ul>') || trimmed.startsWith('<ol>')) {
      inBlock = true;
    }
    if (trimmed.endsWith('</pre>') || trimmed.endsWith('</ul>') || trimmed.endsWith('</ol>')) {
      inBlock = false;
      processed.push(line);
      continue;
    }

    if (
      !inBlock &&
      trimmed.length > 0 &&
      !trimmed.startsWith('<h') &&
      !trimmed.startsWith('<li') &&
      !trimmed.startsWith('<ul') &&
      !trimmed.startsWith('<ol') &&
      !trimmed.startsWith('<pre') &&
      !trimmed.startsWith('<code')
    ) {
      processed.push(`<p>${trimmed}</p>`);
    } else {
      processed.push(line);
    }
  }

  return processed.join('\n');
}

/**
 * Escapes HTML entities for safe embedding in HTML.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
