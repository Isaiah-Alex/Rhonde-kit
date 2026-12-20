import { afterEach, expect, test, vi } from 'vitest';
import { runSpike } from './request';

const testKey = 'fixture-example';

afterEach(() => {
  vi.restoreAllMocks();
});

test.each([
  [200, 'ok'],
  [401, 'auth'],
  [402, 'quota'],
  [429, 'rate_limit'],
  [500, 'http'],
])('returns a redacted result for HTTP %i', async (status, outcome) => {
  const response = new Response('fixture response', { status });
  const request = vi.fn<typeof fetch>().mockResolvedValue(response);
  const signal = new AbortController().signal;

  await expect(runSpike('openrouter', testKey, signal, request)).resolves.toEqual({
    outcome,
    status,
  });
  expect(response.bodyUsed).toBe(true);
  expect(request).toHaveBeenCalledTimes(1);
  const [endpoint, options] = request.mock.calls[0] ?? [];
  expect(endpoint).toBe('https://openrouter.ai/api/v1/chat/completions');
  expect(options).toMatchObject({
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${testKey}` },
  });
  expect(options?.body).toContain('openrouter/free');
});

test('distinguishes timeout, cancellation and network errors without exposing request details', async () => {
  const request = vi.fn<typeof fetch>().mockRejectedValue(new Error('fixture private details'));
  const signal = new AbortController().signal;
  await expect(runSpike('gemini', testKey, signal, request)).resolves.toEqual({
    outcome: 'network',
  });
  await expect(runSpike('gemini', testKey, AbortSignal.abort(), request)).resolves.toEqual({
    outcome: 'cancelled',
  });
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
  await expect(runSpike('gemini', testKey, signal, request)).resolves.toEqual({
    outcome: 'timeout',
  });
});
