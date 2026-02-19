import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['__tests__/**/*.test.ts', '__tests__/**/*.test.tsx'],
    exclude: ['__tests__/e2e/**'],
    setupFiles: ['__tests__/setup.ts'],
    reporters: ['default', 'html'],
    outputFile: {
      html: 'html-report/index.html',
    },
    coverage: {
      provider: 'v8',
      include: [
        'src/lib/**/*.ts',
        'src/components/**/*.tsx',
        'src/app/api/**/*.ts',
      ],
      exclude: [
        'src/lib/supabase/**',
        'src/lib/hooks/**',
        'src/lib/ai/gemini.ts',
        'src/lib/ai/prompts/**',
        'src/lib/generation/planner.ts',
        'src/lib/generation/drafter.ts',
        'src/lib/generation/reviewer.ts',
        'src/lib/generation/chapter-drafter.ts',
        'src/lib/validation/continuity-checker.ts',
        'src/inngest/**',
        'src/app/api/v1/ai/**',
        'src/app/api/v1/documents/*/detect-outline/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
