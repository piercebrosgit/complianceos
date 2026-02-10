import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export function getGeminiClient(apiKey?: string): GoogleGenerativeAI {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');

  if (!genAI || apiKey) {
    genAI = new GoogleGenerativeAI(key);
  }
  return genAI;
}

export async function generateContent(
  prompt: string,
  options?: {
    apiKey?: string;
    model?: string;
    maxOutputTokens?: number;
    temperature?: number;
    systemInstruction?: string;
  }
): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
  const client = getGeminiClient(options?.apiKey);
  const model = client.getGenerativeModel({
    model: options?.model ?? 'gemini-2.5-flash-preview-05-20',
    systemInstruction: options?.systemInstruction,
    generationConfig: {
      maxOutputTokens: options?.maxOutputTokens ?? 8192,
      temperature: options?.temperature ?? 0.7,
    },
  });

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();
  const usage = response.usageMetadata;

  return {
    text,
    promptTokens: usage?.promptTokenCount ?? 0,
    completionTokens: usage?.candidatesTokenCount ?? 0,
  };
}

export async function generateJSON<T>(
  prompt: string,
  options?: {
    apiKey?: string;
    model?: string;
    maxOutputTokens?: number;
    temperature?: number;
    systemInstruction?: string;
  }
): Promise<{ data: T; promptTokens: number; completionTokens: number }> {
  const client = getGeminiClient(options?.apiKey);
  const model = client.getGenerativeModel({
    model: options?.model ?? 'gemini-2.5-flash-preview-05-20',
    systemInstruction: options?.systemInstruction,
    generationConfig: {
      maxOutputTokens: options?.maxOutputTokens ?? 8192,
      temperature: options?.temperature ?? 0.3,
      responseMimeType: 'application/json',
    },
  });

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();
  const usage = response.usageMetadata;

  return {
    data: JSON.parse(text) as T,
    promptTokens: usage?.promptTokenCount ?? 0,
    completionTokens: usage?.candidatesTokenCount ?? 0,
  };
}
