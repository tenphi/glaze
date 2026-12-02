/**
 * Glaze — OKHST color theme generator.
 *
 * Public API entry. Wires `glaze()` and its attached static methods to
 * the focused modules in this folder:
 * - `theme.ts` — single-theme factory
 * - `palette.ts` — multi-theme composition
 * - `color-token.ts` — standalone single-color tokens (`glaze.color`)
 * - `lighting.ts` — shadow / glow solver (`glaze.shadow`, `glaze.glow`,
 *   including a glow's HDR value)
 * - `formatters.ts` — variant → string (`glaze.format`, `glaze.formatHdr`)
 * - `color-value.ts` — color value parsing (`glaze.isColor`)
 * - `contrast-solver.ts` — `measureContrast` (`glaze.contrast`)
 * - `composite.ts` — browser compositing (`glaze.composite`)
 * - `config.ts` — global config singleton
 * - `serialize.ts` — authoring export type guards / version checks
 * - `errors.ts` — `GlazeError`, which every `throw` here uses
 */

import { GlazeError } from './errors';
import { parseHex, srgbToOkhsl } from './okhsl-color-math';
import { measureContrast } from './contrast-solver';
import {
  configure as configureImpl,
  getConfig,
  normalizeLightingTuning,
  resetConfig as resetConfigImpl,
  snapshotConfig,
} from './config';
import {
  colorFromExport,
  createColorToken,
  createColorTokenFromValue,
} from './color-token';
import { extractOkhslFromValue, isColorValue } from './color-value';
import { compositeVariant } from './composite';
import { formatHdrVariant, formatVariant } from './formatters';
import {
  computeLighting,
  resolveLightingTuning,
  toResolvedHdr,
} from './lighting';
import type { LightingKind } from './lighting';
import { showValue } from './hc-pair';
import { okhslToOkhst } from './okhst';
import { warnLightingShortfall } from './warnings';
import {
  createPalette,
  createPaletteFromExport,
  createThemeFromExport,
} from './palette';
import {
  isColorTokenExport,
  isPaletteExport,
  isThemeExport,
} from './serialize';
import { createTheme } from './theme';
import type {
  GlazeColorFormat,
  GlazeColorInput,
  GlazeColorToken,
  GlazeColorTokenExport,
  GlazeColorValue,
  GlazeConfig,
  GlazeContrastResult,
  GlazeConfigOverride,
  GlazeConfigResolved,
  GlazeFromInput,
  GlazeGlowInput,
  GlazeHdrFormat,
  GlazeLightingInput,
  GlazePalette,
  GlazePaletteExport,
  GlazePaletteOptions,
  GlazeShadowInput,
  GlazeTheme,
  GlazeThemeExport,
  GlazeThemeSeed,
  ResolvedColorVariant,
} from './types';

type PaletteInput = Record<string, GlazeTheme>;

/**
 * Create a single-hue glaze theme.
 *
 * An optional `config` override can be supplied to customize the resolve
 * behavior for this theme (tone windows, etc.). The
 * override is **merged over the live global config at resolve time** —
 * the theme still reacts to later `configure()` calls for fields it
 * didn't override.
 *
 * The object form also accepts `darkHue` / `darkSaturation` — a separate
 * seed pair for the dark and dark-high-contrast schemes. Both default to
 * their light counterparts, and an explicit `darkSaturation` opts the theme
 * out of the global `darkDesaturation` reduction.
 *
 * @example
 * ```ts
 * const primary = glaze(280, 80);
 * // or shorthand:
 * const primary = glaze({ hue: 280, saturation: 80 });
 * // with a retuned dark seed:
 * const primary = glaze({ hue: 280, saturation: 80, darkHue: 268, darkSaturation: 65 });
 * // with config override:
 * const raw = glaze(280, 80, { lightTone: false });
 * const rawSeed = glaze({ hue: 280, saturation: 80 }, { lightTone: false });
 * ```
 */
export function glaze(
  hue: number,
  saturation?: number,
  config?: GlazeConfigOverride,
): GlazeTheme;
export function glaze(
  seed: GlazeThemeSeed,
  config?: GlazeConfigOverride,
): GlazeTheme;
/** @deprecated Pass the config second: `glaze(seed, config)`. */
export function glaze(
  seed: GlazeThemeSeed,
  saturation: undefined,
  config?: GlazeConfigOverride,
): GlazeTheme;
export function glaze(
  hueOrOptions: number | GlazeThemeSeed,
  saturationOrConfig?: number | GlazeConfigOverride,
  config?: GlazeConfigOverride,
): GlazeTheme {
  if (typeof hueOrOptions === 'number') {
    const saturation =
      typeof saturationOrConfig === 'number' ? saturationOrConfig : undefined;
    // `glaze(hue, config)` is not a typed form, but dropping the config
    // without a word would be worse than taking it. A third argument still
    // wins, as it always did.
    const override =
      (config === undefined || config === null) &&
      typeof saturationOrConfig === 'object' &&
      saturationOrConfig !== null
        ? saturationOrConfig
        : config;
    return createTheme(
      { hue: hueOrOptions, saturation: saturation ?? 100 },
      undefined,
      override,
    );
  }
  // The object form takes its override second; the older
  // `glaze(seed, undefined, config)` spelling still works.
  const override =
    typeof saturationOrConfig === 'object' && saturationOrConfig !== null
      ? saturationOrConfig
      : config;
  return createTheme(hueOrOptions, undefined, override);
}

/** Configure global glaze settings. */
glaze.configure = function configure(config: GlazeConfig): void {
  configureImpl(config);
};

/** Compose multiple themes into a palette. */
glaze.palette = function palette(
  themes: PaletteInput,
  options?: GlazePaletteOptions,
): GlazePalette {
  return createPalette(themes, options);
};

/**
 * Create a theme from a serialized `theme.export()` snapshot.
 * Prefer this over the legacy `glaze.from` alias.
 */
glaze.themeFrom = function themeFrom(data: GlazeThemeExport): GlazeTheme {
  return createThemeFromExport(data);
};

/** Compat alias for `glaze.themeFrom`. */
glaze.from = glaze.themeFrom;

/**
 * Create a standalone single-color token.
 *
 * **arg1 — the color** (four accepted shapes, discriminated by structure):
 *
 * | Shape | Example | Notes |
 * |---|---|---|
 * | Bare string | `'#26fcb2'`, `'rgb(38 252 178)'` | Hex or CSS color function (incl. `okhst()`) |
 * | Value object | `{ h: 152, s: 0.95, l: 0.74 }` | OKHSL, OKHST (`{h,s,t}`), `{r,g,b}`, `{l,c,h}` |
 * | `{ from, ...overrides }` | `{ from: '#fff', base: bg, contrast: 'AA' }` | Value + color overrides |
 * | Structured | `{ hue: 152, saturation: 95, tone: 74 }` | Full theme-style token |
 *
 * **arg2 — config override** (optional, all shapes):
 * Overrides the resolve-relevant global config fields for this token.
 * Fields that are omitted fall through to the live global config at
 * resolve time. Pass `false` for a tone window to disable clamping
 * entirely. `pastel` is instance-only (not set via `configure()`).
 *
 * ```ts
 * // Bare string — no overrides
 * glaze.color('#26fcb2')
 *
 * // From form — value + color overrides
 * glaze.color({ from: '#fff', base: bg, contrast: 'AA' })
 *
 * // Structured form — full theme-style token
 * glaze.color({ hue: 152, saturation: 95, tone: 74 })
 *
 * // Config override on any form
 * glaze.color('#26fcb2', { darkTone: false, autoFlip: false })
 * glaze.color({ from: '#fff', base: bg })
 * ```
 *
 * Defaults: every form defaults to `mode: 'auto'`. Value-shorthand forms
 * (bare strings and value objects) preserve light tone exactly
 * (`lightTone: false` locally). Structured form falls through to the live
 * global tone windows for omitted fields.
 *
 * Relative `tone: '+N'` and `contrast` anchor to the literal seed by
 * default; when `base` is set they anchor to the base's resolved variant
 * per scheme. Relative `hue: '+N'` always anchors to the seed, not the base.
 */
glaze.color = function color(
  input: GlazeFromInput | GlazeColorInput | GlazeColorValue,
  config?: GlazeConfigOverride,
): GlazeColorToken {
  if (typeof input === 'string') {
    return createColorTokenFromValue(input, undefined, config);
  }
  if (typeof input !== 'object' || input === null) {
    throw new GlazeError(
      `glaze.color: expected a color value or an input object (got ${showValue(input)}).`,
    );
  }

  // Object inputs — discriminate by key presence
  const obj = input as object;

  if ('from' in obj) {
    // The token reads its override fields off the input itself (`from` aside),
    // so a getter or a proxy field counts.
    const fromInput = input as GlazeFromInput;
    return createColorTokenFromValue(fromInput.from, fromInput, config);
  }

  if ('hue' in obj) {
    return createColorToken(input as GlazeColorInput, config);
  }

  // Value-object: { h, s, l }, { h, s, t }, { r, g, b }, or { l, c, h }
  return createColorTokenFromValue(input as GlazeColorValue, undefined, config);
};

/** Shared body of `glaze.shadow()` / `glaze.glow()`. */
function standaloneLighting(
  kind: LightingKind,
  input: GlazeLightingInput | GlazeGlowInput,
): ResolvedColorVariant {
  if (input?.bg === undefined) {
    throw new GlazeError(`glaze.${kind}(): "bg" is required.`);
  }
  if (
    typeof input.intensity !== 'number' ||
    !Number.isFinite(input.intensity)
  ) {
    throw new GlazeError(
      `glaze.${kind}(): "intensity" must be a finite number (got ${showValue(input.intensity)}).`,
    );
  }
  // The parser clamps a value past white or black (an `rgb()` channel over
  // 255, `l` over 1) to white or black, as the browser composites it.
  const bg = extractOkhslFromValue(input.bg as GlazeColorValue);
  const fg = input.fg
    ? extractOkhslFromValue(input.fg as GlazeColorValue)
    : undefined;
  const cfg = getConfig();
  const tuning = resolveLightingTuning(
    normalizeLightingTuning(kind, input.tuning, `glaze.${kind}() tuning`),
    kind === 'shadow' ? cfg.shadowTuning : cfg.glowTuning,
  );
  const result = computeLighting(kind, bg, fg, input.intensity, tuning, false);
  warnLightingShortfall(kind, undefined, undefined, result, tuning.headroom);
  const { h, s, t } = okhslToOkhst({
    h: result.h,
    s: result.s,
    l: result.l,
  });
  const variant: ResolvedColorVariant = { h, s, t, alpha: result.alpha };
  if (result.hdr) variant.hdr = toResolvedHdr(result.hdr);
  return variant;
}

/**
 * Compute a shadow over a surface: a translucent pigment whose opacity lands
 * `bg` exactly `intensity` tones darker once the browser composites it. The
 * optional object `fg` scales the step (a darker object casts a deeper
 * shadow).
 *
 * Both `bg` and `fg` accept any `GlazeColorValue` form: hex (`#rgb` /
 * `#rgba` / `#rrggbb` / `#rrggbbaa`), `rgb()` / `hsl()` / `okhsl()` /
 * `okhst()` / `oklch()` strings, or `{ r, g, b }` / `{ h, s, l }` /
 * `{ h, s, t }` / `{ l, c, h }` objects. Alpha components are dropped with
 * a warning. `GlazeColorValue` gives each form's component scales.
 */
glaze.shadow = function shadow(input: GlazeShadowInput): ResolvedColorVariant {
  return standaloneLighting('shadow', input);
};

/**
 * Compute a glow over a surface — the mirror of `glaze.shadow()`: the
 * composite lands `bg` exactly `intensity` tones lighter, and a lighter
 * object `fg` glows stronger. Accepts the same inputs, plus `tuning.headroom`
 * (merged over the global `glowTuning`): when the step would pass SDR white,
 * the result carries `hdr` — an opaque exposure of the SDR result, formatted
 * by `glaze.formatHdr()` — unless the pigment cannot lift a non-white `bg` at
 * all (see `GlowTuning.headroom`).
 */
glaze.glow = function glow(input: GlazeGlowInput): ResolvedColorVariant {
  return standaloneLighting('glow', input);
};

/** Format a resolved color variant as a CSS string. */
glaze.format = function format(
  variant: ResolvedColorVariant,
  colorFormat?: GlazeColorFormat,
  pastel?: boolean,
): string {
  if (typeof variant !== 'object' || variant === null) {
    throw new GlazeError(
      `glaze.format: expected a resolved variant (got ${showValue(variant)}).`,
    );
  }
  return formatVariant(variant, colorFormat, pastel);
};

/**
 * Format a variant's HDR value — set on a glow whose step crosses SDR white
 * with `headroom` above 0 — as extended `color(srgb R G B)`, with channels
 * that may exceed 1 (`1` is SDR white), or as the same color in linear light
 * with `'srgb-linear'`. Returns `undefined` for a variant without one.
 *
 * @example
 * ```ts
 * const v = glaze.glow({ bg: '#ffffff', intensity: 12, tuning: { headroom: 1 } });
 * glaze.format(v);                   // SDR: 'oklch(1 0 0)'
 * glaze.formatHdr(v);                // 'color(srgb 1.1813 1.1813 1.1813)'
 * glaze.formatHdr(v, 'srgb-linear'); // 'color(srgb-linear 1.4631 1.4631 1.4631)'
 * ```
 */
glaze.formatHdr = function formatHdr(
  variant: ResolvedColorVariant,
  hdrFormat: GlazeHdrFormat = 'srgb',
): string | undefined {
  return formatHdrVariant(variant, hdrFormat);
};

/**
 * Whether `glaze.color()` accepts `value`: a color string Glaze parses (hex or
 * one of its color functions, with or without alpha) or a valid value object.
 * Never throws and never warns, so it can screen user input before a call.
 *
 * @example
 * ```ts
 * glaze.isColor('#7a4dbf');  // true
 * glaze.isColor('rgb(1 2)'); // false
 * glaze.isColor('red');      // false: named colors aren't supported
 * ```
 */
glaze.isColor = function isColor(value: unknown): value is GlazeColorValue {
  return isColorValue(value);
};

/**
 * Measure a text color on a background: the WCAG 2 ratio and the signed APCA
 * Lc, scored the way the contrast solver scores them. Each takes a color value
 * or a resolved variant (read with its `pastel` flag). The pair is measured as
 * opaque: a string's alpha is dropped with a warning and a variant's alpha is
 * ignored, so paint a translucent color first with `glaze.composite()`.
 *
 * To keep a color readable on another, pair them instead (`base` +
 * `contrast`) and let Glaze solve it; this is for measuring a pair you
 * already have.
 *
 * @example
 * ```ts
 * glaze.contrast('#777777', '#ffffff'); // { wcag: 4.478…, apca: 71.11… }
 * glaze.contrast('#ffffff', '#000000').apca; // negative: light on dark
 * glaze.contrast(text.resolve().dark, page.resolve().dark).wcag;
 * ```
 */
glaze.contrast = function contrast(
  text: GlazeColorValue | ResolvedColorVariant,
  background: GlazeColorValue | ResolvedColorVariant,
): GlazeContrastResult {
  return measureContrast(text, background);
};

/**
 * The opaque color a translucent `top` variant paints over `bottom`, as the
 * browser composites it (`source-over` on gamma-encoded sRGB: 50% black over
 * white is the gamma midpoint, `rgb(127.5 127.5 127.5)`). `bottom` is painted
 * as opaque. Use it per scheme, for
 * example to measure or export what a translucent fill looks like on the page:
 *
 * ```ts
 * const painted = glaze.composite(fill.resolve().dark, page.resolve().dark);
 * glaze.format(painted, 'hex');
 * ```
 *
 * To keep text readable on a translucent fill, pair it with `base: fill` and
 * `backdrop: page` instead, and Glaze solves against the painted color.
 */
glaze.composite = function composite(
  top: ResolvedColorVariant,
  bottom: ResolvedColorVariant,
): ResolvedColorVariant {
  return compositeVariant(top, bottom);
};

/**
 * Create a theme from a hex color string.
 * Extracts hue and saturation from the color.
 */
glaze.fromHex = function fromHex(hex: string): GlazeTheme {
  const rgb = parseHex(hex);
  if (!rgb) {
    throw new GlazeError(`glaze: invalid hex color "${hex}".`);
  }
  const [h, s] = srgbToOkhsl(rgb);
  return createTheme({ hue: h, saturation: s * 100 });
};

/**
 * Create a theme from RGB values (0–255).
 * Extracts hue and saturation from the color.
 */
glaze.fromRgb = function fromRgb(r: number, g: number, b: number): GlazeTheme {
  const [h, s] = srgbToOkhsl([r / 255, g / 255, b / 255]);
  return createTheme({ hue: h, saturation: s * 100 });
};

/**
 * Rehydrate a `glaze.color()` token from a `.export()` snapshot.
 *
 * The snapshot is a plain JSON-safe object containing the original
 * input value, overrides (with any `base` token recursively serialized),
 * and the effective config freeze from export time. The reconstructed
 * token pins that freeze as its local override.
 *
 * @example
 * ```ts
 * const text = glaze.color({ from: '#1a1a1a', contrast: 'AA' });
 * const data = text.export();           // JSON-safe
 * localStorage.setItem('text', JSON.stringify(data));
 * // ...later...
 * const restored = glaze.colorFrom(JSON.parse(localStorage.getItem('text')!));
 * ```
 */
glaze.colorFrom = function colorFrom(
  data: GlazeColorTokenExport,
): GlazeColorToken {
  return colorFromExport(data);
};

/**
 * Rehydrate a palette from a `palette.export()` snapshot.
 */
glaze.paletteFrom = function paletteFrom(
  data: GlazePaletteExport,
): GlazePalette {
  return createPaletteFromExport(data);
};

// Typed explicitly: the declaration bundler would write `typeof isThemeExport`
// inside `namespace glaze`, where the name means the static itself, and the
// published guard would come out as `any`.

/** Type guard for theme authoring snapshots. */
glaze.isThemeExport = isThemeExport as (
  value: unknown,
) => value is GlazeThemeExport;

/** Type guard for color-token authoring snapshots. */
glaze.isColorTokenExport = isColorTokenExport as (
  value: unknown,
) => value is GlazeColorTokenExport;

/** Type guard for palette authoring snapshots. */
glaze.isPaletteExport = isPaletteExport as (
  value: unknown,
) => value is GlazePaletteExport;

/** Get the current global configuration (for testing/debugging). */
glaze.getConfig = function getConfig(): GlazeConfigResolved {
  return snapshotConfig();
};

/** Reset global configuration to defaults. */
glaze.resetConfig = function resetConfig(): void {
  resetConfigImpl();
};
