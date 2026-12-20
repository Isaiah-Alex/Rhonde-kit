import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import tseslint from 'typescript-eslint';

const typeAware = { projectService: true, extraFileExtensions: ['.svelte'] };

export default defineConfig(
  globalIgnores(['dist/', 'coverage/', 'docs/generated/']),
  { files: ['**/*.{js,mjs}'], extends: [js.configs.recommended] },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly', URL: 'readonly' } },
  },
  {
    files: ['**/*.ts', '**/*.svelte'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: typeAware },
  },
  svelte.configs.recommended,
  {
    files: ['**/*.svelte'],
    languageOptions: { parserOptions: { ...typeAware, parser: tseslint.parser } },
  },
);
