import { Buffer } from 'node:buffer';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const entry = fileURLToPath(new URL('../packages/core/src/schema/json-schema.ts', import.meta.url));
const { outputFiles } = await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const source = Buffer.from(outputFiles[0].contents).toString('base64');
const { planJsonSchema } = await import(`data:text/javascript;base64,${source}`);
const directory = new URL('../docs/generated/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(
  new URL('plan.schema.json', directory),
  JSON.stringify(planJsonSchema(), null, 2) + '\n',
);
