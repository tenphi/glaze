/**
 * What "Designing a palette" exports: the generated `palette.tasty()` and
 * `palette.css()` output for a few tokens of the composed palette, so the
 * prefix's effect is visible on real values. `PaletteOutput.astro` shows it.
 *
 * The page sets `states` / `modes` with `glaze.configure()`. This passes them
 * to the export call instead, so the site build keeps the default config; the
 * output is the same.
 */

import { glaze, literal } from '../glaze-docs.ts';
import { paletteThemes } from './palette.ts';

const SHOWN = [
  'surface',
  'surface-text',
  'success-surface',
  'success-accent-surface',
  'danger-accent-text',
];

/** One code block: its tab label, language and code. */
export interface OutputBlock {
  label: string;
  language: string;
  code: string;
}

/** The `palette.tasty()` and `palette.css()` blocks, each cut to `SHOWN`. */
export function paletteOutput(): OutputBlock[] {
  const entries = paletteThemes();
  const palette = glaze.palette(Object.fromEntries(entries));
  const prefix = Object.fromEntries(
    entries.map(([name]) => [name, name === 'default' ? '' : `${name}-`]),
  );

  const tasty = palette.tasty({
    prefix,
    states: { dark: '@dark', highContrast: '@hc' },
    modes: { dark: true, highContrast: true },
  });
  const total = Object.keys(tasty).length;
  const tastyShown = Object.fromEntries(
    SHOWN.map((name) => [`#${name}`, tasty[`#${name}`]]),
  );

  const css = palette.css({ prefix });
  const cssLines = css.light.split('\n').filter(Boolean);
  const cssShown = cssLines.filter((line) =>
    SHOWN.some((name) => line.trim().startsWith(`--${name}-color:`)),
  );

  return [
    {
      label: 'palette.tasty({ prefix })',
      language: 'ts',
      code: `// ${total} tokens in all; ${SHOWN.length} shown\n${literal(tastyShown)}`,
    },
    {
      label: 'palette.css({ prefix }).light',
      language: 'css',
      code: `/* ${cssShown.length} of ${cssLines.length} declarations */\n${cssShown.join('\n')}`,
    },
  ];
}
