import type { ValidationCheck } from '@/types/generation';

export interface DetailItem {
  sectionId?: string;
  sectionTitle?: string;
  description: string;
}

export function extractDetailItems(check: { details?: unknown; message: string }): DetailItem[] {
  const details = check.details;
  if (!details || typeof details !== 'object') {
    return check.message ? [{ description: check.message }] : [];
  }

  const obj = details as Record<string, unknown>;

  if (Array.isArray(obj.found)) {
    return (obj.found as Array<{ sectionId?: string; sectionTitle?: string; match?: string; label?: string }>).map((item) => ({
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      description: item.label
        ? `${item.label}: ${item.match ?? ''}`
        : (item.match ?? ''),
    }));
  }

  if (Array.isArray(obj.issues)) {
    return (obj.issues as Array<{ sectionId?: string; sectionTitle?: string; issue?: string; description?: string }>).map((item) => ({
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      description: item.issue ?? item.description ?? '',
    }));
  }

  if (Array.isArray(obj.matches)) {
    return (obj.matches as Array<{ sectionAId?: string; sectionA?: string; sectionBId?: string; sectionB?: string; textA?: string; textB?: string }>).map((item) => ({
      sectionId: item.sectionAId,
      sectionTitle: item.sectionA,
      description: `Duplicated with "${item.sectionB}": "${item.textA?.slice(0, 60)}..."`,
    }));
  }

  return [{ description: check.message }];
}
