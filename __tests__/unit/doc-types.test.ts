import { describe, it, expect } from 'vitest';
import { DOC_TYPES, getDocType } from '@/lib/constants/doc-types';

describe('DOC_TYPES', () => {
  it('has 9 document types', () => {
    expect(DOC_TYPES).toHaveLength(9);
  });

  it('includes all expected types', () => {
    const ids = DOC_TYPES.map((dt) => dt.id);
    expect(ids).toContain('policy');
    expect(ids).toContain('compliance');
    expect(ids).toContain('risk');
    expect(ids).toContain('contract');
    expect(ids).toContain('vendor');
    expect(ids).toContain('report');
    expect(ids).toContain('questionnaire');
    expect(ids).toContain('process');
    expect(ids).toContain('general');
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
    const result = getDocType('policy');
    expect(result).toBeDefined();
    expect(result!.label).toBe('Policies');
  });

  it('returns undefined for unknown id', () => {
    const result = getDocType('nonexistent' as never);
    expect(result).toBeUndefined();
  });

  it('returns general type', () => {
    const result = getDocType('general');
    expect(result).toBeDefined();
    expect(result!.label).toBe('General');
  });
});
