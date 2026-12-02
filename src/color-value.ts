/**
 * Parsing and validation for `GlazeColorValue` — the literal color forms.
 *
 * Hex, the CSS color functions Glaze emits, and the four value-object shapes all
 * land here and come out as OKHSL. Split out of `color-token.ts` so both
 * consumers can reach it without an import cycle: standalone `glaze.color()`
 * tokens build on it, and the resolver needs it for a theme color's `from`. It
 * depends on nothing but the color math, `okhst.ts`, `hc-pair.ts`'s
 * `showValue` and `errors.ts`, which is what keeps that true.
 *
 * A string's alpha component is dropped unread, with a warning
 * (`extractOkhslFromValue`); `readColorValue` keeps it instead, read as
 * strictly as the other components (`keepAlpha`); `isColorValue` behind
 * `glaze.isColor` accepts what `glaze.color()` accepts, without throwing or
 * warning.
 */

import { GlazeError } from './errors';
import {
  hslToSrgb,
  oklabToOkhsl,
  parseHexAlpha,
  srgbToOkhsl,
} from './okhsl-color-math';
import { showValue } from './hc-pair';
import { okhstToOkhsl } from './okhst';
import type {
  GlazeColorValue,
  OkhslColor,
  OkhstColor,
  OklchColor,
  RgbColor,
} from './types';

/**
 * Matches the color functions Glaze itself emits (`rgb()`, `hsl()`, `okhsl()`,
 * `okhst()`, `oklch()`) plus their legacy alpha aliases (`rgba()`, `hsla()`).
 *
 * Only numeric components are supported, plus the CSS keyword `none` (a missing
 * component, read as 0 as CSS renders it); named colors (`red`) and
 * relative-color syntax (`from <color> ...`) are out of scope. A hue takes a
 * bare number (degrees) or `deg` / `turn` / `rad` / `grad`.
 */
const COLOR_FN_RE = /^(rgba?|hsla?|okhsl|okhst|oklch)\(\s*([^)]*)\s*\)$/i;

/** One numeric component: a CSS number with an optional unit. */
const COMPONENT_RE = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i;

/** Degrees per unit of each CSS angle unit. */
const ANGLE_UNITS: Record<string, number> = {
  '': 1,
  deg: 1,
  turn: 360,
  rad: 180 / Math.PI,
  grad: 0.9,
};

function readComponent(
  raw: string,
  input: string,
  units: Record<string, number>,
): number {
  if (raw.toLowerCase() === 'none') return 0;
  const m = COMPONENT_RE.exec(raw);
  const scale = m ? units[m[2].toLowerCase()] : undefined;
  const value = m ? parseFloat(m[1]) * (scale ?? NaN) : NaN;
  if (!Number.isFinite(value)) {
    throw new GlazeError(`glaze: invalid component "${raw}" in "${input}".`);
  }
  return value;
}

/** A number, or a percentage of `percentScale`. */
function parseNumberOrPercent(
  raw: string,
  percentScale: number,
  input: string,
): number {
  return readComponent(raw, input, { '': 1, '%': percentScale / 100 });
}

/** A hue in degrees. */
function parseHue(raw: string, input: string): number {
  return readComponent(raw, input, ANGLE_UNITS);
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Split the body of a CSS color function into its components and its alpha
 * component, when it has one.
 *
 * Handles both modern slash syntax (`R G B / A` or `R, G, B / A`) and
 * legacy comma syntax (`R, G, B, A`).
 */
function splitColorBody(body: string): {
  components: string[];
  alpha?: string;
} {
  const slashIdx = body.indexOf('/');
  if (slashIdx !== -1) {
    const components = body
      .slice(0, slashIdx)
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean);
    const alpha = body.slice(slashIdx + 1).trim();
    return alpha.length > 0 ? { components, alpha } : { components };
  }

  const components = body.split(/[\s,]+/).filter(Boolean);
  if (components.length === 4) {
    const alpha = components.pop();
    return { components, alpha };
  }
  return { components };
}

/** Inputs already warned about, so a re-parsed `from` warns once. */
const warnedAlpha = new Set<string>();

function warnDroppedAlpha(input: string): void {
  if (warnedAlpha.has(input)) return;
  if (warnedAlpha.size >= 256) warnedAlpha.clear();
  warnedAlpha.add(input);
  console.warn(
    `glaze: alpha component dropped from "${input}"; use the color's \`opacity\`, glaze.color({ from, keepAlpha: true }), or a transparent mix for translucency.`,
  );
}

/**
 * A color string read without its alpha: its OKHSL color, plus the alpha
 * component as written, when it has one (a hex alpha already as 0–1). The
 * alpha is read only by a caller that keeps it.
 */
interface ColorStringParts {
  color: OkhslColor;
  alpha?: number | string;
}

/**
 * Split a color string into its color and its alpha component, as written.
 * Every color component is read strictly; the alpha is not read at all, so a
 * string whose alpha is unreadable still parses, as it did before alpha could
 * be kept.
 */
function readColorStringParts(input: string): ColorStringParts {
  if (input.startsWith('#')) {
    const parsed = parseHexAlpha(input);
    if (!parsed) throw new GlazeError(`glaze: invalid hex color "${input}".`);
    const [h, s, l] = srgbToOkhsl(parsed.rgb);
    const color = { h, s, l };
    return parsed.alpha === undefined
      ? { color }
      : { color, alpha: parsed.alpha };
  }

  const m = input.match(COLOR_FN_RE);
  if (!m) {
    throw new GlazeError(`glaze: unsupported color string "${input}".`);
  }

  const { components, alpha } = splitColorBody(m[2].trim());
  if (components.length !== 3) {
    throw new GlazeError(`glaze: expected 3 components in "${input}".`);
  }
  const color = readColorComponents(m[1].toLowerCase(), components, input);
  return alpha === undefined ? { color } : { color, alpha };
}

/**
 * A color read from a value: its OKHSL color, plus the alpha a string gave it
 * (0–1), when it gave one. Value objects have no alpha.
 */
export interface ReadColor {
  color: OkhslColor;
  alpha?: number;
}

/**
 * Parse a color string and keep its alpha, with no warning. The alpha is read
 * as strictly as the other components: a number (0–1) or a percentage,
 * clamped as CSS clamps it, or `none` (0); anything else throws.
 */
export function readColorString(input: string): ReadColor {
  const { color, alpha } = readColorStringParts(input);
  if (alpha === undefined) return { color };
  return {
    color,
    alpha:
      typeof alpha === 'number'
        ? alpha
        : clamp01(parseNumberOrPercent(alpha, 1, input)),
  };
}

/**
 * Parse a color string. An alpha component is dropped unread, with a warning
 * once per string: a color's translucency is its `opacity`.
 */
export function parseColorString(input: string): OkhslColor {
  const { color, alpha } = readColorStringParts(input);
  if (alpha !== undefined) warnDroppedAlpha(input);
  return color;
}

/** A color function's three components, read as its function reads them. */
function readColorComponents(
  fn: string,
  components: string[],
  input: string,
): OkhslColor {
  // Out-of-range values clamp, as CSS clamps them at parse time: a channel
  // past 255, a lightness past 100%, a negative chroma.
  const [c0, c1, c2] = components;
  switch (fn) {
    case 'rgb':
    case 'rgba': {
      const r = clamp01(parseNumberOrPercent(c0, 255, input) / 255);
      const g = clamp01(parseNumberOrPercent(c1, 255, input) / 255);
      const b = clamp01(parseNumberOrPercent(c2, 255, input) / 255);
      const [h, s, l] = srgbToOkhsl([r, g, b]);
      return { h, s, l };
    }
    case 'hsl':
    case 'hsla': {
      const h = parseHue(c0, input);
      const s = clamp01(parseNumberOrPercent(c1, 1, input));
      const l = clamp01(parseNumberOrPercent(c2, 1, input));
      const [oh, os, ol] = srgbToOkhsl(hslToSrgb(h, s, l));
      return { h: oh, s: os, l: ol };
    }
    case 'okhsl': {
      const h = parseHue(c0, input);
      const s = clamp01(parseNumberOrPercent(c1, 1, input));
      const l = clamp01(parseNumberOrPercent(c2, 1, input));
      return { h, s, l };
    }
    case 'okhst': {
      const h = parseHue(c0, input);
      const s = clamp01(parseNumberOrPercent(c1, 1, input));
      const t = clamp01(parseNumberOrPercent(c2, 1, input));
      return okhstToOkhsl({ h, s, t });
    }
    case 'oklch': {
      const L = clamp01(parseNumberOrPercent(c0, 1, input));
      // Per CSS Color 4: chroma percent maps `100% → 0.4`.
      const C = Math.max(0, parseNumberOrPercent(c1, 0.4, input));
      const hDeg = parseHue(c2, input);
      const hRad = (hDeg * Math.PI) / 180;
      const a = C * Math.cos(hRad);
      const b = C * Math.sin(hRad);
      const [h, s, l] = oklabToOkhsl([L, a, b]);
      return { h, s, l };
    }
  }
  throw new GlazeError(`glaze: unsupported color function "${fn}".`);
}

// ============================================================================
// Input validation
// ============================================================================

/**
 * Validate a user-supplied `OkhslColor`. Catches the common 0-100 vs 0-1
 * confusion (the structured form uses 0-100, OKHSL objects use 0-1).
 */
export function validateOkhslColor(value: OkhslColor): void {
  const { h, s, l } = value;
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) {
    throw new GlazeError(
      'glaze.color: OkhslColor h/s/l must be finite numbers.',
    );
  }
  assertNonNegative('OkhslColor', { s, l });
  if (s > 1.5 || l > 1.5) {
    throw new GlazeError(
      'glaze.color: OkhslColor s/l must be in 0–1 range. Did you mean the structured form { hue, saturation, tone } (which uses 0–100)?',
    );
  }
}

/** Reject a negative 0–1 component, naming it: no color has one. */
function assertNonNegative(kind: string, fields: Record<string, number>): void {
  for (const [key, n] of Object.entries(fields)) {
    if (n < 0) {
      throw new GlazeError(
        `glaze.color: ${kind} ${key} must be 0 or more (got ${n}).`,
      );
    }
  }
}

/** Validate a user-supplied `{ r, g, b }` object in 0–255. */
export function validateRgbColor(value: RgbColor): void {
  for (const key of ['r', 'g', 'b'] as const) {
    const n = value[key];
    if (!Number.isFinite(n) || n < 0 || n > 255) {
      throw new GlazeError(
        `glaze.color: RgbColor ${key} must be a finite number in 0–255 (got ${n}).`,
      );
    }
  }
}

/** Validate a user-supplied `{ l, c, h }` OKLCh object. */
export function validateOklchColor(value: OklchColor): void {
  const { l, c, h } = value;
  if (!Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(h)) {
    throw new GlazeError(
      'glaze.color: OklchColor l/c/h must be finite numbers.',
    );
  }
  assertNonNegative('OklchColor', { l, c });
  if (l > 1.5 || c > 1.5) {
    throw new GlazeError(
      'glaze.color: OklchColor l/c must be in 0–1 range (matching oklch() strings).',
    );
  }
}

export function oklchComponentsToOkhsl(
  l: number,
  c: number,
  hDeg: number,
): OkhslColor {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  const [h, s, outL] = oklabToOkhsl([l, a, b]);
  return { h, s, l: outL };
}

/**
 * A detached copy of a color value. A value object is read by property access
 * once its shape is known, so a getter, an inherited field or a proxy copies
 * like a plain field (a spread would drop the first two). Strings, and shapes
 * the parser rejects anyway, pass through.
 */
export function copyColorValue<T extends GlazeColorValue>(value: T): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return value;
  }
  const v = value as unknown as Record<string, unknown>;
  if (isRgbColorObject(value)) return { r: v.r, g: v.g, b: v.b } as T;
  if (isOklchColorObject(value)) return { l: v.l, c: v.c, h: v.h } as T;
  if (isOkhstColorObject(value)) return { h: v.h, s: v.s, t: v.t } as T;
  return { h: v.h, s: v.s, l: v.l } as T;
}

export function isRgbColorObject(value: object): value is RgbColor {
  return 'r' in value && 'g' in value && 'b' in value;
}

export function isOklchColorObject(value: object): value is OklchColor {
  return 'c' in value && 'l' in value && 'h' in value;
}

export function isOkhstColorObject(value: object): value is OkhstColor {
  return 't' in value && 'h' in value && 's' in value;
}

/** Validate a user-supplied `{ h, s, t }` OKHST object (s/t in 0–1). */
export function validateOkhstColor(value: OkhstColor): void {
  const { h, s, t } = value;
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(t)) {
    throw new GlazeError(
      'glaze.color: OkhstColor h/s/t must be finite numbers.',
    );
  }
  assertNonNegative('OkhstColor', { s, t });
  if (s > 1.5 || t > 1.5) {
    throw new GlazeError(
      'glaze.color: OkhstColor s/t must be in 0–1 range. Did you mean the structured form { hue, saturation, tone } (which uses 0–100)?',
    );
  }
}

/**
 * Extract an OKHSL color from any `GlazeColorValue` form. Also used by
 * `glaze.shadow()` / `glaze.glow()` so all their inputs (hex, color
 * functions, OKHSL, literal objects) go through one parser. A value object's
 * 0–1 field that passed its check above 1 (up to 1.5) clamps to 1, as the
 * same value in a color function does.
 */
export function extractOkhslFromValue(value: GlazeColorValue): OkhslColor {
  if (typeof value === 'string') return parseColorString(value);
  return readColorObject(value);
}

/**
 * Read any `GlazeColorValue` like `extractOkhslFromValue`, but keep a string's
 * alpha instead of warning that it was dropped (`keepAlpha`).
 */
export function readColorValue(value: GlazeColorValue): ReadColor {
  if (typeof value === 'string') return readColorString(value);
  return { color: readColorObject(value) };
}

/**
 * Whether `value` is a `GlazeColorValue` that `glaze.color()` accepts, read as
 * `glaze.color()` reads it (an alpha component is not read). Never throws and
 * never warns: any error while reading it, a throwing getter included, means
 * false.
 */
export function isColorValue(value: unknown): value is GlazeColorValue {
  try {
    if (typeof value === 'string') readColorStringParts(value);
    else readColorObject(value as Exclude<GlazeColorValue, string>);
    return true;
  } catch {
    return false;
  }
}

function readColorObject(value: Exclude<GlazeColorValue, string>): OkhslColor {
  if (typeof value !== 'object' || value === null) {
    throw new GlazeError(
      `glaze: a color must be a string or a color object (got ${showValue(value)}).`,
    );
  }
  if (Array.isArray(value)) {
    throw new GlazeError(
      'glaze.color: RGB tuple [r, g, b] is no longer supported — use { r, g, b } instead.',
    );
  }
  if (isRgbColorObject(value)) {
    validateRgbColor(value);
    const [h, s, l] = srgbToOkhsl([
      value.r / 255,
      value.g / 255,
      value.b / 255,
    ]);
    return { h, s, l };
  }
  if (isOklchColorObject(value)) {
    validateOklchColor(value);
    return oklchComponentsToOkhsl(clamp01(value.l), value.c, value.h);
  }
  if (isOkhstColorObject(value)) {
    validateOkhstColor(value);
    return okhstToOkhsl({
      h: value.h,
      s: clamp01(value.s),
      t: clamp01(value.t),
    });
  }
  validateOkhslColor(value);
  return { h: value.h, s: clamp01(value.s), l: clamp01(value.l) };
}
