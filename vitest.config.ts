import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: 'tests/unit/setup.ts',
    coverage: {
      include: ['src/museum/{garden,farm,life,cards}.ts', 'server/src/lobby.ts'],
      reporter: ['text'],
      thresholds: { lines: 70, functions: 65 },
    },
  },
});
