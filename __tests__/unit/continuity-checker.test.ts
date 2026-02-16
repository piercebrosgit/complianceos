import { describe, it, expect, vi } from 'vitest';

// Mock the AI module since we can't call Gemini in tests
vi.mock('@/lib/ai/gemini', () => ({
  generateContent: vi.fn().mockResolvedValue({
    text: '[]',
    promptTokens: 100,
    completionTokens: 50,
  }),
}));

vi.mock('@/lib/ai/prompts/continuity', () => ({
  buildContinuityPrompt: vi.fn().mockReturnValue('mock prompt'),
}));

import { checkContinuity } from '@/lib/validation/continuity-checker';
import { generateContent } from '@/lib/ai/gemini';

describe('checkContinuity', () => {
  const mockDso = {
    glossary: { API: 'Application Programming Interface' },
    entities: {},
    crossRefs: [],
    styleFingerprint: { tone: 'formal', formality: 0.8, technicalLevel: 0.7, voice: 'active' },
    chapterSummaries: {},
    topicsCovered: [],
    factUsage: {},
  };

  it('returns passed=true when no issues found', async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: '[]',
      promptTokens: 100,
      completionTokens: 50,
    });

    const result = await checkContinuity(
      'The API enables seamless integration.',
      'Integration Guide',
      mockDso,
      'test-api-key'
    );

    expect(result.passed).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('returns passed=false when contradictions found', async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: JSON.stringify([
        {
          type: 'contradiction',
          severity: 'error',
          description: 'Section says API is REST but earlier it was described as GraphQL',
          suggestion: 'Use consistent API protocol terminology',
        },
      ]),
      promptTokens: 200,
      completionTokens: 100,
    });

    const result = await checkContinuity(
      'The REST API provides endpoints for...',
      'API Reference',
      mockDso,
      'test-api-key'
    );

    expect(result.passed).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].type).toBe('contradiction');
    expect(result.issues[0].severity).toBe('error');
  });

  it('returns passed=true with warnings only', async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: JSON.stringify([
        {
          type: 'terminology_drift',
          severity: 'warning',
          description: 'Uses "client" instead of previously established "customer"',
          suggestion: 'Use "customer" consistently',
        },
      ]),
      promptTokens: 150,
      completionTokens: 80,
    });

    const result = await checkContinuity(
      'The client can access the dashboard.',
      'User Guide',
      mockDso,
      'test-api-key'
    );

    expect(result.passed).toBe(true); // Warnings don't fail
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].type).toBe('terminology_drift');
  });

  it('handles API errors gracefully', async () => {
    vi.mocked(generateContent).mockRejectedValueOnce(new Error('API quota exceeded'));

    const result = await checkContinuity(
      'Some content.',
      'Test Section',
      mockDso,
      'test-api-key'
    );

    expect(result.passed).toBe(true);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].type).toBe('forgotten_context');
    expect(result.issues[0].severity).toBe('warning');
    expect(result.issues[0].description).toContain('error');
  });

  it('handles malformed JSON response', async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: 'No issues found. All consistent.',
      promptTokens: 100,
      completionTokens: 30,
    });

    const result = await checkContinuity(
      'Well-written content.',
      'Good Section',
      mockDso,
      'test-api-key'
    );

    // Should pass since text parsing finds "no issues" / "all consistent"
    expect(result.passed).toBe(true);
  });

  it('parses text-based tone shift detection', async () => {
    vi.mocked(generateContent).mockResolvedValueOnce({
      text: 'The tone shifts dramatically from formal to casual in the third paragraph.',
      promptTokens: 100,
      completionTokens: 30,
    });

    const result = await checkContinuity(
      'Hey guys, check out this awesome feature!',
      'Feature Docs',
      mockDso,
      'test-api-key'
    );

    // Text parser should catch "tone" keyword
    const toneIssues = result.issues.filter((i) => i.type === 'tone_shift');
    expect(toneIssues.length).toBeGreaterThanOrEqual(1);
  });
});
