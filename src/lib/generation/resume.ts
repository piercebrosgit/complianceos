import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { SectionRuntimeStatus } from '@/types/database';
import { getJobProgress } from '@/lib/utils/dso-accessors';

/** Describes a section that still needs to be generated. */
export interface PendingSection {
  id: string;
  title: string;
  depth: number;
  orderIndex: number;
  chapterId: string | null;
  runtimeStatus: SectionRuntimeStatus;
}

/** Information about where to resume generation. */
export interface ResumePoint {
  /** The first section that is not yet validated. */
  firstIncompleteSection: PendingSection | null;
  /** Total sections in the document. */
  totalSections: number;
  /** Number of sections already completed (validated). */
  completedSections: number;
  /** Whether the document has any sections at all. */
  hasSections: boolean;
}

/**
 * Finds the resume point for a document by identifying the first section
 * that has not reached 'validated' status.
 *
 * Sections are evaluated in order_index order.
 * A section is considered "complete" if its runtime_status is 'validated'.
 * A section is considered "incomplete" if it is 'planned', 'queued', 'running',
 * 'drafted', or 'failed'.
 */
export async function getResumePoint(
  supabase: SupabaseClient<Database>,
  documentId: string
): Promise<ResumePoint> {
  const { data: sections, error } = await supabase
    .from('document_sections')
    .select('id, title, depth, order_index, chapter_id, runtime_status')
    .eq('document_id', documentId)
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch sections for resume: ${error.message}`);
  }

  if (!sections || sections.length === 0) {
    return {
      firstIncompleteSection: null,
      totalSections: 0,
      completedSections: 0,
      hasSections: false,
    };
  }

  const completedStatuses: SectionRuntimeStatus[] = ['validated'];

  const completedCount = sections.filter((s) =>
    completedStatuses.includes(s.runtime_status)
  ).length;

  const firstIncomplete = sections.find(
    (s) => !completedStatuses.includes(s.runtime_status)
  );

  return {
    firstIncompleteSection: firstIncomplete
      ? {
          id: firstIncomplete.id,
          title: firstIncomplete.title,
          depth: firstIncomplete.depth,
          orderIndex: firstIncomplete.order_index,
          chapterId: firstIncomplete.chapter_id,
          runtimeStatus: firstIncomplete.runtime_status,
        }
      : null,
    totalSections: sections.length,
    completedSections: completedCount,
    hasSections: true,
  };
}

/**
 * Returns the ordered list of sections that still need generation,
 * starting from the resume point. This is intended to be called when
 * resuming an interrupted generation job.
 *
 * Sections that are in 'failed' or 'running' (stale) status are reset
 * to 'queued' so they can be retried.
 */
export async function resumeGeneration(
  supabase: SupabaseClient<Database>,
  documentId: string,
  jobId: string
): Promise<PendingSection[]> {
  // Fetch all sections
  const { data: sections, error } = await supabase
    .from('document_sections')
    .select('id, title, depth, order_index, chapter_id, runtime_status')
    .eq('document_id', documentId)
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch sections for resume: ${error.message}`);
  }

  if (!sections || sections.length === 0) {
    return [];
  }

  // Determine which sections need work
  const incompleteStatuses: SectionRuntimeStatus[] = [
    'planned',
    'queued',
    'running',
    'drafted',
    'failed',
  ];

  const pending: PendingSection[] = [];
  const sectionIdsToReset: string[] = [];

  for (const section of sections) {
    if (!incompleteStatuses.includes(section.runtime_status)) {
      continue; // Already validated, skip
    }

    // Reset stale 'running' and 'failed' sections to 'queued'
    if (section.runtime_status === 'running' || section.runtime_status === 'failed') {
      sectionIdsToReset.push(section.id);
    }

    pending.push({
      id: section.id,
      title: section.title,
      depth: section.depth,
      orderIndex: section.order_index,
      chapterId: section.chapter_id,
      runtimeStatus: section.runtime_status === 'running' || section.runtime_status === 'failed'
        ? 'queued'
        : section.runtime_status,
    });
  }

  // Batch-reset stale sections
  if (sectionIdsToReset.length > 0) {
    const { error: resetError } = await supabase
      .from('document_sections')
      .update({ runtime_status: 'queued' })
      .in('id', sectionIdsToReset);

    if (resetError) {
      throw new Error(`Failed to reset stale sections: ${resetError.message}`);
    }
  }

  // Queue all planned sections
  const plannedIds = pending
    .filter((s) => s.runtimeStatus === 'planned')
    .map((s) => s.id);

  if (plannedIds.length > 0) {
    const { error: queueError } = await supabase
      .from('document_sections')
      .update({ runtime_status: 'queued' })
      .in('id', plannedIds);

    if (queueError) {
      throw new Error(`Failed to queue planned sections: ${queueError.message}`);
    }

    // Update the local objects
    for (const s of pending) {
      if (s.runtimeStatus === 'planned') {
        s.runtimeStatus = 'queued';
      }
    }
  }

  // Update the job progress to reflect the resume state (skip if nothing pending)
  if (pending.length === 0) {
    return pending;
  }

  const totalSections = sections.length;
  const completedSections = sections.filter((s) => s.runtime_status === 'validated').length;

  const { data: job } = await supabase
    .from('jobs')
    .select('progress')
    .eq('id', jobId)
    .single();

  if (job) {
    const currentProgress = getJobProgress(job.progress);
    await supabase
      .from('jobs')
      .update({
        progress: JSON.parse(JSON.stringify({
          ...currentProgress,
          totalSections,
          completedSections,
          currentSection: pending[0]?.title ?? undefined,
        })),
        status: 'running',
        started_at: new Date().toISOString(),
      })
      .eq('id', jobId);
  }

  return pending;
}

/**
 * Checks whether a document generation is fully complete
 * (all sections have reached 'validated' status).
 */
export async function isGenerationComplete(
  supabase: SupabaseClient<Database>,
  documentId: string
): Promise<boolean> {
  const { count: totalCount } = await supabase
    .from('document_sections')
    .select('id', { count: 'exact', head: true })
    .eq('document_id', documentId);

  const { count: validatedCount } = await supabase
    .from('document_sections')
    .select('id', { count: 'exact', head: true })
    .eq('document_id', documentId)
    .eq('runtime_status', 'validated');

  if (totalCount === null || validatedCount === null) {
    return false;
  }

  return totalCount > 0 && totalCount === validatedCount;
}

/**
 * Returns the IDs of all validated sections that precede a given section,
 * useful for building the previousSectionIds list during resumption.
 */
export async function getValidatedPredecessors(
  supabase: SupabaseClient<Database>,
  documentId: string,
  orderIndex: number,
  limit: number = 3
): Promise<string[]> {
  const { data, error } = await supabase
    .from('document_sections')
    .select('id')
    .eq('document_id', documentId)
    .eq('runtime_status', 'validated')
    .lt('order_index', orderIndex)
    .order('order_index', { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  // Return in ascending order
  return data.map((s) => s.id).reverse();
}
