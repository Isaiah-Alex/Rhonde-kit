import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'tooling',
          include: ['scripts/**/*.test.mjs', 'tests/**/*.test.ts'],
        },
      },
      ...['core', 'plugin', 'providers', 'ui'].map((name) => ({
        test: { name, include: [`packages/${name}/**/*.test.ts`] },
      })),
    ],
  },
});
