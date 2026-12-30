import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { main: 'electron/main.ts' },
    format: ['cjs'],
    outDir: 'dist-electron',
    outExtension: () => ({ js: '.cjs' }),
    target: 'node20',
    platform: 'node',
    external: ['electron', 'music-metadata'],
    clean: true,
    sourcemap: false,
    splitting: false,
  },
  {
    entry: { preload: 'electron/preload.ts' },
    format: ['cjs'],
    outDir: 'dist-electron',
    outExtension: () => ({ js: '.cjs' }),
    target: 'node20',
    platform: 'node',
    external: ['electron'],
    clean: false,
    sourcemap: false,
    splitting: false,
  },
]);
