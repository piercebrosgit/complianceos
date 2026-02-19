import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logger } from '@/lib/utils/logger';

describe('logger (server environment)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('debug logs to console.log', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.debug('debug message');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('DEBUG');
    expect(spy.mock.calls[0][0]).toContain('debug message');
  });

  it('info logs to console.log', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.info('info message');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('INFO');
    expect(spy.mock.calls[0][0]).toContain('info message');
  });

  it('warn logs to console.warn', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    logger.warn('warn message');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('WARN');
    expect(spy.mock.calls[0][0]).toContain('warn message');
  });

  it('error logs to console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.error('error message');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('ERROR');
    expect(spy.mock.calls[0][0]).toContain('error message');
  });

  it('api logs as error for 500+ status', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.api('POST', '/api/test', 500);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('API POST /api/test');
    expect(spy.mock.calls[0][0]).toContain('500');
  });

  it('api logs as warn for 400+ status', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    logger.api('GET', '/api/resource', 404);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('API GET /api/resource');
    expect(spy.mock.calls[0][0]).toContain('404');
  });

  it('api logs as info for 200 status', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.api('GET', '/api/data', 200);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toContain('API GET /api/data');
    expect(spy.mock.calls[0][0]).toContain('200');
  });

  it('getLogs returns empty array on server', () => {
    const result = logger.getLogs();
    expect(result).toEqual([]);
  });

  it('clearLogs does not throw on server', () => {
    expect(() => logger.clearLogs()).not.toThrow();
  });

  it('getLogsByLevel returns empty array on server', () => {
    const result = logger.getLogsByLevel('error');
    expect(result).toEqual([]);
  });
});
