import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatTokens,
  formatFileSize,
  truncate,
  slugify,
  pluralize,
} from '@/lib/utils/formatting';

describe('formatDate', () => {
  it('formats a date string', () => {
    const result = formatDate('2025-06-15T10:30:00Z');
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
    // Should contain the year
    expect(result).toContain('2025');
  });

  it('formats a Date object', () => {
    const result = formatDate(new Date('2025-06-15'));
    expect(result).toBeTruthy();
  });

  it('handles invalid date gracefully', () => {
    const result = formatDate('not-a-date');
    expect(typeof result).toBe('string');
  });
});

describe('formatDateTime', () => {
  it('formats a date with time', () => {
    const result = formatDateTime('2025-06-15T10:30:00Z');
    expect(result).toBeTruthy();
    expect(result).toContain('2025');
  });
});

describe('formatRelativeTime', () => {
  it('returns "just now" for recent times', () => {
    const now = new Date().toISOString();
    const result = formatRelativeTime(now);
    expect(result).toBe('just now');
  });

  it('returns minutes ago', () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const result = formatRelativeTime(fiveMinAgo);
    expect(result).toBe('5m ago');
  });

  it('returns hours ago', () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const result = formatRelativeTime(twoHoursAgo);
    expect(result).toBe('2h ago');
  });

  it('returns days ago', () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const result = formatRelativeTime(threeDaysAgo);
    expect(result).toBe('3d ago');
  });

  it('returns full date for old dates', () => {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const result = formatRelativeTime(twoWeeksAgo);
    expect(result).toContain('202');
  });
});

describe('formatTokens', () => {
  it('formats small numbers directly', () => {
    expect(formatTokens(500)).toBe('500');
  });

  it('formats thousands with K suffix', () => {
    expect(formatTokens(12500)).toBe('12.5K');
  });

  it('formats millions with M suffix', () => {
    expect(formatTokens(1500000)).toBe('1.50M');
  });

  it('handles zero', () => {
    expect(formatTokens(0)).toBe('0');
  });

  it('handles exact thousands', () => {
    expect(formatTokens(1000)).toBe('1.0K');
  });
});

describe('formatFileSize', () => {
  it('formats bytes', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('formats kilobytes', () => {
    expect(formatFileSize(1536)).toBe('1.5 KB');
  });

  it('formats megabytes', () => {
    expect(formatFileSize(5242880)).toBe('5.0 MB');
  });

  it('handles zero', () => {
    expect(formatFileSize(0)).toBe('0 B');
  });

  it('formats gigabytes', () => {
    expect(formatFileSize(2147483648)).toBe('2.0 GB');
  });
});

describe('truncate', () => {
  it('returns short strings unchanged', () => {
    expect(truncate('Hello', 10)).toBe('Hello');
  });

  it('truncates long strings with ellipsis', () => {
    const result = truncate('This is a very long string that should be truncated', 20);
    expect(result).toHaveLength(20);
    expect(result).toContain('...');
    expect(result).toBe('This is a very lo...');
  });

  it('handles exact length', () => {
    expect(truncate('12345', 5)).toBe('12345');
  });

  it('handles single character max', () => {
    const result = truncate('Hello World', 4);
    expect(result).toHaveLength(4);
  });
});

describe('slugify', () => {
  it('converts to lowercase', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });

  it('replaces spaces with hyphens', () => {
    expect(slugify('my document title')).toBe('my-document-title');
  });

  it('removes special characters', () => {
    const result = slugify("What's the Plan?");
    expect(result).not.toContain("'");
    expect(result).not.toContain('?');
    expect(result).toBe('whats-the-plan');
  });

  it('handles multiple consecutive spaces', () => {
    const result = slugify('hello   world');
    expect(result).toBe('hello-world');
    expect(result).not.toContain('--');
  });

  it('handles underscores', () => {
    const result = slugify('hello_world');
    expect(result).toBe('hello-world');
  });
});

describe('pluralize', () => {
  it('returns singular for count 1', () => {
    expect(pluralize(1, 'document')).toBe('document');
  });

  it('returns plural for count 0', () => {
    expect(pluralize(0, 'document')).toBe('documents');
  });

  it('returns plural for count > 1', () => {
    expect(pluralize(5, 'document')).toBe('documents');
  });

  it('uses custom plural when provided', () => {
    expect(pluralize(2, 'person', 'people')).toBe('people');
  });
});
