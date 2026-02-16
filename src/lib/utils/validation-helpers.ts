import type { ValidationCheck } from '@/types/generation';

export interface DetailItem {
  sectionId?: string;
  sectionTitle?: string;
  relatedSectionId?: string;
  relatedSectionTitle?: string;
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
    return (obj.issues as Array<{ sectionId?: string; sectionTitle?: string; issue?: string; description?: string; suggestion?: string }>).map((item) => ({
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      description: item.issue ?? item.description ?? '',
    }));
  }

  if (Array.isArray(obj.matches)) {
    return (obj.matches as Array<{ sectionAId?: string; sectionA?: string; sectionBId?: string; sectionB?: string; textA?: string; textB?: string }>).map((item) => ({
      sectionId: item.sectionAId,
      sectionTitle: item.sectionA,
      relatedSectionId: item.sectionBId,
      relatedSectionTitle: item.sectionB,
      description: `"${item.textA?.slice(0, 60)}..."`,
    }));
  }

  if (Array.isArray(obj.repeatedThemes)) {
    return (obj.repeatedThemes as Array<{ sectionA?: string; sectionB?: string; theme?: string }>).map((item) => ({
      sectionId: undefined,
      sectionTitle: item.sectionA,
      relatedSectionTitle: item.sectionB,
      description: item.theme ?? '',
    }));
  }

  return [{ description: check.message }];
}
