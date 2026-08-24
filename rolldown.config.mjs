import { defineConfig } from 'rolldown'

import { googleDesignMdUniversal } from './build/google-design-md-universal-plugin.mjs'

export default defineConfig({
  input: 'src/index.ts',
  platform: 'browser',
  plugins: [
    googleDesignMdUniversal({
      expectedVersion: '0.2.0',
    }),
  ],
  output: {
    file: 'dist/index.mjs',
    format: 'esm',
    sourcemap: true,
    banner: `/*!
 * design-md-linter
 * Universal wrapper for @google/design.md/linter.
 * Includes Apache-2.0 licensed code from @google/design.md.
 */`,
  },
})
