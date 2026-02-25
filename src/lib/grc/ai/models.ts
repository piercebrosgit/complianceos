import { createAdminClient } from '@/lib/supabase/admin'
import { debugLog } from '@/lib/utils/debug-logger'

const SRC = 'ai/models'

export type ModelFunction = 'policy_generation' | 'website_scan' | 'questionnaire_answer' | 'contract_analysis' | 'gap_analysis' | 'compliance_screen' | 'compliance_analysis' | 'compliance_review' | 'feed_classification' | 'requirement_extraction' | 'inline_edit' | 'document_chat'

const FALLBACK_MODELS: Record<ModelFunction, { model_id: string; temperature: number; max_tokens: number }> = {
  policy_generation:    { model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 16384 },
  website_scan:         { model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 2000 },
  questionnaire_answer: { model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  contract_analysis:    { model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  gap_analysis:         { model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 8192 },
  compliance_screen:    { model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 500 },
  compliance_analysis:  { model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 4096 },
  compliance_review:    { model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 8192 },
  feed_classification:  { model_id: 'google/gemini-2.5-flash-lite', temperature: 0.1, max_tokens: 500 },
  requirement_extraction: { model_id: 'google/gemini-2.5-flash', temperature: 0.3, max_tokens: 4096 },
  inline_edit:          { model_id: 'google/gemini-2.5-flash', temperature: 0.4, max_tokens: 2048 },
  document_chat:        { model_id: 'google/gemini-2.5-flash', temperature: 0.7, max_tokens: 4096 },
}

export interface ModelConfig {
  function_name: string
  display_name: string
  model_id: string
  temperature: number
  max_tokens: number
}

let configCache: Record<string, ModelConfig> | null = null
let cacheTimestamp = 0
const CACHE_TTL = 5 * 60 * 1000

export async function getModelConfig(fn: ModelFunction): Promise<ModelConfig> {
  const now = Date.now()
  if (configCache && (now - cacheTimestamp) < CACHE_TTL) {
    const cached = configCache[fn] || fallbackConfig(fn)
    debugLog.debug(SRC, `getModelConfig (cached): ${fn}`, { model_id: cached.model_id })
    return cached
  }

  debugLog.info(SRC, `getModelConfig: fetching from DB for ${fn}`)
  try {
    const supabase = createAdminClient()
    const { data, error }: any = await supabase
      .from('grc_model_configs' as any)
      .select('function_name, display_name, model_id, temperature, max_tokens')

    if (error || !data) {
      debugLog.warn(SRC, 'Failed to fetch model configs from DB, using fallbacks', {
        error: error?.message,
      })
      const fb = fallbackConfig(fn)
      debugLog.info(SRC, `Using fallback config for ${fn}`, { model_id: fb.model_id })
      return fb
    }

    debugLog.info(SRC, `Model configs fetched from DB`, { count: data.length })
    configCache = {}
    for (const row of data as ModelConfig[]) {
      row.model_id = fixStaleModelId(row.model_id)
      configCache[row.function_name] = row
    }
    cacheTimestamp = now

    const result = configCache[fn] || fallbackConfig(fn)
    debugLog.info(SRC, `getModelConfig resolved: ${fn}`, {
      model_id: result.model_id,
      temperature: result.temperature,
      max_tokens: result.max_tokens,
    })
    return result
  } catch (err) {
    debugLog.error(SRC, 'Error fetching model config', {
      error: err instanceof Error ? err.message : String(err),
    })
    return fallbackConfig(fn)
  }
}

/** Replace deprecated Gemini 2.0 model IDs with their 2.5 equivalents */
function fixStaleModelId(modelId: string): string {
  return modelId
    .replace('gemini-2.0-flash-lite', 'gemini-2.5-flash-lite')
    .replace('gemini-2.0-flash', 'gemini-2.5-flash')
}

function fallbackConfig(fn: ModelFunction): ModelConfig {
  const fb = FALLBACK_MODELS[fn] || FALLBACK_MODELS.policy_generation
  return {
    function_name: fn,
    display_name: fn,
    model_id: fb.model_id,
    temperature: fb.temperature,
    max_tokens: fb.max_tokens,
  }
}

export function invalidateConfigCache() {
  configCache = null
  cacheTimestamp = 0
}

export async function callOpenRouter(
  modelId: string,
  prompt: string,
  opts?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    debugLog.error(SRC, 'OPENROUTER_API_KEY is not set!')
    throw new Error('OPENROUTER_API_KEY is not set')
  }

  debugLog.info(SRC, 'callOpenRouter — start', {
    modelId,
    temperature: opts?.temperature ?? 0.7,
    maxTokens: opts?.maxTokens ?? 8192,
    promptLength: prompt.length,
    hasApiKey: !!apiKey,
    apiKeyPrefix: apiKey.slice(0, 8) + '...',
  })

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 120_000) // 2 min for long policy docs
  const startTime = Date.now()

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': 'GRC-in-a-Box',
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: 'user', content: prompt }],
        temperature: opts?.temperature ?? 0.7,
        max_tokens: opts?.maxTokens ?? 8192,
      }),
      signal: controller.signal,
    })

    const duration = Date.now() - startTime

    if (!res.ok) {
      const body = await res.text()
      debugLog.error(SRC, 'callOpenRouter — API error', {
        status: res.status,
        statusText: res.statusText,
        body: body.slice(0, 500),
        durationMs: duration,
        modelId,
      })
      throw new Error(`OpenRouter ${res.status}: ${body}`)
    }

    const json = await res.json()
    const text = json.choices?.[0]?.message?.content
    const usage = json.usage

    debugLog.info(SRC, 'callOpenRouter — success', {
      modelId,
      durationMs: duration,
      durationSec: Math.round(duration / 1000),
      responseLength: text?.length || 0,
      promptTokens: usage?.prompt_tokens,
      completionTokens: usage?.completion_tokens,
      totalTokens: usage?.total_tokens,
      finishReason: json.choices?.[0]?.finish_reason,
    })

    if (!text) {
      debugLog.error(SRC, 'callOpenRouter — empty response', {
        fullResponse: JSON.stringify(json).slice(0, 500),
      })
      throw new Error('OpenRouter returned empty response')
    }
    return text
  } catch (err) {
    const duration = Date.now() - startTime
    if (err instanceof Error && err.name === 'AbortError') {
      debugLog.error(SRC, 'callOpenRouter — TIMEOUT (60s)', { modelId, durationMs: duration })
    } else {
      debugLog.error(SRC, 'callOpenRouter — exception', {
        modelId,
        error: err instanceof Error ? err.message : String(err),
        durationMs: duration,
      })
    }
    throw err
  } finally {
    clearTimeout(timeout)
  }
}

export async function generateContent(
  fn: ModelFunction,
  prompt: string,
  opts?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  debugLog.info(SRC, `generateContent called: ${fn}`, { promptLength: prompt.length })
  const config = await getModelConfig(fn)
  debugLog.info(SRC, `generateContent — resolved config`, {
    fn,
    model_id: config.model_id,
    temperature: opts?.temperature ?? config.temperature,
    maxTokens: opts?.maxTokens ?? config.max_tokens,
  })
  return callOpenRouter(config.model_id, prompt, {
    temperature: opts?.temperature ?? config.temperature,
    maxTokens: opts?.maxTokens ?? config.max_tokens,
  })
}
