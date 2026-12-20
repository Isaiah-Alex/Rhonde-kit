import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  plugins: [svelte(), viteSingleFile()],
  publicDir: false,
  build: { target: 'es2022' },
});
