export const LIMITS = {
  /** Maximum upload file size in megabytes. */
  MAX_FILE_SIZE_MB: 50,
  /** Maximum number of source files attached to a single document. */
  MAX_FILES_PER_DOCUMENT: 20,
  /** Maximum number of sections (headings) within a single document. */
  MAX_SECTIONS_PER_DOCUMENT: 500,
  /** Maximum number of facts extracted / attached per document. */
  MAX_FACTS_PER_DOCUMENT: 200,
  /** Maximum number of URL sources that can be added per document. */
  MAX_URL_SOURCES: 50,
  /** Maximum number of custom notes per document. */
  MAX_CUSTOM_NOTES: 100,
  /** Minimum word count per section when generating content. */
  MIN_SECTION_WORDS: 50,
  /** Maximum word count per section when generating content. */
  MAX_SECTION_WORDS: 10000,
  /** Maximum length of a document title in characters. */
  MAX_DOCUMENT_TITLE_LENGTH: 200,
  /** Maximum context window size in tokens (for LLM calls). */
  MAX_CONTEXT_TOKENS: 128000,
  /** Maximum output tokens per LLM generation call. */
  MAX_OUTPUT_TOKENS: 8192,
  /** Maximum number of retries for a background job before marking it failed. */
  JOB_MAX_RETRIES: 3,
  /** Polling interval (ms) when the client waits on a running job. */
  JOB_POLL_INTERVAL_MS: 3000,
  /** How often (ms) a worker refreshes its lock heartbeat. */
  LOCK_HEARTBEAT_INTERVAL_MS: 30000,
  /** Time (ms) after which a stale lock is considered expired. */
  LOCK_TIMEOUT_MS: 120000,
  /** Length of the short random id used for inline source references. */
  SOURCE_SHORT_ID_LENGTH: 6,
  /** Daily token budget for free-tier users. */
  FREE_TIER_DAILY_TOKENS: 100000,
  /** Daily token budget for pro-tier users. */
  PRO_TIER_DAILY_TOKENS: 1000000,
  /** Daily token budget for enterprise-tier users. */
  ENTERPRISE_TIER_DAILY_TOKENS: 10000000,
} as const;

/** Maximum upload file size in bytes (derived from MB constant). */
export const MAX_FILE_SIZE_BYTES = LIMITS.MAX_FILE_SIZE_MB * 1024 * 1024;
