import type { RunRecord } from '@rhonde-kit/core';
import { readStoredRuns, writeStoredRuns } from '../storage/client-storage';

const maxRuns = 20;

export class RunLog {
  private runs?: RunRecord[];
  private load?: Promise<RunRecord[]>;

  async list(): Promise<RunRecord[]> {
    if (this.runs) return this.runs;
    const stored = await (this.load ??= readStoredRuns().catch(() => []));
    return (this.runs ??= stored);
  }

  async record(run: RunRecord): Promise<RunRecord> {
    const previous = await this.list();
    const updated = [run, ...previous.filter((item) => item.id !== run.id)].slice(0, maxRuns);
    this.runs = updated;
    try {
      await writeStoredRuns(updated);
      return run;
    } catch {
      const fallback = {
        ...run,
        warnings: [...run.warnings, 'The run log is available for this session only.'],
      };
      this.runs = [fallback, ...updated.slice(1)];
      return fallback;
    }
  }
}
