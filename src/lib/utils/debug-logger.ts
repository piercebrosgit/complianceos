/**
 * Debug file logger for onboarding process.
 * Writes timestamped entries to logs/onboarding-debug.log on disk.
 * Server-side only (uses fs).
 */

import fs from 'fs'
import path from 'path'

const LOG_DIR = path.join(process.cwd(), 'logs')
const LOG_FILE = path.join(LOG_DIR, 'onboarding-debug.log')
const MAX_LOG_SIZE = 10 * 1024 * 1024 // 10 MB — rotate after this

function ensureDir() {
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true })
    }
  } catch {
    // Silently fail — logging should never break the app
  }
}

function rotateIfNeeded() {
  try {
    if (fs.existsSync(LOG_FILE)) {
      const stat = fs.statSync(LOG_FILE)
      if (stat.size > MAX_LOG_SIZE) {
        const backup = LOG_FILE + '.prev'
        if (fs.existsSync(backup)) fs.unlinkSync(backup)
        fs.renameSync(LOG_FILE, backup)
      }
    }
  } catch {
    // ignore
  }
}

function formatEntry(
  level: string,
  source: string,
  message: string,
  data?: Record<string, unknown>
): string {
  const ts = new Date().toISOString()
  const dataStr = data && Object.keys(data).length > 0
    ? ' ' + JSON.stringify(data)
    : ''
  return `[${ts}] [${level.toUpperCase()}] [${source}] ${message}${dataStr}\n`
}

function writeLog(line: string) {
  try {
    ensureDir()
    rotateIfNeeded()
    fs.appendFileSync(LOG_FILE, line, 'utf8')
  } catch {
    // Never throw from logger
  }
}

export const debugLog = {
  info(source: string, message: string, data?: Record<string, unknown>) {
    writeLog(formatEntry('info', source, message, data))
  },
  warn(source: string, message: string, data?: Record<string, unknown>) {
    writeLog(formatEntry('warn', source, message, data))
  },
  error(source: string, message: string, data?: Record<string, unknown>) {
    writeLog(formatEntry('error', source, message, data))
  },
  debug(source: string, message: string, data?: Record<string, unknown>) {
    writeLog(formatEntry('debug', source, message, data))
  },

  /** Log a separator line for readability */
  separator(label?: string) {
    const line = label
      ? `\n${'='.repeat(20)} ${label} ${'='.repeat(20)}\n`
      : `\n${'='.repeat(60)}\n`
    writeLog(line)
  },
}
