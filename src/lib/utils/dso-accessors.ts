/**
 * Typed accessor helpers for Document State Object (DSO) fields.
 *
 * Supabase returns Json columns as a loose union type
 * (`string | number | boolean | null | Json[] | { [key: string]: Json }`).
 * These helpers encapsulate the `as unknown as T` casts in one place so
 * callers get properly typed values with sensible defaults.
 */

import type { Json } from '@/lib/supabase/database.types';
import type {
  EntityMap,
  CrossRef,
  StyleProfile,
  ChapterIntentCard,
  SectionContract,
  SectionSkeleton,
  JobProgress,
} from '@/types/generation';
import { DEFAULT_STYLE_PROFILE } from '@/types/generation';

// ---------------------------------------------------------------------------
// DSO field accessors
// ---------------------------------------------------------------------------

export function getDSOGlossary(field: Json | undefined): Record<string, string> {
  return (field as unknown as Record<string, string>) ?? {};
}

export function getDSOEntities(field: Json | undefined): EntityMap {
  return (field as unknown as EntityMap) ?? {};
}

export function getDSOCrossRefs(field: Json | undefined): CrossRef[] {
  return (field as unknown as CrossRef[]) ?? [];
}

export function getDSOStyleProfile(field: Json | undefined): StyleProfile {
  return (field as unknown as StyleProfile) ?? DEFAULT_STYLE_PROFILE;
}

export function getDSOChapterSummaries(field: Json | undefined): Record<number, string> {
  return (field as unknown as Record<number, string>) ?? {};
}

export function getDSOTopicsCovered(field: Json | undefined): string[] {
  return (field as unknown as string[]) ?? [];
}

export function getDSOFactUsage(field: Json | undefined): Record<string, number[]> {
  return (field as unknown as Record<string, number[]>) ?? {};
}

export function getDSOChapterIntentCards(field: Json | undefined): ChapterIntentCard[] {
  return (field as unknown as ChapterIntentCard[]) ?? [];
}

export function getDSOFactAssignments(field: Json | undefined): Record<number, string[]> {
  return (field as unknown as Record<number, string[]>) ?? {};
}

// ---------------------------------------------------------------------------
// Section field accessors
// ---------------------------------------------------------------------------

export function getSectionContract(field: Json | undefined): SectionContract {
  return (field as unknown as SectionContract) ?? { purpose: '' };
}

export function getSectionSkeleton(field: Json | undefined): SectionSkeleton | null {
  return (field as unknown as SectionSkeleton) ?? null;
}

// ---------------------------------------------------------------------------
// Section version content accessor (for FK join results)
// ---------------------------------------------------------------------------

export function getSectionVersionContent(
  version: unknown
): string {
  const v = version as { content: string } | null;
  return v?.content ?? '';
}

// ---------------------------------------------------------------------------
// Job progress accessor
// ---------------------------------------------------------------------------

export function getJobProgress(field: Json | undefined): JobProgress {
  return (field as unknown as JobProgress) ?? {
    totalSections: 0,
    completedSections: 0,
    chapters: {},
  };
}
