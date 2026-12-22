/**
 * The palette that "Designing a palette" (`docs/methodology.mdx`) builds, one
 * step at a time. The color maps here are the code blocks on that page, so
 * the live previews show exactly what each step defines.
 * `scripts/docs.test.mjs` fails when the two differ.
 */

import type { ColorMap, GlazeTheme } from '../../../src/index.ts';
import { glaze } from '../glaze-docs.ts';

export const BRAND_HUE = 280;
export const SEED_SATURATION = 80;

/** Steps of the walkthrough, in the order the page adds them. */
export type StepId =
  | 'surfaces'
  | 'text'
  | 'primary'
  | 'outline'
  | 'raised'
  | 'disabled'
  | 'elevation'
  | 'accents'
  | 'overlays';

export const STEPS: Record<StepId, ColorMap> = {
  surfaces: {
    surface: { tone: 100, saturation: 0.1 },
    'surface-2': {
      base: 'surface',
      tone: ['-2', '-4'],
      saturation: 0.1,
      inherit: false,
    },
    'surface-3': {
      base: 'surface',
      tone: ['-4', '-8'],
      saturation: 0.1,
      inherit: false,
    },
  },
  text: {
    'surface-text': {
      base: 'surface',
      tone: '-98',
      saturation: 0.2,
      contrast: 'AA',
    },
    'surface-text-soft': {
      base: 'surface',
      tone: '-68',
      saturation: 0.2,
      contrast: 'AA',
      inherit: false,
    },
    'surface-text-soft-2': {
      base: 'surface',
      tone: '-56',
      saturation: 0.2,
      contrast: 'AA',
      inherit: false,
    },
    border: {
      base: 'surface',
      tone: ['-10', '-30'],
      saturation: 0.175,
      inherit: false,
    },
  },
  primary: {
    'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
    'accent-surface': {
      base: 'accent-surface-text',
      tone: '-49',
      contrast: 'AA',
      mode: 'fixed',
    },
    'accent-surface-hover': {
      base: 'accent-surface',
      tone: '-4',
      mode: 'fixed',
    },
    'accent-surface-pressed': {
      base: 'accent-surface',
      tone: '-8',
      mode: 'fixed',
    },
  },
  outline: {
    hover: {
      type: 'mix',
      base: 'surface',
      target: 'surface-text',
      value: 4,
      blend: 'transparent',
      inherit: false,
    },
    pressed: {
      type: 'mix',
      base: 'surface',
      target: 'surface-text',
      value: 9,
      blend: 'transparent',
      inherit: false,
    },
  },
  raised: {
    'shadow-sm': {
      type: 'shadow',
      bg: 'surface',
      intensity: 6,
      inherit: false,
    },
    'shadow-accent': {
      type: 'shadow',
      bg: 'surface',
      fg: 'accent-surface',
      intensity: 6,
      tuning: { objectInfluence: 1 },
      inherit: false,
    },
  },
  disabled: {
    'disabled-text': {
      base: 'surface',
      tone: ['-23', '-28'],
      saturation: 0.1,
    },
    'disabled-surface': { base: 'surface', tone: '-3.5', saturation: 0.1 },
    'disabled-fill': {
      base: 'surface',
      tone: ['-9', '-13'],
      saturation: 0.1,
    },
  },
  elevation: {
    'shadow-md': {
      type: 'shadow',
      bg: 'surface',
      intensity: 9,
      inherit: false,
    },
    'shadow-lg': {
      type: 'shadow',
      bg: 'surface',
      intensity: 12,
      inherit: false,
    },
  },
  accents: {
    'accent-text': { base: 'surface', tone: '-49', contrast: 'AA' },
    'accent-icon': { base: 'surface', tone: '-40', contrast: 3 },
    focus: { base: 'surface', tone: '-40', contrast: 3, inherit: false },
    selected: {
      type: 'mix',
      base: 'surface',
      target: 'accent-surface',
      value: [12, 20],
      blend: 'transparent',
    },
  },
  overlays: {
    scrim: {
      tone: 0,
      saturation: 0,
      mode: 'static',
      opacity: 0.5,
      inherit: false,
    },
    'surface-inverse': {
      tone: 12,
      saturation: 0.2,
      mode: 'fixed',
      inherit: false,
    },
  },
};

/** How a token is drawn in its swatch. */
export type Kind =
  | 'fill'
  | 'text'
  | 'label'
  | 'icon'
  | 'border'
  | 'ring'
  | 'layer'
  | 'cast';

/** Tokens drawn in the context they are used in. Everything else is a fill. */
export const KIND: Record<string, Kind> = {
  'surface-text': 'text',
  'surface-text-soft': 'text',
  'surface-text-soft-2': 'text',
  border: 'border',
  'accent-surface': 'label',
  'accent-surface-hover': 'label',
  'accent-surface-pressed': 'label',
  hover: 'layer',
  pressed: 'layer',
  'disabled-text': 'text',
  'shadow-sm': 'cast',
  'shadow-md': 'cast',
  'shadow-lg': 'cast',
  'shadow-accent': 'cast',
  'accent-text': 'text',
  'accent-icon': 'icon',
  focus: 'ring',
  selected: 'layer',
  scrim: 'layer',
};

/** The label every `label` swatch carries. */
export const LABEL = 'accent-surface-text';

export const STEP_ORDER = Object.keys(STEPS) as StepId[];

/** The step the finished palette ends with. */
export const LAST_STEP: StepId = 'overlays';

/** The root override that tints each status theme's surface. */
export const TINTED: ColorMap = { surface: { tone: 96, saturation: 0.8 } };

/** Status themes the page extends from the default theme, by hue. */
export const STATUS_HUES = { success: 157, danger: 23, warning: 84 };

/** Every color defined up to and including `step`. */
export function colorsUpTo(step: StepId): ColorMap {
  const out: ColorMap = {};
  for (const id of STEP_ORDER) {
    Object.assign(out, STEPS[id]);
    if (id === step) break;
  }
  return out;
}

/**
 * The palette the page ends with: the default theme with every step, then
 * each status theme extended from it, with its surface tinted.
 */
export function paletteThemes(): [string, GlazeTheme][] {
  const theme = glaze(BRAND_HUE, SEED_SATURATION);
  theme.colors(colorsUpTo(LAST_STEP));
  return [
    ['default', theme],
    ...Object.entries(STATUS_HUES).map(([name, hue]): [string, GlazeTheme] => [
      name,
      theme.extend({ hue, colors: TINTED }),
    ]),
  ];
}
