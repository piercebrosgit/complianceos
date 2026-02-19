import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { JobKind, JobStatus } from '@/types/database';
import type { JobProgress } from '@/types/generation';
import { getJobProgress } from '@/lib/utils/dso-accessors';

/** Default model ID for job step telemetry. */
const DEFAULT_MODEL_ID = 'gemini-2.5-flash-lite';

/** A document lock with no heartbeat in this many ms is considered stale. */
const STALE_LOCK_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * Creates a new job row for a document generation lifecycle event.
 * Returns the newly created job ID.
 */
export async function createJob(
  supabase: SupabaseClient<Database>,
  documentId: string,
  orgId: string,
  userId: string,
  kind: JobKind
): Promise<string> {
  const initialProgress: JobProgress = {
    totalSections: 0,
    completedSections: 0,
    chapters: {},
  };

  const { data, error } = await supabase
    .from('jobs')
    .insert({
      document_id: documentId,
      org_id: orgId,
      kind,
      status: 'pending',
      progress: JSON.parse(JSON.stringify(initialProgress)),
      job_spec: {},
      chapter_intent_cards: [],
      created_by: userId,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(`Failed to create job: ${error?.message}`);
  }

  return data.id;
}

/**
 * Marks a job as running and sets the started_at timestamp.
 */
export async function startJob(
  supabase: SupabaseClient<Database>,
  jobId: string
): Promise<void> {
  const { error } = await supabase
    .from('jobs')
    .update({
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .eq('id', jobId);

  if (error) {
    throw new Error(`Failed to start job ${jobId}: ${error.message}`);
  }
}

/**
 * Updates the progress JSONB on a job row.
 * Accepts a partial JobProgress to merge with existing progress.
 */
export async function updateJobProgress(
  supabase: SupabaseClient<Database>,
  jobId: string,
  progress: Partial<JobProgress>
): Promise<void> {
  // Fetch current progress to merge
  const { data: job, error: fetchError } = await supabase
    .from('jobs')
    .select('progress')
    .eq('id', jobId)
    .single();

  if (fetchError || !job) {
    throw new Error(`Failed to fetch job ${jobId}: ${fetchError?.message}`);
  }

  const currentProgress = getJobProgress(job.progress);

  const mergedProgress: JobProgress = {
    totalSections: progress.totalSections ?? currentProgress.totalSections,
    completedSections: progress.completedSections ?? currentProgress.completedSections,
    currentSection: progress.currentSection ?? currentProgress.currentSection,
    chapters: {
      ...currentProgress.chapters,
      ...progress.chapters,
    },
  };

  const { error } = await supabase
    .from('jobs')
    .update({ progress: JSON.parse(JSON.stringify(mergedProgress)) })
    .eq('id', jobId);

  if (error) {
    throw new Error(`Failed to update job progress: ${error.message}`);
  }
}

/**
 * Checks whether a job has been cancelled (e.g. by user request).
 * This should be called between section drafts to support cooperative cancellation.
 */
export async function isJobCancelled(
  supabase: SupabaseClient<Database>,
  jobId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('jobs')
    .select('status')
    .eq('id', jobId)
    .single();

  if (error || !data) {
    // If we can't read the job, treat it as cancelled to be safe
    return true;
  }

  return data.status === 'cancelled';
}

/**
 * Marks a job as completed and sets the completed_at timestamp.
 * Also updates the document status to 'review'.
 */
export async function completeJob(
  supabase: SupabaseClient<Database>,
  jobId: string
): Promise<void> {
  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .select('document_id')
    .single();

  if (jobError || !job) {
    throw new Error(`Failed to complete job ${jobId}: ${jobError?.message}`);
  }

  // Update document status
  await supabase
    .from('documents')
    .update({ status: 'review' })
    .eq('id', job.document_id);

  // Release any document lock held by this job
  await supabase
    .from('document_locks')
    .delete()
    .eq('job_id', jobId);
}

/**
 * Marks a job as failed with a reason, and resets the document status to 'draft'.
 */
export async function failJob(
  supabase: SupabaseClient<Database>,
  jobId: string,
  reason: string
): Promise<void> {
  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .update({
      status: 'failed',
      failure_reason: reason,
      completed_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .select('document_id')
    .single();

  if (jobError || !job) {
    throw new Error(`Failed to mark job as failed: ${jobError?.message}`);
  }

  // Reset document status to draft so the user can retry
  await supabase
    .from('documents')
    .update({ status: 'draft' })
    .eq('id', job.document_id);

  // Release any document lock held by this job
  await supabase
    .from('document_locks')
    .delete()
    .eq('job_id', jobId);
}

/**
 * Creates a job step record for tracking per-section generation telemetry.
 */
export async function createJobStep(
  supabase: SupabaseClient<Database>,
  jobId: string,
  sectionId: string,
  chapterId: string | null
): Promise<string> {
  const { data, error } = await supabase
    .from('job_steps')
    .insert({
      job_id: jobId,
      section_id: sectionId,
      chapter_id: chapterId,
      status: 'running',
      prompt_tokens: 0,
      completion_tokens: 0,
      model_id: DEFAULT_MODEL_ID,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(`Failed to create job step: ${error?.message}`);
  }

  return data.id;
}

/**
 * Completes a job step with token usage and compliance data.
 */
export async function completeJobStep(
  supabase: SupabaseClient<Database>,
  stepId: string,
  data: {
    promptTokens: number;
    completionTokens: number;
    compliance?: Record<string, unknown>;
    status?: 'completed' | 'failed';
    failureReason?: string;
  }
): Promise<void> {
  const { error } = await supabase
    .from('job_steps')
    .update({
      status: data.status ?? 'completed',
      prompt_tokens: data.promptTokens,
      completion_tokens: data.completionTokens,
      output_compliance: data.compliance ? JSON.parse(JSON.stringify(data.compliance)) : null,
      failure_reason: data.failureReason ?? null,
    })
    .eq('id', stepId);

  if (error) {
    throw new Error(`Failed to complete job step ${stepId}: ${error.message}`);
  }
}

/**
 * Acquires a document lock for generation. Returns true if the lock was acquired.
 * Uses upsert with conflict handling to ensure only one generation runs at a time.
 */
export async function acquireDocumentLock(
  supabase: SupabaseClient<Database>,
  documentId: string,
  jobId: string,
  ownerId: string
): Promise<boolean> {
  // Check for existing lock
  const { data: existingLock } = await supabase
    .from('document_locks')
    .select('id, heartbeat_at, job_id')
    .eq('document_id', documentId)
    .single();

  if (existingLock) {
    // Check if the lock is stale (no heartbeat within threshold)
    const heartbeat = new Date(existingLock.heartbeat_at);
    const now = new Date();

    if (now.getTime() - heartbeat.getTime() < STALE_LOCK_THRESHOLD_MS) {
      return false; // Lock is active, cannot acquire
    }

    // Lock is stale, delete it
    await supabase
      .from('document_locks')
      .delete()
      .eq('id', existingLock.id);
  }

  // Try to create the lock
  const { error } = await supabase
    .from('document_locks')
    .insert({
      document_id: documentId,
      job_id: jobId,
      owner: ownerId,
      mode: 'generation',
    });

  if (error) {
    // Race condition: another process got the lock first
    return false;
  }

  return true;
}

/**
 * Updates the heartbeat on a document lock to signal that generation is still active.
 */
export async function heartbeatLock(
  supabase: SupabaseClient<Database>,
  documentId: string,
  jobId: string
): Promise<void> {
  await supabase
    .from('document_locks')
    .update({ heartbeat_at: new Date().toISOString() })
    .eq('document_id', documentId)
    .eq('job_id', jobId);
}
