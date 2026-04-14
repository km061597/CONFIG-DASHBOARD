import { postTask } from '../pm-client';

const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('postTask', () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it('returns ok true on success', async () => {
    mockFetch.mockResolvedValue({ ok: true } as Response);
    const result = await postTask({ title: 'x' });
    expect(result).toEqual({ ok: true });
  });

  it('returns error on non-ok response', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500 } as Response);
    const result = await postTask({ title: 'x' });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('500');
  });

  it('returns timeout error on AbortError', async () => {
    const err = new Error('timeout') as NodeJS.ErrnoException;
    err.name = 'AbortError';
    mockFetch.mockRejectedValue(err);
    const result = await postTask({ title: 'x' });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('timed out');
  });

  it('returns not-running error on ECONNREFUSED', async () => {
    const err = new Error('fetch failed') as NodeJS.ErrnoException;
    err.code = 'ECONNREFUSED';
    mockFetch.mockRejectedValue(err);
    const result = await postTask({ title: 'x' });
    expect(result.ok).toBe(false);
    expect(result.error).toContain('not running');
  });

  it('returns unknown error on unexpected exception', async () => {
    mockFetch.mockRejectedValue(new Error('boom'));
    const result = await postTask({ title: 'x' });
    expect(result.ok).toBe(false);
    expect(result.error).toBe('boom');
  });
});
