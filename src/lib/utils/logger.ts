/**
 * Universal logger for ComplianceOS.
 *
 * Works server-side (ANSI colored console) and client-side
 * (ring buffer in localStorage for the in-app log viewer).
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  source?: string;
  [key: string]: unknown;
}

const isServer = typeof window === 'undefined';
const STORAGE_KEY = 'documentor_logs';
const MAX_ENTRIES = 500;

// --- Server formatting (ANSI) ---

function formatServer(entry: LogEntry): string {
  const { level, message, timestamp, source, ...rest } = entry;
  const prefix = {
    debug: '\x1b[90m[DEBUG]\x1b[0m',
    info: '\x1b[36m[INFO]\x1b[0m',
    warn: '\x1b[33m[WARN]\x1b[0m',
    error: '\x1b[31m[ERROR]\x1b[0m',
  }[level];

  const ts = new Date(timestamp).toLocaleTimeString();
  const src = source ? ` (${source})` : '';
  const extra =
    Object.keys(rest).length > 0
      ? `\n  ${JSON.stringify(rest, null, 2).replace(/\n/g, '\n  ')}`
      : '';
  return `${prefix} ${ts}${src} ${message}${extra}`;
}

// --- Client ring buffer ---

function readBuffer(): LogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeBuffer(entries: LogEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // localStorage full — evict oldest half
    try {
      const trimmed = entries.slice(Math.floor(entries.length / 2));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // give up
    }
  }
}

function pushEntry(entry: LogEntry) {
  const buf = readBuffer();
  buf.push(entry);
  // Ring buffer: keep only the most recent MAX_ENTRIES
  if (buf.length > MAX_ENTRIES) {
    buf.splice(0, buf.length - MAX_ENTRIES);
  }
  writeBuffer(buf);
}

// --- Core log function ---

function log(
  level: LogLevel,
  message: string,
  data?: Record<string, unknown>
) {
  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data,
  };

  if (isServer) {
    const formatted = formatServer(entry);
    switch (level) {
      case 'error':
        console.error(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      default:
        console.log(formatted);
    }
  } else {
    // Client: store in ring buffer + console output
    pushEntry(entry);
    const prefix = `[${level.toUpperCase()}]`;
    switch (level) {
      case 'error':
        console.error(prefix, message, data ?? '');
        break;
      case 'warn':
        console.warn(prefix, message, data ?? '');
        break;
      default:
        console.log(prefix, message, data ?? '');
    }
  }
}

// --- Public API ---

export const logger = {
  debug: (message: string, data?: Record<string, unknown>) =>
    log('debug', message, data),
  info: (message: string, data?: Record<string, unknown>) =>
    log('info', message, data),
  warn: (message: string, data?: Record<string, unknown>) =>
    log('warn', message, data),
  error: (message: string, data?: Record<string, unknown>) =>
    log('error', message, data),

  /** Log an API request with method, path, status, and optional details. */
  api(
    method: string,
    path: string,
    status: number,
    data?: Record<string, unknown>
  ) {
    const level: LogLevel =
      status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
    log(level, `API ${method} ${path} → ${status}`, data);
  },

  // --- Client-only utilities ---

  /** Get all stored log entries (client-side only). */
  getLogs(): LogEntry[] {
    if (isServer) return [];
    return readBuffer();
  },

  /** Clear all stored log entries (client-side only). */
  clearLogs() {
    if (isServer) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  },

  /** Get log entries filtered by level (client-side only). */
  getLogsByLevel(level: LogLevel): LogEntry[] {
    if (isServer) return [];
    return readBuffer().filter((e) => e.level === level);
  },
};

export type { LogLevel, LogEntry };
