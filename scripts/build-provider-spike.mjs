import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spikeProviders } from '../packages/ui/spikes/provider/providers.ts';
import { buildPlugin } from './build.mjs';

async function buildProviderSpike([id = 'openrouter', ...extra]) {
  if (extra.length || !Object.hasOwn(spikeProviders, id)) {
    throw new Error('Usage: npm run build:provider-spike -- [openrouter|gemini|anthropic]');
  }
  const provider = spikeProviders[id];
  const directory = new URL('../dist/provider-spike/', import.meta.url);
  const entry = new URL('../packages/ui/spikes/provider/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
  await buildPlugin({
    directory: fileURLToPath(directory),
    entry: fileURLToPath(entry),
    define: { __RHONDE_SPIKE_PROVIDER__: JSON.stringify(id) },
  });

  const spikeManifest = {
    ...manifest,
    name: 'Rhonde Kit Provider Test',
    id: 'rhonde-kit-provider-test-development',
    main: 'plugin.js',
    ui: 'ui.html',
    networkAccess: {
      allowedDomains: [new URL(provider.endpoint).origin],
      reasoning: `Send one user-initiated ${provider.label} connection test.`,
    },
  };
  await writeFile(
    new URL('manifest.json', directory),
    `${JSON.stringify(spikeManifest, null, 2)}\n`,
  );
}

try {
  await buildProviderSpike(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Provider spike build failed.');
  process.exitCode = 1;
}
