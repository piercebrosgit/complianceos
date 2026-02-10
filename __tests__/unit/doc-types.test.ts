import { describe, it, expect } from 'vitest';
import { DOC_TYPES, getDocType } from '@/lib/constants/doc-types';

describe('DOC_TYPES', () => {
  it('has 6 document types', () => {
    expect(DOC_TYPES).toHaveLength(6);
  });

  it('includes all expected types', () => {
    const ids = DOC_TYPES.map((dt) => dt.id);
    expect(ids).toContain('business_report');
    expect(ids).toContain('prd');
    expect(ids).toContain('book');
    expect(ids).toContain('legal');
    expect(ids).toContain('research');
    expect(ids).toContain('custom');
  });

  it('each type has required fields', () => {
    for (const dt of DOC_TYPES) {
      expect(dt.id).toBeTruthy();
      expect(dt.label).toBeTruthy();
      expect(dt.description).toBeTruthy();
      expect(dt.icon).toBeTruthy();
    }
  });
});

describe('getDocType', () => {
  it('returns correct type by id', () => {
    const result = getDocType('business_report');
    expect(result).toBeDefined();
    expect(result!.label).toBe('Business Report');
  });

  it('returns undefined for unknown id', () => {
    const result = getDocType('nonexistent' as never);
    expect(result).toBeUndefined();
  });

  it('returns custom type', () => {
    const result = getDocType('custom');
    expect(result).toBeDefined();
    expect(result!.label).toBe('Custom Document');
  });
});
