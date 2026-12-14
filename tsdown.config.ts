import { defineConfig } from 'tsdown';

export default defineConfig([
  // The library, the measuring module (`@tenphi/glaze/harness/measure`) and
  // the `glaze` bin, built together so the bin and the measuring module import
  // the library's own `index.mjs` instead of bundling a copy of it.
  {
    entry: {
      index: 'src/index.ts',
      measure: 'src/measure.ts',
      cli: 'src/cli/index.ts',
    },
    format: 'esm',
    dts: true,
    clean: true,
    sourcemap: true,
  },
  // The library for `require()`.
  {
    entry: { index: 'src/index.ts' },
    format: 'cjs',
    dts: true,
    clean: false,
    sourcemap: true,
  },
]);
