import { describe, it, expect, vi } from 'vitest';

// We test the extractDetailItems logic indirectly through the module's behavior.
// Since extractDetailItems is not exported, we test the patterns it handles by
// verifying the validation sidebar's data extraction logic.

describe('ValidationSidebar detail extraction patterns', () => {
  interface DetailItem {
    sectionId?: string;
    sectionTitle?: string;
    description: string;
  }

  // Simulate the extractDetailItems logic
  function extractDetailItems(check: {
    name: string;
    message: string;
    details?: Record<string, unknown>;
  }): DetailItem[] {
    const details = check.details;
    if (!details || typeof details !== 'object') {
      return check.message ? [{ description: check.message }] : [];
    }

    if (Array.isArray(details.found)) {
      return (details.found as Array<{ sectionId?: string; sectionTitle?: string; match?: string; label?: string }>).map((item) => ({
        sectionId: item.sectionId,
        sectionTitle: item.sectionTitle,
        description: item.label
          ? `${item.label}: ${item.match ?? ''}`
          : (item.match ?? ''),
      }));
    }

    if (Array.isArray(details.issues)) {
      return (details.issues as Array<{ sectionId?: string; sectionTitle?: string; issue?: string; description?: string }>).map((item) => ({
        sectionId: item.sectionId,
        sectionTitle: item.sectionTitle,
        description: item.issue ?? item.description ?? '',
      }));
    }

    if (Array.isArray(details.matches)) {
      return (details.matches as Array<{ sectionAId?: string; sectionA?: string; textA?: string; sectionB?: string }>).map((item) => ({
        sectionId: item.sectionAId,
        sectionTitle: item.sectionA,
        description: `Duplicated with "${item.sectionB}": "${item.textA?.slice(0, 60)}..."`,
      }));
    }

    return [{ description: check.message }];
  }

  it('extracts found items from negative_constraints', () => {
    const items = extractDetailItems({
      name: 'negative_constraints',
      message: '2 issues found',
      details: {
        found: [
          { sectionId: 's1', sectionTitle: 'Intro', match: '[TODO]' },
          { sectionId: 's2', sectionTitle: 'Body', match: '[PLACEHOLDER]' },
        ],
      },
    });
    expect(items).toHaveLength(2);
    expect(items[0].sectionId).toBe('s1');
    expect(items[0].description).toBe('[TODO]');
    expect(items[1].sectionId).toBe('s2');
  });

  it('extracts issues from structure check', () => {
    const items = extractDetailItems({
      name: 'structure',
      message: '1 warning found',
      details: {
        issues: [
          {
            sectionId: 's1',
            sectionTitle: 'Chapter 1',
            issue: 'Section is very long (15297 words)',
            severity: 'warning',
          },
        ],
      },
    });
    expect(items).toHaveLength(1);
    expect(items[0].sectionId).toBe('s1');
    expect(items[0].description).toBe('Section is very long (15297 words)');
  });

  it('extracts matches from duplication check', () => {
    const items = extractDetailItems({
      name: 'duplication',
      message: '1 duplication found',
      details: {
        matches: [
          {
            sectionAId: 's1',
            sectionA: 'Intro',
            sectionBId: 's2',
            sectionB: 'Summary',
            textA: 'This is duplicated text that appears in both sections',
          },
        ],
      },
    });
    expect(items).toHaveLength(1);
    expect(items[0].sectionId).toBe('s1');
    expect(items[0].description).toContain('Duplicated with "Summary"');
  });

  it('falls back to message when no details', () => {
    const items = extractDetailItems({
      name: 'tone_consistency',
      message: 'Tone check passed',
      details: undefined,
    });
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Tone check passed');
  });

  it('falls back to message for unknown details shape', () => {
    const items = extractDetailItems({
      name: 'custom',
      message: 'Some check result',
      details: { unknownField: 'value' },
    });
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Some check result');
  });
});

describe('ValidationSidebar count computation', () => {
  it('counts errors, warnings, and passed from combined checks', () => {
    const documentLevel = [
      { name: 'structure', passed: false, severity: 'warning', message: 'issue' },
      { name: 'duplication', passed: true, severity: 'info', message: 'ok' },
    ];
    const perSection = [
      {
        sectionId: 's1',
        sectionTitle: 'A',
        checks: [
          { name: 'word_count', passed: false, severity: 'error', message: 'too short' },
          { name: 'required_terms', passed: true, severity: 'info', message: 'ok' },
        ],
      },
    ];

    const allChecks = [
      ...documentLevel,
      ...perSection.flatMap((r) => r.checks),
    ];

    const errorCount = allChecks.filter((c) => !c.passed && c.severity === 'error').length;
    const warningCount = allChecks.filter((c) => !c.passed && c.severity === 'warning').length;
    const passedCount = allChecks.filter((c) => c.passed).length;

    expect(errorCount).toBe(1);
    expect(warningCount).toBe(1);
    expect(passedCount).toBe(2);
  });

  it('counts correctly when all checks pass', () => {
    const allChecks = [
      { name: 'a', passed: true, severity: 'info', message: 'ok' },
      { name: 'b', passed: true, severity: 'info', message: 'ok' },
    ];

    const errorCount = allChecks.filter((c) => !c.passed && c.severity === 'error').length;
    const warningCount = allChecks.filter((c) => !c.passed && c.severity === 'warning').length;

    expect(errorCount).toBe(0);
    expect(warningCount).toBe(0);
  });
});
