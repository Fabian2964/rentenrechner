import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade, damit das Ergebnis in jedem Unterverzeichnis läuft.
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
});
