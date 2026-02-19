import { describe, it, expect } from 'vitest';
import {
  checkStructure,
  checkSectionLength,
  checkDuplication,
  checkIncompleteContent,
} from '@/lib/validation/universal-checks';
import type { StructureIssue, IncompleteContentMatch, DuplicationMatch } from '@/lib/validation/universal-checks';

describe('checkStructure with sectionId', () => {
  it('includes sectionId in issues for empty sections', () => {
    const result = checkStructure([
      { id: 'sec-1', title: 'Introduction', content: '', depth: 1 },
    ]);
    expect(result.passed).toBe(false);
    const issues = (result.details as { issues: StructureIssue[] }).issues;
    expect(issues).toHaveLength(1);
    expect(issues[0].sectionId).toBe('sec-1');
    expect(issues[0].sectionTitle).toBe('Introduction');
    expect(issues[0].issue).toContain('empty');
  });

  it('passes for non-empty sections without structural issues', () => {
    const content = Array(100).fill('word').join(' ');
    const result = checkStructure([
      { id: 'sec-2', title: 'Summary', content, depth: 1 },
    ]);
    expect(result.passed).toBe(true);
  });

  it('checkSectionLength includes sectionId for short sections', () => {
    const result = checkSectionLength(
      [{ id: 'sec-2', title: 'Summary', content: 'A few words only.', depth: 1 }],
      { minWords: 50, maxWords: 3000 }
    );
    expect(result.passed).toBe(false);
    const issues = (result.details as { issues: StructureIssue[] }).issues;
    expect(issues[0].sectionId).toBe('sec-2');
    expect(issues[0].issue).toContain('short');
  });

  it('checkSectionLength includes sectionId for long sections', () => {
    const longContent = Array(3001).fill('word').join(' ');
    const result = checkSectionLength(
      [{ id: 'sec-3', title: 'Details', content: longContent, depth: 1 }],
      { minWords: 50, maxWords: 3000 }
    );
    expect(result.passed).toBe(false);
    const issues = (result.details as { issues: StructureIssue[] }).issues;
    expect(issues[0].sectionId).toBe('sec-3');
    expect(issues[0].issue).toContain('long');
  });

  it('includes sectionId for heading depth jumps', () => {
    const normalContent = Array(100).fill('word').join(' ');
    const result = checkStructure([
      { id: 'sec-a', title: 'Chapter', content: normalContent, depth: 1 },
      { id: 'sec-b', title: 'Subsub', content: normalContent, depth: 4 },
    ]);
    expect(result.passed).toBe(false);
    const issues = (result.details as { issues: StructureIssue[] }).issues;
    const jumpIssue = issues.find((i) => i.issue.includes('depth'));
    expect(jumpIssue).toBeDefined();
    expect(jumpIssue!.sectionId).toBe('sec-b');
  });

  it('passes for well-structured sections', () => {
    const content = Array(100).fill('word').join(' ');
    const result = checkStructure([
      { id: 'sec-1', title: 'Intro', content, depth: 1 },
      { id: 'sec-2', title: 'Body', content, depth: 2 },
    ]);
    expect(result.passed).toBe(true);
  });

  it('works without id field (backward compat)', () => {
    const result = checkStructure([
      { title: 'Intro', content: '', depth: 1 },
    ]);
    expect(result.passed).toBe(false);
    const issues = (result.details as { issues: StructureIssue[] }).issues;
    expect(issues[0].sectionId).toBeUndefined();
  });
});

describe('checkDuplication with sectionId', () => {
  it('includes section IDs in duplication matches', () => {
    const sharedText = 'The quarterly revenue analysis demonstrates significant growth potential in the emerging market sectors during this period. ' +
      'Market analysts have noted the substantial improvement in key performance indicators across all business units.';
    const result = checkDuplication([
      { id: 'dup-1', title: 'Section A', content: sharedText },
      { id: 'dup-2', title: 'Section B', content: sharedText },
    ]);
    expect(result.passed).toBe(false);
    const matches = (result.details as { matches: DuplicationMatch[] }).matches;
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].sectionAId).toBe('dup-1');
    expect(matches[0].sectionBId).toBe('dup-2');
  });

  it('passes when sections are different', () => {
    const result = checkDuplication([
      { id: 's1', title: 'A', content: 'This section discusses revenue and financial performance in detail.' },
      { id: 's2', title: 'B', content: 'The technical architecture uses microservices with event-driven patterns.' },
    ]);
    expect(result.passed).toBe(true);
  });
});

describe('checkIncompleteContent with sectionId', () => {
  it('includes sectionId for TODO markers', () => {
    const result = checkIncompleteContent([
      { id: 'inc-1', title: 'Draft', content: 'This section needs work. TODO add more data here.' },
    ]);
    expect(result.passed).toBe(false);
    const found = (result.details as { found: IncompleteContentMatch[] }).found;
    expect(found.length).toBeGreaterThan(0);
    expect(found[0].sectionId).toBe('inc-1');
    expect(found[0].sectionTitle).toBe('Draft');
  });

  it('includes sectionId for trailing ellipsis', () => {
    const result = checkIncompleteContent([
      { id: 'inc-2', title: 'Incomplete', content: 'The analysis shows...' },
    ]);
    expect(result.passed).toBe(false);
    const found = (result.details as { found: IncompleteContentMatch[] }).found;
    expect(found[0].sectionId).toBe('inc-2');
  });

  it('includes sectionId for unclosed parentheticals', () => {
    const result = checkIncompleteContent([
      { id: 'inc-3', title: 'Parens', content: 'Revenue grew (by 15% and continued onward.' },
    ]);
    expect(result.passed).toBe(false);
    const found = (result.details as { found: IncompleteContentMatch[] }).found;
    const parenIssue = found.find((f) => f.label === 'Unclosed parenthetical');
    expect(parenIssue).toBeDefined();
    expect(parenIssue!.sectionId).toBe('inc-3');
  });

  it('passes for clean content', () => {
    const result = checkIncompleteContent([
      { id: 'clean', title: 'Good', content: 'This is a complete section with proper punctuation.' },
    ]);
    expect(result.passed).toBe(true);
  });

  it('works without id field', () => {
    const result = checkIncompleteContent([
      { title: 'NoId', content: 'TODO fix this section.' },
    ]);
    expect(result.passed).toBe(false);
    const found = (result.details as { found: IncompleteContentMatch[] }).found;
    expect(found[0].sectionId).toBeUndefined();
  });
});
