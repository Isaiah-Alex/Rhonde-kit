import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as bundleSandbox } from 'esbuild';
import { build as bundleUi } from 'vite';
import { checkBoundaries } from './check-boundaries.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const uiRoot = join(root, 'packages/ui');

async function buildUi(entry, define) {
  const results = await bundleUi({
    root: entry,
    configFile: join(uiRoot, 'vite.config.ts'),
    define,
    build: { write: false },
  });
  const output = Array.isArray(results)
    ? results.flatMap((result) => result.output)
    : results.output;
  const [asset] = output;
  if (output.length !== 1 || asset?.type !== 'asset' || asset.fileName !== 'index.html') {
    throw new Error('The Figma UI build must produce one inlined index.html.');
  }
  const html = asset.source.toString();
  if (
    !/<script\b[^>]*>[\s\S]*<\/script>/i.test(html) ||
    /<script\b[^>]*\bsrc\s*=|<link\b/i.test(html)
  ) {
    throw new Error('The Figma UI must contain an inline script and styles.');
  }
  return html;
}

export async function buildPlugin({
  directory = join(root, 'dist'),
  entry = uiRoot,
  define = {},
} = {}) {
  const problems = checkBoundaries();
  if (problems.length) throw new Error(problems.join('\n'));

  const plugin = await bundleSandbox({
    entryPoints: [join(root, 'packages/plugin/src/main.ts')],
    outfile: join(directory, 'plugin.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2018',
    write: false,
  });
  const html = await buildUi(entry, define);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'plugin.js'), plugin.outputFiles[0].contents);
  await writeFile(join(directory, 'ui.html'), html);
}

if (import.meta.main) {
  try {
    await buildPlugin();
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Plugin build failed.');
    process.exitCode = 1;
  }
}
