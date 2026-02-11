import { GoogleGenerativeAI } from "@google/generative-ai";
import { logUsage, type UsageContext } from "@/lib/utils/usage-logger";

let genAI: GoogleGenerativeAI | null = null;

export function getGeminiClient(apiKey?: string): GoogleGenerativeAI {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  if (!genAI || apiKey) {
    genAI = new GoogleGenerativeAI(key);
  }
  return genAI;
}

export interface GeminiOptions {
  apiKey?: string;
  model?: string;
  maxOutputTokens?: number;
  temperature?: number;
  systemInstruction?: string;
  /** When provided, usage is automatically logged to usage_logs */
  usage?: UsageContext;
}

export async function generateContent(
  prompt: string,
  options?: GeminiOptions
): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
  const modelName = options?.model ?? "gemini-2.5-flash-preview-05-20";
  const client = getGeminiClient(options?.apiKey);
  const model = client.getGenerativeModel({
    model: modelName,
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

  const promptTokens = usage?.promptTokenCount ?? 0;
  const completionTokens = usage?.candidatesTokenCount ?? 0;

  // Auto-log usage if context is provided
  if (options?.usage) {
    logUsage({
      org_id: options.usage.org_id,
      user_id: options.usage.user_id,
      model_id: `gemini:${modelName}`,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      operation: options.usage.operation,
      job_id: options.usage.job_id,
      job_step_id: options.usage.job_step_id,
    });
  }

  return { text, promptTokens, completionTokens };
}

export async function generateJSON<T>(
  prompt: string,
  options?: GeminiOptions
): Promise<{ data: T; promptTokens: number; completionTokens: number }> {
  const modelName = options?.model ?? "gemini-2.5-flash-preview-05-20";
  const client = getGeminiClient(options?.apiKey);
  const model = client.getGenerativeModel({
    model: modelName,
    systemInstruction: options?.systemInstruction,
    generationConfig: {
      maxOutputTokens: options?.maxOutputTokens ?? 8192,
      temperature: options?.temperature ?? 0.3,
      responseMimeType: "application/json",
    },
  });

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();
  const usage = response.usageMetadata;

  const promptTokens = usage?.promptTokenCount ?? 0;
  const completionTokens = usage?.candidatesTokenCount ?? 0;

  // Auto-log usage if context is provided
  if (options?.usage) {
    logUsage({
      org_id: options.usage.org_id,
      user_id: options.usage.user_id,
      model_id: `gemini:${modelName}`,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      operation: options.usage.operation,
      job_id: options.usage.job_id,
      job_step_id: options.usage.job_step_id,
    });
  }

  return {
    data: JSON.parse(text) as T,
    promptTokens,
    completionTokens,
  };
}
