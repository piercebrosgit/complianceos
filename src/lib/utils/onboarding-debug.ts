/**
 * Client-side debug logger for the onboarding process.
 * Sends structured log entries to /api/v1/debug/log (fire-and-forget).
 * Also logs to browser console for immediate visibility.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  source: string
  message: string
  data?: Record<string, unknown>
}

// Batch buffer — flushes every 500ms or when 10 entries accumulate
let buffer: LogEntry[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null

function scheduleFlush() {
  if (flushTimer) return
  flushTimer = setTimeout(flush, 500)
}

function flush() {
  flushTimer = null
  if (buffer.length === 0) return
  const entries = buffer.splice(0)
  fetch('/api/v1/debug/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entries),
  }).catch(() => {
    // Fire-and-forget — never break the app
  })
}

function send(entry: LogEntry) {
  // Console output for immediate visibility
  const prefix = `[ONBOARDING:${entry.source}]`
  const args = entry.data ? [prefix, entry.message, entry.data] : [prefix, entry.message]
  switch (entry.level) {
    case 'error': console.error(...args); break
    case 'warn': console.warn(...args); break
    default: console.log(...args)
  }

  // Buffer for server
  buffer.push(entry)
  if (buffer.length >= 10) {
    flush()
  } else {
    scheduleFlush()
  }
}

/**
 * Create a scoped logger for a specific source (e.g., 'onboarding-page', 'step-org').
 */
export function createOnboardingLogger(source: string) {
  return {
    debug(message: string, data?: Record<string, unknown>) {
      send({ level: 'debug', source, message, data })
    },
    info(message: string, data?: Record<string, unknown>) {
      send({ level: 'info', source, message, data })
    },
    warn(message: string, data?: Record<string, unknown>) {
      send({ level: 'warn', source, message, data })
    },
    error(message: string, data?: Record<string, unknown>) {
      send({ level: 'error', source, message, data })
    },
  }
}

// Flush on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flush)
}
