import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('each Phase 0 workspace has a private package manifest', () => {
  for (const name of ['core', 'plugin', 'providers', 'ui']) {
    const path = new URL(`../packages/${name}/package.json`, import.meta.url);
    const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'));
    expect(manifest).toMatchObject({ name: `@rhonde-kit/${name}`, private: true });
  }
});
