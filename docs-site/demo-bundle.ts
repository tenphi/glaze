/**
 * Builds Glaze and the preview controls as one self-contained, minified browser script —
 * `public/demo/glaze.iife.js`, exposing a `Glaze` global — for the live
 * demos that run inside Cookbook `Preview` frames (see
 * `components/glaze-preview.ts`). Cookbook inlines a
 * preview's `scripts` from the public directory, and its pages may not ship
 * Glaze any other way. The file is generated (and git-ignored): built once
 * when Astro starts or builds, and again in `astro dev` whenever a library
 * source file changes.
 */

import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { build } from 'tsdown';

export default function glazeDemoBundle(): AstroIntegration {
  let root = '';
  let sources: string[];
  let outDir = '';

  const bundle = () =>
    build({
      config: false,
      cwd: root,
      entry: { glaze: 'docs-site/preview-entry.ts' },
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      format: 'iife',
      globalName: 'Glaze',
      platform: 'browser',
      outDir,
      minify: true,
      dts: false,
      sourcemap: false,
      // One file with a fixed name: nothing stale to clean, and a build that
      // fails keeps the last good bundle in place.
      clean: false,
      logLevel: 'warn',
    });

  return {
    name: 'glaze-demo-bundle',
    hooks: {
      'astro:config:setup': async ({ config }) => {
        root = fileURLToPath(config.root);
        sources = [
          'src/',
          'docs-site/preview-entry.ts',
          'docs-site/components/behaviors.ts',
        ].map((path) => fileURLToPath(new URL(path, config.root)));
        outDir = fileURLToPath(new URL('demo/', config.publicDir));
        await bundle();
      },
      'astro:server:setup': ({ server, logger }) => {
        // One build at a time, in the order the edits came in.
        let queue: Promise<unknown> = Promise.resolve();
        server.watcher.on('all', (event, file) => {
          if (event !== 'add' && event !== 'change' && event !== 'unlink') {
            return;
          }
          if (
            !sources.some((path) => file.startsWith(path)) ||
            file.endsWith('.test.ts')
          )
            return;
          queue = queue
            .then(bundle)
            .catch((error: unknown) =>
              logger.error(`Glaze demo bundle failed: ${String(error)}`),
            );
        });
      },
    },
  };
}
