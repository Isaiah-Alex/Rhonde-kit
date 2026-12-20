import { runHistorySchema } from '@rhonde-kit/core';
import type { RunRecord } from '@rhonde-kit/core';

const storageKey = 'rhonde-kit.runs.v1';

export async function readStoredRuns(): Promise<RunRecord[]> {
  const value: unknown = await figma.clientStorage.getAsync(storageKey);
  const parsed = runHistorySchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export async function writeStoredRuns(runs: readonly RunRecord[]): Promise<void> {
  await figma.clientStorage.setAsync(storageKey, runs);
}
