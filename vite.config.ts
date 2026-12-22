import { defineConfig, type Plugin } from 'vitest/config';

/**
 * Sperrt im fertigen Build jede Verbindung nach außen. So kann der Rechner Angaben technisch
 * nicht übertragen, auch nicht durch einen Fehler. Beim Entwickeln bliebe Vite sonst stehen.
 */
const inhaltsregeln: Plugin = {
  name: 'inhaltsregeln',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  // Relative Pfade, damit das Ergebnis in jedem Unterverzeichnis läuft.
  base: './',
  plugins: [inhaltsregeln],
  build: { target: ['es2022', 'safari16.4', 'chrome111', 'firefox114'] },
  test: { include: ['tests/**/*.test.ts'] },
});
