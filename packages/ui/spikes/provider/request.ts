import { spikeProviders } from './providers';
import type { SpikeProviderId } from './providers';

type HttpOutcome = 'ok' | 'auth' | 'rate_limit' | 'quota' | 'http';

export type SpikeResult =
  { outcome: HttpOutcome; status: number } | { outcome: 'timeout' | 'cancelled' | 'network' };

function classify(status: number): HttpOutcome {
  if (status >= 200 && status < 300) return 'ok';
  if (status === 401 || status === 403) return 'auth';
  if (status === 402) return 'quota';
  if (status === 429) return 'rate_limit';
  return 'http';
}

export async function runSpike(
  providerId: SpikeProviderId,
  key: string,
  cancellation: AbortSignal,
  request: typeof fetch = fetch,
): Promise<SpikeResult> {
  const provider = spikeProviders[providerId];
  const timeout = AbortSignal.timeout(12_000);
  const signal = AbortSignal.any([cancellation, timeout]);
  try {
    const response = await request(provider.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...provider.headers(key) },
      body: JSON.stringify(provider.body(provider.model)),
      credentials: 'omit',
      redirect: 'error',
      signal,
    });
    // This spike measures HTTP reachability. The model response is discarded.
    await response.body?.cancel().catch(() => undefined);
    return { outcome: classify(response.status), status: response.status };
  } catch {
    if (cancellation.aborted) return { outcome: 'cancelled' };
    if (timeout.aborted) return { outcome: 'timeout' };
    return { outcome: 'network' };
  }
}
