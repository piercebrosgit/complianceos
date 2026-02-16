import { describe, it, expect } from 'vitest';
import { computeWordDiff } from '@/lib/utils/text-diff';

describe('computeWordDiff', () => {
  it('returns equal for identical strings', () => {
    const result = computeWordDiff('hello world', 'hello world');
    expect(result.every((s) => s.type === 'equal')).toBe(true);
    expect(result.map((s) => s.text).join('')).toContain('hello');
  });

  it('detects added words', () => {
    const result = computeWordDiff('hello', 'hello world');
    const added = result.filter((s) => s.type === 'added');
    expect(added.length).toBeGreaterThan(0);
    expect(added.some((s) => s.text.includes('world'))).toBe(true);
  });

  it('detects removed words', () => {
    const result = computeWordDiff('hello world', 'hello');
    const removed = result.filter((s) => s.type === 'removed');
    expect(removed.length).toBeGreaterThan(0);
    expect(removed.some((s) => s.text.includes('world'))).toBe(true);
  });

  it('handles completely different strings', () => {
    const result = computeWordDiff('foo bar', 'baz qux');
    const removed = result.filter((s) => s.type === 'removed');
    const added = result.filter((s) => s.type === 'added');
    expect(removed.length).toBeGreaterThan(0);
    expect(added.length).toBeGreaterThan(0);
  });

  it('handles empty before string', () => {
    const result = computeWordDiff('', 'hello');
    const added = result.filter((s) => s.type === 'added');
    expect(added.length).toBeGreaterThan(0);
  });

  it('handles empty after string', () => {
    const result = computeWordDiff('hello', '');
    const removed = result.filter((s) => s.type === 'removed');
    expect(removed.length).toBeGreaterThan(0);
  });

  it('handles both empty strings', () => {
    const result = computeWordDiff('', '');
    expect(result).toEqual([]);
  });

  it('handles word replacement in the middle', () => {
    const result = computeWordDiff(
      'The quick brown fox',
      'The slow brown fox'
    );
    const removed = result.filter((s) => s.type === 'removed');
    const added = result.filter((s) => s.type === 'added');
    expect(removed.some((s) => s.text.includes('quick'))).toBe(true);
    expect(added.some((s) => s.text.includes('slow'))).toBe(true);
  });

  it('merges consecutive same-type segments', () => {
    const result = computeWordDiff('a b c', 'x y z');
    // All words differ, so should get merged removed + merged added
    // No two adjacent segments should have the same type
    for (let i = 1; i < result.length; i++) {
      expect(result[i].type).not.toBe(result[i - 1].type);
    }
  });
});
