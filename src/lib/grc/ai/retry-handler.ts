export interface RetryConfig {
  maxRetries?: number
  initialDelayMs?: number
  maxDelayMs?: number
  backoffMultiplier?: number
  retryableStatusCodes?: number[]
}

const DEFAULT_CONFIG: Required<RetryConfig> = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableStatusCodes: [503, 429, 500, 502, 504],
}

function isRetryableError(error: any): boolean {
  // Timeout / abort errors are retryable
  if (error?.name === 'AbortError' || error?.message?.includes('aborted')) {
    return true
  }
  if (error?.message) {
    const message = error.message.toLowerCase()
    if (message.includes('overloaded') ||
        message.includes('service unavailable') ||
        message.includes('try again later') ||
        message.includes('rate limit') ||
        message.includes('503') ||
        message.includes('429')) {
      return true
    }
  }
  if (error?.status) {
    return DEFAULT_CONFIG.retryableStatusCodes.includes(error.status)
  }
  if (error?.code === 'ECONNRESET' || error?.code === 'ETIMEDOUT') {
    return true
  }
  return false
}

function calculateDelay(attempt: number, config: Required<RetryConfig>): number {
  const delay = config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt - 1)
  return Math.min(delay, config.maxDelayMs)
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  // Dynamic import to avoid circular deps and client-side issues
  let debugLog: any = null
  try {
    debugLog = (await import('@/lib/utils/debug-logger')).debugLog
  } catch { /* ok if not available */ }

  const finalConfig = { ...DEFAULT_CONFIG, ...config }
  let lastError: any = null

  for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
    try {
      debugLog?.info('ai/retry', `Attempt ${attempt}/${finalConfig.maxRetries}`)
      return await fn()
    } catch (error: any) {
      lastError = error
      const retryable = isRetryableError(error)
      debugLog?.warn('ai/retry', `Attempt ${attempt} failed`, {
        error: error.message,
        retryable,
        attempt,
        maxRetries: finalConfig.maxRetries,
      })

      if (!retryable) throw error
      if (attempt === finalConfig.maxRetries) {
        debugLog?.error('ai/retry', `All ${finalConfig.maxRetries} retries exhausted`, {
          error: error.message,
        })
        console.error(`Model request failed after ${finalConfig.maxRetries} retries`)
        throw error
      }
      const delay = calculateDelay(attempt, finalConfig)
      debugLog?.info('ai/retry', `Retrying in ${delay}ms...`, { delay, attempt })
      console.log(`Model overloaded, retrying in ${delay}ms (attempt ${attempt}/${finalConfig.maxRetries})...`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw lastError || new Error('Retry failed')
}
