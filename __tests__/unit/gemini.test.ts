import { describe, it, expect, vi, beforeEach } from 'vitest';

// Use vi.hoisted so mocks are available in the vi.mock factory (which is hoisted)
const { mockGenerateContent, mockGetGenerativeModel } = vi.hoisted(() => {
  return {
    mockGenerateContent: vi.fn(),
    mockGetGenerativeModel: vi.fn(),
  };
});

vi.mock('@google/generative-ai', () => {
  class MockGoogleGenerativeAI {
    constructor(_apiKey: string) {}
    getGenerativeModel(...args: unknown[]) {
      return mockGetGenerativeModel(...args);
    }
  }
  return { GoogleGenerativeAI: MockGoogleGenerativeAI };
});

import { getGeminiClient, generateContent, generateJSON } from '@/lib/ai/gemini';

describe('getGeminiClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-api-key';
  });

  it('throws when no API key is set', () => {
    delete process.env.GEMINI_API_KEY;
    expect(() => getGeminiClient()).toThrow('GEMINI_API_KEY is not set');
  });

  it('creates client with env API key', () => {
    const client = getGeminiClient();
    expect(client).toBeDefined();
  });

  it('creates client with explicit API key', () => {
    const client = getGeminiClient('explicit-key');
    expect(client).toBeDefined();
  });
});

describe('generateContent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-api-key';

    mockGetGenerativeModel.mockReturnValue({
      generateContent: mockGenerateContent,
    });

    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => 'Generated text response',
        usageMetadata: {
          promptTokenCount: 100,
          candidatesTokenCount: 50,
        },
      },
    });
  });

  it('generates text content', async () => {
    const result = await generateContent('Write a paragraph about AI');
    expect(result.text).toBe('Generated text response');
    expect(result.promptTokens).toBe(100);
    expect(result.completionTokens).toBe(50);
  });

  it('passes custom model options', async () => {
    await generateContent('Test prompt', {
      model: 'gemini-2.0-flash',
      maxOutputTokens: 4096,
      temperature: 0.5,
      systemInstruction: 'Be concise',
    });

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-2.0-flash',
        systemInstruction: 'Be concise',
      })
    );
  });

  it('uses default model when not specified', async () => {
    await generateContent('Test prompt');

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gemini-2.5-flash-preview-05-20',
      })
    );
  });

  it('handles missing usage metadata', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => 'Response',
        usageMetadata: undefined,
      },
    });

    const result = await generateContent('Test');
    expect(result.promptTokens).toBe(0);
    expect(result.completionTokens).toBe(0);
  });
});

describe('generateJSON', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-api-key';

    mockGetGenerativeModel.mockReturnValue({
      generateContent: mockGenerateContent,
    });
  });

  it('parses JSON response', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => JSON.stringify({ name: 'test', value: 42 }),
        usageMetadata: {
          promptTokenCount: 200,
          candidatesTokenCount: 100,
        },
      },
    });

    const result = await generateJSON<{ name: string; value: number }>('Generate JSON');
    expect(result.data).toEqual({ name: 'test', value: 42 });
    expect(result.promptTokens).toBe(200);
    expect(result.completionTokens).toBe(100);
  });

  it('throws on invalid JSON response', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => 'not valid json',
        usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 20 },
      },
    });

    await expect(generateJSON('Generate JSON')).rejects.toThrow();
  });

  it('configures JSON response MIME type', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => '{"key": "value"}',
        usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 20 },
      },
    });

    await generateJSON('Generate JSON');

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      expect.objectContaining({
        generationConfig: expect.objectContaining({
          responseMimeType: 'application/json',
        }),
      })
    );
  });

  it('uses lower temperature for JSON by default', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => '{}',
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
      },
    });

    await generateJSON('Generate JSON');

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      expect.objectContaining({
        generationConfig: expect.objectContaining({
          temperature: 0.3,
        }),
      })
    );
  });
});
