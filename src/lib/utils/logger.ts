/**
 * Server-side logger for Documentor.
 *
 * Outputs structured JSON logs to stdout so they're visible
 * in the terminal during development and capturable in production.
 */

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  [key: string]: unknown;
}

function formatLog(entry: LogEntry): string {
  const { level, message, timestamp, ...rest } = entry;
  const prefix = {
    debug: "\x1b[90m[DEBUG]\x1b[0m",
    info: "\x1b[36m[INFO]\x1b[0m",
    warn: "\x1b[33m[WARN]\x1b[0m",
    error: "\x1b[31m[ERROR]\x1b[0m",
  }[level];

  const ts = new Date(timestamp).toLocaleTimeString();
  const extra =
    Object.keys(rest).length > 0
      ? `\n  ${JSON.stringify(rest, null, 2).replace(/\n/g, "\n  ")}`
      : "";
  return `${prefix} ${ts} ${message}${extra}`;
}

function log(level: LogLevel, message: string, data?: Record<string, unknown>) {
  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data,
  };

  const formatted = formatLog(entry);

  switch (level) {
    case "error":
      console.error(formatted);
      break;
    case "warn":
      console.warn(formatted);
      break;
    default:
      console.log(formatted);
  }
}

export const logger = {
  debug: (message: string, data?: Record<string, unknown>) =>
    log("debug", message, data),
  info: (message: string, data?: Record<string, unknown>) =>
    log("info", message, data),
  warn: (message: string, data?: Record<string, unknown>) =>
    log("warn", message, data),
  error: (message: string, data?: Record<string, unknown>) =>
    log("error", message, data),

  /**
   * Log an API request with method, path, status, and optional details.
   */
  api(
    method: string,
    path: string,
    status: number,
    data?: Record<string, unknown>
  ) {
    const level: LogLevel =
      status >= 500 ? "error" : status >= 400 ? "warn" : "info";
    log(level, `API ${method} ${path} → ${status}`, data);
  },
};
