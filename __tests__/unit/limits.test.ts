import { describe, it, expect } from 'vitest';
import { LIMITS, MAX_FILE_SIZE_BYTES } from '@/lib/constants/limits';

describe('LIMITS', () => {
  it('has reasonable file size limit', () => {
    expect(LIMITS.MAX_FILE_SIZE_MB).toBe(50);
  });

  it('MAX_FILE_SIZE_BYTES is correctly derived', () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(LIMITS.MAX_FILE_SIZE_MB * 1024 * 1024);
    expect(MAX_FILE_SIZE_BYTES).toBe(52428800);
  });

  it('has reasonable section limits', () => {
    expect(LIMITS.MAX_SECTIONS_PER_DOCUMENT).toBe(500);
    expect(LIMITS.MIN_SECTION_WORDS).toBe(50);
    expect(LIMITS.MAX_SECTION_WORDS).toBe(10000);
  });

  it('min words is less than max words', () => {
    expect(LIMITS.MIN_SECTION_WORDS).toBeLessThan(LIMITS.MAX_SECTION_WORDS);
  });

  it('has reasonable document limits', () => {
    expect(LIMITS.MAX_FACTS_PER_DOCUMENT).toBe(200);
    expect(LIMITS.MAX_FILES_PER_DOCUMENT).toBe(20);
    expect(LIMITS.MAX_URL_SOURCES).toBe(50);
    expect(LIMITS.MAX_CUSTOM_NOTES).toBe(100);
    expect(LIMITS.MAX_DOCUMENT_TITLE_LENGTH).toBe(200);
  });

  it('has reasonable context limits', () => {
    expect(LIMITS.MAX_CONTEXT_TOKENS).toBe(128000);
    expect(LIMITS.MAX_OUTPUT_TOKENS).toBe(8192);
  });

  it('has reasonable job limits', () => {
    expect(LIMITS.JOB_MAX_RETRIES).toBe(3);
    expect(LIMITS.JOB_POLL_INTERVAL_MS).toBe(3000);
    expect(LIMITS.LOCK_HEARTBEAT_INTERVAL_MS).toBe(30000);
    expect(LIMITS.LOCK_TIMEOUT_MS).toBe(120000);
  });

  it('lock timeout is greater than heartbeat interval', () => {
    expect(LIMITS.LOCK_TIMEOUT_MS).toBeGreaterThan(LIMITS.LOCK_HEARTBEAT_INTERVAL_MS);
  });

  it('tier token limits increase with tier', () => {
    expect(LIMITS.FREE_TIER_DAILY_TOKENS).toBe(100000);
    expect(LIMITS.PRO_TIER_DAILY_TOKENS).toBe(1000000);
    expect(LIMITS.ENTERPRISE_TIER_DAILY_TOKENS).toBe(10000000);
    expect(LIMITS.FREE_TIER_DAILY_TOKENS).toBeLessThan(LIMITS.PRO_TIER_DAILY_TOKENS);
    expect(LIMITS.PRO_TIER_DAILY_TOKENS).toBeLessThan(LIMITS.ENTERPRISE_TIER_DAILY_TOKENS);
  });

  it('source short ID has reasonable length', () => {
    expect(LIMITS.SOURCE_SHORT_ID_LENGTH).toBe(6);
  });
});
