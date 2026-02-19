import { GoogleGenerativeAI } from "@google/generative-ai";
import { logUsage, type UsageContext } from "@/lib/utils/usage-logger";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 5_000;

let defaultClient: GoogleGenerativeAI | null = null;
const clientCache = new Map<string, GoogleGenerativeAI>();

export function getGeminiClient(apiKey?: string): GoogleGenerativeAI {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  // Custom API key: return a per-key cached instance to avoid race conditions
  if (apiKey) {
    let client = clientCache.get(apiKey);
    if (!client) {
      client = new GoogleGenerativeAI(apiKey);
      clientCache.set(apiKey, client);
    }
    return client;
  }

  // Default env-var key: use the module-level singleton
  if (!defaultClient) {
    defaultClient = new GoogleGenerativeAI(key);
  }
  return defaultClient;
}

function isRetryableError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.message.includes("429") ||
    err.message.includes("Too Many Requests") ||
    err.message.includes("503") ||
    err.message.includes("overloaded")
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

function logUsageIfNeeded(
  options: GeminiOptions | undefined,
  modelName: string,
  promptTokens: number,
  completionTokens: number
) {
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
}

export async function generateContent(
  prompt: string,
  options?: GeminiOptions
): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
  const modelName = options?.model ?? "gemini-2.5-flash-lite";
  const client = getGeminiClient(options?.apiKey);
  const model = client.getGenerativeModel({
    model: modelName,
    systemInstruction: options?.systemInstruction,
    generationConfig: {
      maxOutputTokens: options?.maxOutputTokens ?? 8192,
      temperature: options?.temperature ?? 0.7,
    },
  });

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();
      const usage = response.usageMetadata;

      const promptTokens = usage?.promptTokenCount ?? 0;
      const completionTokens = usage?.candidatesTokenCount ?? 0;

      logUsageIfNeeded(options, modelName, promptTokens, completionTokens);

      return { text, promptTokens, completionTokens };
    } catch (err) {
      lastError = err;
      if (isRetryableError(err) && attempt < MAX_RETRIES) {
        await sleep(BASE_DELAY_MS * 2 ** attempt);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function generateJSON<T>(
  prompt: string,
  options?: GeminiOptions
): Promise<{ data: T; promptTokens: number; completionTokens: number }> {
  const modelName = options?.model ?? "gemini-2.5-flash-lite";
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

  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();
      const usage = response.usageMetadata;
      const finishReason =
        response.candidates?.[0]?.finishReason;

      const promptTokens = usage?.promptTokenCount ?? 0;
      const completionTokens = usage?.candidatesTokenCount ?? 0;

      logUsageIfNeeded(options, modelName, promptTokens, completionTokens);

      // If the model hit the token limit, the JSON is truncated and un-parseable
      if (finishReason === "MAX_TOKENS") {
        throw new Error(
          "Gemini response was truncated (hit maxOutputTokens). Increase the limit or request a shorter response."
        );
      }

      let parsed: T;
      try {
        parsed = JSON.parse(text) as T;
      } catch (parseErr) {
        throw new Error(
          `Gemini returned invalid JSON: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`
        );
      }

      return {
        data: parsed,
        promptTokens,
        completionTokens,
      };
    } catch (err) {
      lastError = err;
      if (isRetryableError(err) && attempt < MAX_RETRIES) {
        await sleep(BASE_DELAY_MS * 2 ** attempt);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
