/**
 * Glaze type definitions.
 */

import type { ApcaPreset, ContrastPreset } from './contrast-solver';

// ============================================================================
// Value types
// ============================================================================

/** A value or [normal, high-contrast] pair. */
export type HCPair<T> = T | [T, T];

/** Bare WCAG contrast target: a ratio number or a named preset. */
export type MinContrast = number | ContrastPreset;

/**
 * A contrast floor with a pluggable metric.
 *
 * - `number` / `ContrastPreset`: a WCAG ratio (bare form).
 * - `{ wcag }`: WCAG ratio or preset, optionally an HC pair.
 * - `{ apca }`: APCA Lc target (absolute value or preset), optionally an HC pair.
 *
 * The `[normal, highContrast]` pair may live at the outer level
 * (`[4.5, 7]`, `[{ wcag: 4.5 }, { wcag: 7 }]`) or inside the metric
 * (`{ wcag: [4.5, 7] }`, `{ apca: [45, 60] }`, `{ apca: ['content', 'body'] }`).
 */
export type ContrastSpec =
  | number
  | ContrastPreset
  | { wcag: HCPair<number | ContrastPreset> }
  | { apca: HCPair<number | ApcaPreset> };

// ============================================================================
// Color role
// ============================================================================

/**
 * The semantic role a color plays against its base, used to fix APCA contrast
 * polarity (which side is the foreground vs the background). WCAG is
 * symmetric, so role never changes WCAG results.
 */
export type Role = 'text' | 'surface' | 'border';

/**
 * Any string accepted as a `role`. Canonical values plus aliases normalized by
 * `normalizeRole` (see `roles.ts`): `surface` (bg/background/fill/canvas/
 * paper/layer), `text` (fg/foreground/content/ink/label/stroke), `border`
 * (divider/outline/separator/hairline/rule).
 */
export type RoleInput =
  | Role
  | 'bg'
  | 'background'
  | 'fill'
  | 'canvas'
  | 'paper'
  | 'layer'
  | 'fg'
  | 'foreground'
  | 'content'
  | 'ink'
  | 'label'
  | 'stroke'
  | 'divider'
  | 'outline'
  | 'separator'
  | 'hairline'
  | 'rule';

export type AdaptationMode = 'auto' | 'fixed' | 'static';

/** A signed relative offset string, e.g. '+20' or '-15.5'. */
export type RelativeValue = `+${number}` | `-${number}`;

/**
 * Force a color to a tone extreme:
 * - `'max'`: the highest tone in the active scheme range/window.
 * - `'min'`: the lowest tone.
 *
 * Under `mode: 'auto'` the extreme inverts in the dark scheme (so `'max'`
 * tracks the inversion and becomes the darkest tone). No `base` required.
 */
export type ExtremeValue = 'max' | 'min';

/**
 * A tone value as authored on a color.
 * - Number: absolute tone (0–100).
 * - `'+N'` / `'-N'`: relative to the base's tone (requires `base`).
 * - `'max'` / `'min'`: forced to the scheme's tone extreme (no base needed).
 */
export type ToneValue = number | RelativeValue | ExtremeValue;

/**
 * Color format for output.
 * - `'oklch'` (the default), `'rgb'`, `'hsl'` — CSS color functions.
 * - `'hex'` — `#rrggbb`, or `#rrggbbaa` when translucent: 8 bits per channel,
 *   for consumers that parse only hex (d3-color, mapbox-gl, canvas, payment
 *   widgets).
 * - `'okhsl'`, `'okhst'` — Glaze's own spaces, for `tasty()` only.
 */
export type GlazeColorFormat =
  | 'okhsl'
  | 'okhst'
  | 'rgb'
  | 'hsl'
  | 'oklch'
  | 'hex';

/**
 * Output format for an HDR glow value (`glaze.formatHdr()`), its brightest
 * channel past 1 (SDR white):
 * - `'srgb'` (default, and what every exporter writes) — extended
 *   `color(srgb R G B)`: the sRGB transfer function continued past 1, the
 *   channels a WebGPU `'srgb'` canvas and the platform extended-sRGB color
 *   spaces take as they are.
 * - `'srgb-linear'` — `color(srgb-linear R G B)`: the same color in linear
 *   light, for consumers that take linear channels.
 *
 * No other form: OKLCH lightness clamps at parse time, `rgb()` / `hsl()`
 * cannot go past white, and the `rec2100-*` spaces would tie the value to an
 * absolute reference white it doesn't need.
 */
export type GlazeHdrFormat = 'srgb' | 'srgb-linear';

/**
 * Controls which scheme variants are generated in the export.
 * Light is always included (it's the default).
 */
export interface GlazeOutputModes {
  /** Include dark scheme variants. Default: true. */
  dark?: boolean;
  /**
   * Include high-contrast variants (both light-HC and dark-HC). Default: false.
   *
   * Independent of `contrastLevel` — the level positions the normal variants
   * while these stay the true high-contrast resolution, so the two compose. The
   * exception is a global level of 100, where the normal variants already *are*
   * the high-contrast ones: the tier would duplicate them and is dropped.
   * @see GlazeConfig.contrastLevel
   */
  highContrast?: boolean;
  /**
   * Include the HDR tier of glows past SDR white (`variant.hdr`, set by
   * `GlowTuning.headroom`). Default: false — every exporter's output stays
   * byte-identical to SDR even when a headroom is set.
   *
   * When on, each exporter adds the HDR values next to the SDR ones it
   * already emits (only for the scheme variants the other modes include),
   * always written as extended `color(srgb R G B)`: Tasty `hdr` state keys,
   * `json()` `lightHdr` / `darkHdr` / … keys, `tokens()` `lightHdr` / … maps,
   * Tailwind blocks under `hdrSelector`, DTCG `$extensions`. `css()` reads
   * its own `hdr` option, which falls back to this.
   *
   * The data tiers (DTCG, `json()`, `tokens()`) are what native apps and
   * WebGPU canvases read. The CSS-family tiers (Tasty, `css()`, Tailwind) are
   * experimental: no browser paints a CSS color past SDR white yet. Prefer
   * turning this on per call (`theme.dtcg({ modes: { hdr: true } })`) over
   * globally.
   */
  hdr?: boolean;
}

// ============================================================================
// Color definitions
// ============================================================================

/** Hex color string for DX hints. Runtime validation in `parseHex()`. */
export type HexColor = `#${string}`;

/** Direct OKHSL color input. */
export interface OkhslColor {
  h: number;
  s: number;
  l: number;
}

/**
 * Direct OKHST color input — OKHSL with the lightness axis replaced by the
 * contrast-uniform tone axis. `h`: 0–360, `s`: 0–1, `t`: 0–1 (tone).
 */
export interface OkhstColor {
  h: number;
  s: number;
  t: number;
}

/** sRGB components in 0–255 (value-shorthand object form). */
export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/** OKLCh components matching CSS `oklch(L C H)` (L/C: 0–1, H: degrees). */
export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface RegularColorDef {
  /**
   * Seed this color from a literal color instead of from the theme.
   *
   * Accepts the same values as `glaze.color()` — hex, `rgb()`, `hsl()`,
   * `okhsl()`, `okhst()`, `oklch()`, or a value object. It supplies three
   * things at once: `hue`, `tone`, and — unlike every other color in a theme —
   * an **absolute saturation** rather than a factor of the seed. That last
   * part is the point: a color can now be more saturated than its theme, so
   * honoring a brand color no longer means re-seeding the whole theme to reach
   * it.
   *
   * The **light, normal-contrast** variant reproduces the value exactly
   * (a local `lightTone: false`, matching the value-shorthand form of
   * `glaze.color()`). Dark and high-contrast variants adapt as usual — they
   * are where readability outranks fidelity, and a color pinned across every
   * scheme would defeat both. A `contrast` floor still applies everywhere and
   * still only moves the color when the authored value misses it.
   *
   * Sibling fields override what the value supplied, so
   * `{ from: '#2F5BFF', hue: 300 }` keeps its saturation and tone but rotates
   * the hue.
   */
  from?: GlazeColorValue;
  /**
   * Tone value (0–100, contrast-uniform — see https://glaze.tenphi.me/okhst/).
   * - Number: absolute tone.
   * - String ('+N' / '-N'): relative to base color's tone (requires `base`).
   * - `'max'` / `'min'`: force to the scheme's tone extreme (no base needed).
   *
   * Defaults to the tone of `from` when that is set.
   */
  tone?: HCPair<ToneValue>;
  /**
   * Saturation factor applied to the seed saturation (0–1, default: 1).
   *
   * With `from`, an explicit value here is still a factor of the seed and
   * overrides the absolute saturation the color carried.
   */
  saturation?: number;
  /**
   * Hue override for this color.
   * - Number: absolute hue (0–360).
   * - String ('+N' / '-N'): relative to the theme seed hue.
   */
  hue?: number | RelativeValue;
  /**
   * Dark-scheme hue override. Applies to the `dark` and `darkContrast`
   * variants; falls back to `hue` when omitted.
   * - Number: absolute hue (0–360).
   * - String ('+N' / '-N'): relative to the theme's **dark** seed hue
   *   (`GlazeTheme.darkHue`, itself defaulting to the light seed hue).
   *
   * Ignored under `mode: 'static'`, which pins one value across all schemes.
   */
  darkHue?: number | RelativeValue;
  /**
   * Dark-scheme saturation factor (0–1) applied to the dark seed
   * saturation. Applies to the `dark` and `darkContrast` variants; falls
   * back to `saturation` when omitted.
   *
   * When set, the global `darkDesaturation` reduction is **not** applied on
   * top — the resulting saturation is taken literally. Ignored under
   * `mode: 'static'`.
   */
  darkSaturation?: number;

  /** Name of another color in the same theme (dependent color). */
  base?: string;
  /**
   * Contrast floor against the base color. A bare number/preset is WCAG;
   * use `{ wcag }` / `{ apca }` to pick the metric. Accepts an HC pair.
   */
  contrast?: HCPair<ContrastSpec>;

  /** Adaptation mode. Default: 'auto'. */
  mode?: AdaptationMode;

  /**
   * Whether to flip out-of-bounds results to the opposite side instead of
   * clamping to the extreme. Affects both:
   * - relative `tone`: when `base ± delta` exceeds `[0, 100]`, mirror the
   *   delta to the other side of the base. If the mirrored target is also
   *   out of range, keep the original delta and clamp on the authored side.
   * - `contrast`: when the requested direction can't meet the floor, try the
   *   opposite side (same as the global `autoFlip`).
   *
   * Defaults to the global `autoFlip` config (default `true`). Set `false`
   * to clamp instead.
   */
  autoFlip?: boolean;

  /**
   * Fixed opacity (0–1).
   * Output includes alpha in the CSS value.
   * Does not affect contrast resolution — a semi-transparent color
   * has no fixed perceived tone, so `contrast` and `opacity`
   * should not be combined (a console.warn is emitted).
   */
  opacity?: number;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Semantic role against `base`: how this color is used. Fixes APCA contrast
   * polarity (the argument order in `apcaContrast`). WCAG is symmetric so it
   * never affects WCAG results.
   *
   * Resolution: explicit `role` wins; else inferred from the color name when
   * `inferRole` is enabled (default); else the opposite of the base's role;
   * else defaults to `'text'` (foreground).
   */
  role?: RoleInput;

  /**
   * Whether this color is inherited by child themes created via `extend()`.
   * Default: true. Set to false to make this color local to the current theme.
   */
  inherit?: boolean;
}

/**
 * Tuning shared by `shadow` and `glow`. Global defaults come from
 * `shadowTuning` / `glowTuning`; a per-color `tuning` merges over them field
 * by field.
 */
export interface LightingTuning {
  /**
   * β — how strongly the object (`fg`) scales the step. The step is
   * `intensity × k` with `k = max(0, 1 + β · d · (t_bg − t_fg) / 100)`,
   * `d = +1` for a shadow and `−1` for a glow: a darker object deepens its
   * shadow, a lighter one strengthens its glow. An object at the surface's
   * own tone (or no `fg`) gives exactly `intensity`. `0` ignores the object.
   * Default: 0.5.
   */
  objectInfluence?: number;
  /**
   * Pigment saturation (0–1) in the surface's hue. Default: 0 (neutral black /
   * white). Shows only with `reach` below 1 — pure black and white have no hue.
   * A neutral surface has no hue either: there the tint takes the object's
   * hue with `hueBleed` above 0, and the pigment stays neutral otherwise.
   */
  tint?: number;
  /**
   * Where the pigment sits (0–1): the fraction of the way from the surface's
   * tone to black (shadow) / white (glow). Default: 1 (pure black / white),
   * the most reach. Lower values let a `tint` show at the cost of reach.
   */
  reach?: number;
  /**
   * Pull (0–1) of the pigment hue from the surface's hue toward the object's
   * (`fg`) hue. Default: 0. Needs `fg`, a `tint`, and `reach` below 1 to show.
   */
  hueBleed?: number;
}

/**
 * Tuning for `shadow` colors: the shared {@link LightingTuning}. It has no
 * `headroom` — a shadow darkens toward black, and nothing goes below black —
 * so a `headroom` set on a shadow's tuning throws.
 */
export type ShadowTuning = LightingTuning;

/** Tuning for `glow` colors: the shared {@link LightingTuning} plus HDR `headroom`. */
export interface GlowTuning extends LightingTuning {
  /**
   * Stops above SDR white a glow may use when its step crosses white. Default:
   * 0 (SDR only). Counted in stops — doublings of SDR white's luminance — not
   * as a ratio: `1` allows up to 2× white, `2` up to 4×. Must be a finite
   * number ≥ 0; values above 2 clamp to 2 with a one-time warning.
   *
   * Only a glow whose target tone (surface tone + `intensity × k`) passes 100
   * gets an HDR value: the variant's `hdr`, an opaque exposure of what SDR
   * paints at its brightest — the pigment at full opacity, or a white surface
   * no pigment can lift — plus a gain in stops. A pigment that cannot lift a
   * non-white surface at all (`reach: 0` on a gray surface, say) paints
   * nothing in SDR, so it gets no HDR value either and keeps the SDR "cannot
   * reach" warning. On a chromatic surface a `reach: 0` gray can measure
   * slightly brighter than the surface and pins at full opacity instead.
   * Nothing about the SDR variant changes. The gain lands the exact step when
   * the headroom allows it; the brightest linear channel caps at `2^headroom`.
   * High-contrast schemes use the same headroom.
   *
   * The HDR value lands the whole step, not just the part past white. A
   * full-reach glow (the default `reach: 1`) is pinned at white, so its HDR
   * value starts at white (`exposure` → 0) as the target passes 100. A glow
   * with `reach` below 1 is pinned at its pigment, below white: just under 100
   * it stays short there (and warns), and just past 100 its HDR value jumps to
   * the exact step.
   */
  headroom?: number;
}

/**
 * A translucent dark overlay that lands the surface (`bg`) exactly
 * `intensity` tones darker in every scheme — a shade for state layers and
 * scrims, or, with `fg`, an object-aware drop shadow.
 */
export interface ShadowColorDef {
  type: 'shadow';
  /**
   * The surface the shadow falls on. Must reference a color that is not a
   * shadow or glow.
   */
  bg: string;
  /**
   * The object casting the shadow (e.g. the card). A darker object casts a
   * deeper shadow, a lighter one a softer shadow — see
   * `LightingTuning.objectInfluence`. Omit for an exact shade of `intensity`
   * tones. Must reference a color that is not a shadow or glow.
   */
  fg?: string;
  /**
   * Tone step, 0–100: how many tones darker than `bg` the composite lands.
   * Supports [normal, highContrast] pair.
   */
  intensity: HCPair<number>;
  /** Override default tuning. Merged field-by-field with global `shadowTuning`. */
  tuning?: ShadowTuning;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Whether this color is inherited by child themes created via `extend()`.
   * Default: true. Set to false to make this color local to the current theme.
   */
  inherit?: boolean;
}

/**
 * The mirror of {@link ShadowColorDef}: a translucent light overlay that lands
 * the surface (`bg`) exactly `intensity` tones lighter in every scheme — for
 * dark-mode elevation, edge highlights, and lightening state layers.
 */
export interface GlowColorDef {
  type: 'glow';
  /**
   * The surface the glow falls on. Must reference a color that is not a
   * shadow or glow.
   */
  bg: string;
  /**
   * The object emitting the glow. A lighter object glows stronger, a darker
   * one weaker — see `LightingTuning.objectInfluence`. Omit for an exact tint
   * of `intensity` tones. Must reference a color that is not a shadow or glow.
   */
  fg?: string;
  /**
   * Tone step, 0–100: how many tones lighter than `bg` the composite lands.
   * Supports [normal, highContrast] pair.
   */
  intensity: HCPair<number>;
  /** Override default tuning. Merged field-by-field with global `glowTuning`. */
  tuning?: GlowTuning;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Whether this color is inherited by child themes created via `extend()`.
   * Default: true. Set to false to make this color local to the current theme.
   */
  inherit?: boolean;
}

export interface MixColorDef {
  type: 'mix';
  /** Background/base color name — the "from" color. */
  base: string;
  /** Target color name — the "to" color to mix toward. */
  target: string;
  /**
   * Mix ratio 0–100 (0 = pure base, 100 = pure target).
   * In 'transparent' blend mode, this controls the opacity of the target.
   * Supports [normal, highContrast] pair.
   */
  value: HCPair<number>;
  /**
   * Blending mode. Default: 'opaque'.
   * - 'opaque': produces a solid color by interpolating base and target.
   * - 'transparent': produces the target color with alpha = value/100.
   */
  blend?: 'opaque' | 'transparent';
  /**
   * Interpolation color space for opaque blending. Default: 'okhsl'.
   * - 'okhsl': perceptually uniform, consistent with Glaze's internal model.
   * - 'srgb': linear-light sRGB interpolation (like CSS
   *   `color-mix(in srgb-linear, …)`).
   *
   * Ignored for 'transparent' blend: the browser composites that one, and
   * its contrast solve models the browser (`source-over` on gamma-encoded
   * sRGB).
   */
  space?: 'okhsl' | 'srgb';
  /**
   * Minimum contrast between the base and the resulting color.
   * In 'opaque' mode, adjusts the mix ratio to meet contrast.
   * In 'transparent' mode, adjusts opacity to meet contrast against the composite.
   * A bare number/preset is WCAG; use `{ wcag }` / `{ apca }` to pick the
   * metric. Supports [normal, highContrast] pair.
   */
  contrast?: HCPair<ContrastSpec>;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Semantic role of the mixed result against `base`. Same semantics as
   * `RegularColorDef.role` (fixes APCA polarity). Resolution and defaults
   * are identical.
   */
  role?: RoleInput;

  /**
   * Whether this color is inherited by child themes created via `extend()`.
   * Default: true. Set to false to make this color local to the current theme.
   */
  inherit?: boolean;
}

export type ColorDef =
  | RegularColorDef
  | ShadowColorDef
  | GlowColorDef
  | MixColorDef;

export type ColorMap = Record<string, ColorDef>;

// ============================================================================
// Resolved internal types
// ============================================================================

/**
 * Resolved color for a single scheme variant.
 *
 * Stored in OKHST: `h` / `s` are OKHSL hue/saturation, `t` is the canonical
 * contrast-uniform tone (0–1, reference eps). Convert to OKHSL lightness via
 * `variantToOkhsl` at the rendering / luminance edges.
 */
export interface ResolvedColorVariant {
  /** OKHSL hue (0–360). */
  h: number;
  /** OKHSL saturation (0–1). */
  s: number;
  /** Canonical tone (0–1, reference eps). */
  t: number;
  /** Opacity (0–1). Default: 1. */
  alpha: number;
  /**
   * Effective `pastel` flag used while resolving this variant (author def or
   * config fallback). Carried on the variant so output formatting matches the
   * gamut mapping applied during resolution.
   */
  pastel?: boolean;
  /**
   * HDR tier of a glow whose step crosses SDR white, present only when the
   * glow's `headroom` is above 0, its target tone passes 100, and SDR is
   * pinned at its brightest — the pigment at full opacity, or a white surface
   * (see `GlowTuning.headroom`). Absent everywhere else — shadows, mixes,
   * regular colors, a glow whose pigment cannot lift a non-white surface, and
   * every glow at the default headroom of 0.
   */
  hdr?: ResolvedHdr;
}

/**
 * The HDR value of a glow past SDR white: an opaque base plus a gain. The base
 * is what SDR paints at its brightest — the glow's pigment at full opacity, or
 * the white surface it cannot lift — and the HDR color is that base's linear
 * sRGB times `2^exposure`. Format it with `glaze.formatHdr()`, or read its
 * channels with `hdrToSrgb()` / `hdrToLinearSrgb()`.
 *
 * Stored in OKHST like the variant. `s` is always standard (non-pastel)
 * OKHSL saturation, whatever the variant's `pastel`, since the base is an
 * arbitrary in-gamut composite.
 */
export interface ResolvedHdr {
  /** Base OKHSL hue (0–360). */
  h: number;
  /** Base OKHSL saturation (0–1, non-pastel). */
  s: number;
  /** Base canonical tone (0–1, reference eps). */
  t: number;
  /** Gain over the base in stops (`log2` of the linear factor), above 0. */
  exposure: number;
}

/** Fully resolved color across all scheme variants. */
export interface ResolvedColor {
  name: string;
  light: ResolvedColorVariant;
  dark: ResolvedColorVariant;
  lightContrast: ResolvedColorVariant;
  darkContrast: ResolvedColorVariant;
  /** Adaptation mode of a regular color; `undefined` for shadow / glow / mix. */
  mode?: AdaptationMode;
}

// ============================================================================
// Configuration
// ============================================================================

/**
 * A scheme tone window.
 * - `[lo, hi]`: OKHSL-lightness endpoints (0–100) the authored tone is
 *   remapped into, using the reference eps `0.05`. The common form.
 * - `{ lo, hi, eps }`: same, with an explicit render curvature `eps`
 *   (advanced — most palettes never need this).
 * - `false`: disable clamping (full range `[0, 100]` at the reference eps).
 *   This removes the *boundaries*, not the tone curve.
 */
export type ToneWindow =
  | false
  | [number, number]
  | { lo: number; hi: number; eps: number };

/**
 * A tone window as you set it: a whole `ToneWindow`, or an object with only
 * some of `lo`, `hi`, `eps`. Each field an object leaves out comes from the
 * window it overrides (the live global one for an instance override, the
 * current one in `configure()`, the parent's in `extend()`), so
 * `{ darkTone: { hi: 100 } }` moves only the light end of the dark window and
 * still follows a later `configure({ darkTone })` for `lo` and `eps`. An array
 * or `false` replaces the window whole.
 */
export type ToneWindowInput =
  | ToneWindow
  | { lo?: number; hi?: number; eps?: number };

export interface GlazeConfig {
  /** Light scheme tone window — `[lo, hi]` (default `[10, 100]`), `{ lo, hi, eps }` for advanced eps tuning (any field left out comes from the current window), or `false` to disable clamping. */
  lightTone?: ToneWindowInput;
  /** Dark scheme tone window — `[lo, hi]` (default `[15, 95]`), `{ lo, hi, eps }` (any field left out comes from the current window), or `false` to disable clamping. */
  darkTone?: ToneWindowInput;
  /** Saturation reduction factor for dark scheme (0–1). Default: 0.1. */
  darkDesaturation?: number;
  /**
   * State alias names for Tasty token export. Default to media-query states
   * (`'@media(prefers-color-scheme: dark)'` / `'@media(prefers-contrast: more)'`
   * / `'@media(dynamic-range: high)'`) so tokens react to the OS preference
   * and the display without registering custom states. `hdr` keys an HDR
   * glow value and is used only with `modes.hdr` (experimental, see
   * `GlazeOutputModes.hdr`).
   */
  states?: {
    dark?: string;
    highContrast?: string;
    hdr?: string;
  };
  /**
   * Which scheme variants to include in exports. Defaults: `dark: true`,
   * `highContrast: false`, `hdr: false`.
   */
  modes?: GlazeOutputModes;
  /**
   * Default tuning for all shadow colors. Per-color tuning merges field-by-field.
   * A `headroom` here throws: it is a glow-only field.
   */
  shadowTuning?: ShadowTuning;
  /**
   * Default tuning for all glow colors, including HDR `headroom`. Per-color
   * tuning merges field-by-field.
   */
  glowTuning?: GlowTuning;
  /**
   * Manual contrast level — a 0–100 slider from normal contrast (`0`) to high
   * contrast (`100`), or `'auto'` (the default) to take the authored normal
   * entries as-is.
   *
   * With a number, Glaze resolves the `light` / `dark` variants *at* that level.
   * That is all it does: `lightContrast` / `darkContrast` stay the true
   * high-contrast resolution at every level, and `modes.highContrast` alone
   * decides whether they are emitted. Level `0` therefore reproduces `'auto'`
   * bit for bit. At `100` the normal variants *are* the high-contrast ones, so a
   * separate tier would duplicate them and a global level of 100 drops it.
   *
   * The level interpolates all three things that make high contrast differ:
   * authored `[normal, highContrast]` pairs, the tone-window widening, and
   * the `AA → AAA` / APCA `+15 Lc` escalation. Contrast floors are re-solved
   * at the interpolated target, so every level is a solution rather than an
   * approximation, and a color keeps to one side of its base as the level moves.
   *
   * Pass `'auto'` to leave manual mode; `configure()` never clears a field by
   * omission. See https://glaze.tenphi.me/reference/contrast/#manual-contrast-level
   * for the ramp's edge cases (un-interpolable pairs, side changes) and the
   * export-freeze rule.
   *
   * @default 'auto'
   */
  contrastLevel?: number | 'auto';
  /**
   * Automatically flip tone direction when contrast can't be met.
   *
   * When enabled (default `true`), the solver searches the requested
   * tone direction first. If that direction can't reach the target,
   * it tries the opposite direction and uses it when it passes. If neither
   * side passes, the tone is pinned to the requested-direction
   * extreme and a warning is emitted.
   *
   * Set to `false` for strict "no flip" behavior. The opposite
   * direction is never considered: if the requested direction can't
   * meet the target, the tone is pinned to its extreme (never
   * falls back to the originally requested tone).
   */
  autoFlip?: boolean;
  /**
   * If true (default), infer a color's `role` from its name when no explicit
   * `role` is set. Set to `false` to opt out of name-based inference (the
   * base-opposite and default-foreground fallbacks still apply).
   * @default true
   */
  inferRole?: boolean;
}

export interface GlazeConfigResolved {
  lightTone: ToneWindow;
  darkTone: ToneWindow;
  darkDesaturation: number;
  states: {
    dark: string;
    highContrast: string;
    hdr: string;
  };
  modes: Required<GlazeOutputModes>;
  shadowTuning?: ShadowTuning;
  glowTuning?: GlowTuning;
  autoFlip: boolean;
  /**
   * Manual contrast level (0–100) for the normal variants, or `'auto'` to take
   * the authored normal entries as-is.
   * @see GlazeConfig.contrastLevel
   */
  contrastLevel: number | 'auto';
  /**
   * Instance-level pastel default (`def.pastel ?? config.pastel`).
   * Not set via `glaze.configure()` — only via per-theme / per-token
   * `GlazeConfigOverride` (default `false`).
   */
  pastel: boolean;
  inferRole: boolean;
}

/**
 * The config an authoring snapshot freezes (`export()`): a config override
 * whose tone windows are whole, as `export()` always writes them, never
 * partial. Assignable to `GlazeConfigOverride`.
 */
export type GlazeConfigSnapshot = Omit<
  GlazeConfigOverride,
  'lightTone' | 'darkTone'
> & {
  lightTone?: ToneWindow;
  darkTone?: ToneWindow;
};

/**
 * Per-instance config override for `glaze.color()` and `glaze()` themes.
 * Fields that are set take priority over the live global config. Fields
 * that are omitted fall through to the live global at resolve time
 * (`pastel` is instance-only and defaults to `false` when omitted).
 *
 * `false` for a tone window disables clamping (full range at reference eps).
 */
export interface GlazeConfigOverride {
  /**
   * Light scheme tone window, or `false` to disable clamping. An object with
   * only some fields merges with the live global window at resolve.
   */
  lightTone?: ToneWindowInput;
  /**
   * Dark scheme tone window, or `false` to disable clamping. An object with
   * only some fields merges with the live global window at resolve:
   * `{ hi: 100 }` lets black flip all the way to white and keeps the global
   * `lo`.
   */
  darkTone?: ToneWindowInput;
  /** Saturation reduction factor for dark scheme (0–1). */
  darkDesaturation?: number;
  /** Whether to auto-flip tone when contrast can't be met. */
  autoFlip?: boolean;
  /**
   * Manual contrast level (0–100) for this instance, or `'auto'` to opt out of a
   * global level and take the authored normal entries as-is. Either way the
   * instance keeps its high-contrast tier; a per-instance level never changes
   * which modes are emitted.
   *
   * Only an instance-authored level is frozen into `.export()` snapshots — a
   * level inherited from the global config is treated as a live preference and
   * re-read at restore time.
   *
   * @see GlazeConfig.contrastLevel
   */
  contrastLevel?: number | 'auto';
  /**
   * Instance-level pastel default for colors that omit per-color `pastel`.
   * Not available on `glaze.configure()` — set here or per-color.
   * @default false
   */
  pastel?: boolean;
  /**
   * If true, infer a color's `role` from its name when no explicit `role` is
   * set. Falls through to the live global at resolve time when omitted.
   */
  inferRole?: boolean;
  /**
   * Shadow tuning defaults. Only meaningful for themes; harmless on
   * standalone color tokens.
   */
  shadowTuning?: ShadowTuning;
  /**
   * Glow tuning defaults. Only meaningful for themes; harmless on
   * standalone color tokens.
   */
  glowTuning?: GlowTuning;
}

// ============================================================================
// Serialization
// ============================================================================

/**
 * Current authoring-export schema version. Bump when the export shape
 * changes in a non-compatible way. Written on every `.export()` snapshot.
 *
 * - `1` — Glaze 2.x.
 * - `2` — Glaze 3: `shadow` `intensity` / `fg` / `tuning` changed meaning and
 *   `glow` was added. Version-1 theme snapshots that carry shadow defs or a
 *   `shadowTuning` are rejected on restore.
 */
export const GLAZE_EXPORT_VERSION = 2 as const;

/** Literal type of {@link GLAZE_EXPORT_VERSION}. */
export type GlazeExportVersion = typeof GLAZE_EXPORT_VERSION;

/** Discriminator for authoring export snapshots. */
export type GlazeExportKind = 'theme' | 'color' | 'palette';

/** Serialized theme configuration (no resolved values). */
export interface GlazeThemeExport {
  /** Snapshot kind. Always written by `theme.export()`; optional on legacy hand-written configs. */
  kind?: 'theme';
  /** Schema version. Always written by `theme.export()`; optional on legacy configs. */
  version?: number;
  hue: number;
  saturation: number;
  /** Dark-scheme seed hue (0–360). Omitted when the theme reuses `hue`. */
  darkHue?: number;
  /** Dark-scheme seed saturation (0–100). Omitted when the theme reuses `saturation`. */
  darkSaturation?: number;
  colors: ColorMap;
  /**
   * Effective config freeze from `.export()` —
   * `getConfig() ∪ instance local ∪ exportArg`. May be sparse on legacy
   * snapshots (omitted fields fall through to the live global at restore).
   */
  config?: GlazeConfigSnapshot;
}

// ============================================================================
// Standalone shadow / glow
// ============================================================================

/** Input for the `glaze.shadow()` and `glaze.glow()` standalone factories. */
export interface GlazeLightingInput {
  /**
   * The surface — accepts any `GlazeColorValue` form: hex
   * (`#rgb` / `#rgba` / `#rrggbb` / `#rrggbbaa`), `rgb()` / `hsl()` /
   * `okhsl()` / `okhst()` / `oklch()` strings, or literal objects
   * (`{ r, g, b }`, `{ h, s, l }`, `{ h, s, t }`, `{ l, c, h }`). Alpha
   * components are dropped with a warning.
   */
  bg: GlazeColorValue;
  /** The object casting the shadow / emitting the glow. Same forms as `bg`. */
  fg?: GlazeColorValue;
  /** Tone step, 0–100. */
  intensity: number;
  tuning?: LightingTuning;
}

/** Input for `glaze.shadow()`. */
export type GlazeShadowInput = GlazeLightingInput;

/** Input for `glaze.glow()`: the shared input, with glow tuning (`headroom`). */
export interface GlazeGlowInput extends GlazeLightingInput {
  tuning?: GlowTuning;
}

// ============================================================================
// Standalone color token
// ============================================================================

/** Input for the structured `glaze.color()` overload. */
export interface GlazeColorInput {
  hue: number;
  saturation: number;
  tone: HCPair<number | ExtremeValue>;
  saturationFactor?: number;
  /**
   * Dark-scheme hue. Number is absolute (0–360); `'+N'`/`'-N'` is relative
   * to the dark seed hue, which defaults to `hue`. Falls back to `hue`.
   */
  darkHue?: number | RelativeValue;
  /** Dark-scheme seed saturation (0–100). Defaults to `saturation`. */
  darkSaturation?: number;
  /** Dark-scheme multiplier on the dark seed (0–1). Defaults to `saturationFactor`. */
  darkSaturationFactor?: number;
  mode?: AdaptationMode;
  /** Flip out-of-bounds results instead of clamping. Default: global `autoFlip`. */
  autoFlip?: boolean;
  /**
   * Fixed opacity (0–1). Output includes alpha in the CSS value.
   * Combining with `contrast` is not recommended (perceived tone
   * becomes unpredictable) — a `console.warn` is emitted in that case.
   */
  opacity?: number;
  /**
   * Optional dependency on another color. Same semantics as
   * `GlazeColorOverrides.base` — `contrast` and relative `tone`
   * anchor to the base per scheme.
   */
  base?: GlazeColorToken | GlazeColorValue;
  /**
   * The surface under a translucent `base`. Same semantics as
   * `GlazeColorOverrides.backdrop`. Requires `base`.
   */
  backdrop?: GlazeColorToken | GlazeColorValue;
  /**
   * Contrast floor. Without `base`, solved against the token's own input
   * color (`hue`, `saturation`, normal `tone`), held fixed in every scheme;
   * with `base`, against the base's resolved variant per scheme. A bare
   * number/preset is WCAG; use `{ wcag }` / `{ apca }` to pick the metric.
   */
  contrast?: HCPair<ContrastSpec>;
  /**
   * Optional human-readable name for the token. Used in error and
   * warning messages (otherwise an internal name like `"value"` is
   * used) and as `resolve().name`. A debug label only: it does not
   * affect output keys or the token's `role`.
   */
  name?: string;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Semantic role against the token's anchor (`base`, or its own input
   * color when `contrast` is set without one): how this token is used.
   * Fixes APCA contrast polarity; WCAG ignores it. Defaults to `'text'` —
   * the token is the foreground and the anchor the background, with or
   * without `base`. Unlike a theme color, a token never infers its role
   * from `name`, so `inferRole` has no effect on it.
   */
  role?: RoleInput;
}

/**
 * Any single-color input form accepted by the value-shorthand
 * overload of `glaze.color()`.
 *
 * Strings cover hex with a leading `#` (`#rgb` / `#rgba` / `#rrggbb` /
 * `#rrggbbaa`) and the five color functions Glaze itself emits: `rgb()`,
 * `hsl()`, `okhsl()`, `okhst()`, `oklch()`, plus the `rgba()` / `hsla()`
 * aliases. Function names are case-insensitive; components are numbers or
 * percentages, separated by spaces or commas. Their scales:
 * - `rgb()` — channels 0–255, or percentages (`100%` is 255).
 * - `hsl()` / `okhsl()` / `okhst()` — saturation, lightness and tone are
 *   percentages or bare 0–1 fractions: `hsl(120 50% 50%)` or
 *   `hsl(120 0.5 0.5)`. Unlike CSS, a bare `hsl(120 50 50)` does not mean
 *   50%; it is out of range and resolves to white without a warning.
 * - `oklch()` — L 0–1 or a percentage; C bare, or a percentage where
 *   `100%` is 0.4.
 * - Hue is in degrees, bare or with `deg`. Other angle units (`turn`,
 *   `rad`, `grad`) are misread as degrees rather than rejected.
 *
 * An alpha component (hex alpha, `/ A`, or any fourth component) is
 * dropped with a warning. Named colors, other color functions, and
 * relative color syntax throw.
 *
 * Literal object forms, told apart by their keys:
 * - `{ r, g, b }` — sRGB 0–255.
 * - `{ l, c, h }` — OKLCh (L/C: 0–1, H: degrees), same as `oklch()` strings.
 * - `{ h, s, t }` — OKHST (h: 0–360, s/t: 0–1). Tone in 0–1, so `t: 0.7` is
 *   tone 70.
 * - `{ h, s, l }` — OKHSL (h: 0–360, s/l: 0–1).
 *
 * An object `s`, `l`, `t` or `c` above 1.5 throws, which catches 0–100
 * input; the OKHSL / OKHST errors point to the structured form. String
 * components have no such check.
 */
export type GlazeColorValue =
  | string
  | OkhslColor
  | OkhstColor
  | RgbColor
  | OklchColor;

/** What `glaze.contrast(text, background)` measures. */
export interface GlazeContrastResult {
  /** WCAG 2 contrast ratio, 1–21. The same either way round. */
  wcag: number;
  /**
   * APCA Lc of the text on the background, signed: positive for dark text on
   * a lighter background, negative for light text on a darker one. Compare
   * `Math.abs(apca)` with an APCA target.
   */
  apca: number;
}

/** Color overrides for the `from` and value-shorthand inputs. */
export interface GlazeColorOverrides {
  /**
   * Override hue. Number is absolute (0–360); `'+N'`/`'-N'` is relative
   * to the extracted (or overridden) seed hue — same semantics as
   * `RegularColorDef.hue`.
   */
  hue?: number | RelativeValue;
  /** Override seed saturation (0–100). Default: extracted from value. */
  saturation?: number;
  /**
   * Dark-scheme hue. Number is absolute (0–360); `'+N'`/`'-N'` is relative
   * to the dark seed hue, which defaults to the (possibly overridden) seed
   * hue. Falls back to `hue` when omitted.
   */
  darkHue?: number | RelativeValue;
  /**
   * Dark-scheme seed saturation (0–100). Defaults to `saturation`. When set,
   * the global `darkDesaturation` reduction is not applied on top.
   */
  darkSaturation?: number;
  /**
   * Dark-scheme multiplier on the dark seed (0–1). Defaults to
   * `saturationFactor`. When set, the global `darkDesaturation` reduction is
   * not applied on top.
   */
  darkSaturationFactor?: number;
  /**
   * Override tone. Number is absolute (0–100, contrast-uniform); `'+N'`/`'-N'`
   * is relative to the literal seed (the value passed to `glaze.color()`);
   * `'max'` / `'min'` force to the scheme's tone extreme.
   * Supports HCPair for high-contrast.
   */
  tone?: HCPair<ToneValue>;
  /** Saturation multiplier on the seed (0–1). Default: 1. */
  saturationFactor?: number;
  /**
   * Adaptation mode. Defaults to `'auto'` for every input form, so
   * colors automatically adapt between light and dark like an ordinary
   * theme color. Value-shorthand inputs (strings and literal objects)
   * preserve light tone via a local `lightTone: false` default; other
   * omitted config fields fall through to the live global at resolve
   * time. Structured `{ hue, saturation, tone }` form also falls
   * through for both tone windows unless overridden.
   *
   * Pass `'fixed'` explicitly to opt back into the linear, non-
   * inverting mapping; pass `'static'` to pin the same tone
   * across every variant.
   */
  mode?: AdaptationMode;

  /**
   * Flip out-of-bounds results (relative `tone` overshoot / unmet
   * `contrast`) to the opposite side instead of clamping. Defaults to
   * the global `autoFlip`.
   */
  autoFlip?: boolean;

  /**
   * Contrast floor. By default solved against the literal seed
   * (the value itself); when `base` is set, solved against the base's
   * resolved variant per scheme. Same shape as `RegularColorDef.contrast`
   * (bare number/preset = WCAG; `{ wcag }` / `{ apca }` to pick the metric).
   */
  contrast?: HCPair<ContrastSpec>;

  /**
   * Optional dependency on another color. Accepts either a
   * `GlazeColorToken` (returned by another `glaze.color()`) or a raw
   * `GlazeColorValue` (hex / CSS strings / `{ r, g, b }` / `{ h, s, l }` / …),
   * which is automatically wrapped in `glaze.color(value)`.
   *
   * When set:
   * - `contrast` is solved against the base's resolved variant
   *   per-scheme (light / dark / lightContrast / darkContrast).
   * - Relative `tone: '+N'` / `'-N'` is anchored to the base's
   *   tone per-scheme (matches theme behavior for dependent colors).
   * - Relative `hue: '+N'` / `'-N'` still anchors to the seed (the
   *   value passed to `glaze.color()`), not the base.
   * - The link resolves against the base token's own variants in every
   *   scheme: what the base paints, under its own config, whatever form
   *   the base was made in. A light `'+0'` lands on the base and a light
   *   `contrast` floor is measured against it.
   *
   * The base token's `.resolve()` is called lazily on first resolve and
   * its result is captured by reference; later mutations to the base's
   * defining call don't apply (matches existing token snapshot semantics).
   */
  base?: GlazeColorToken | GlazeColorValue;

  /**
   * The surface under a translucent `base`, such as the page under a cell's
   * 30% fill. In each scheme where the base's alpha is below 1, the base is
   * composited over the backdrop (`source-over` on gamma-encoded sRGB, as
   * browsers paint it), and `contrast` and relative `tone` are measured
   * against that painted color. Where the base is opaque, it is used as is.
   *
   * Accepts a token or a raw value (wrapped like `base`, so a raw page color
   * adapts to dark mode). It is painted as opaque: its own alpha is ignored.
   * Requires `base`. To keep a raw base string's alpha, pass the base as a
   * token: `glaze.color({ from: fill, keepAlpha: true })`.
   *
   * @example
   * ```ts
   * const fill = glaze.color({ from: 'rgb(220 38 38 / 0.3)', keepAlpha: true });
   * const text = glaze.color({
   *   from: '#1f2937',
   *   base: fill,
   *   backdrop: '#ffffff',
   *   contrast: 'AA',
   * });
   * ```
   */
  backdrop?: GlazeColorToken | GlazeColorValue;

  /**
   * Fixed opacity (0–1). Output includes alpha in the CSS value.
   * Combining with `contrast` is not recommended (perceived tone
   * becomes unpredictable) — a `console.warn` is emitted in that case.
   */
  opacity?: number;

  /**
   * Keep the alpha of a color string (`'#7a4dbf80'`, `'rgb(… / 0.5)'`) as the
   * token's `opacity`, with no "alpha dropped" warning, so the `resolve()`
   * variants and every output carry it. An explicit `opacity` wins. A value
   * without alpha (any value object) stays opaque. Default: `false` (the
   * alpha is dropped with a warning).
   *
   * @example
   * ```ts
   * const picked = glaze.color({ from: userColor, keepAlpha: true });
   * glaze.format(picked.resolve().dark, 'hex'); // '#…80' for a 50% input
   * ```
   */
  keepAlpha?: boolean;

  /**
   * Optional human-readable name for the token. Used in error and
   * warning messages (otherwise an internal name like `"value"` is
   * used) and as `resolve().name`. A debug label only: it does not
   * affect output keys or the token's `role`.
   */
  name?: string;

  /**
   * Per-color override for the hue-independent "safe" chroma limit used in
   * OKHSL↔sRGB conversions (luminance, contrast solving, output formatting).
   * Falls through to the per-theme / per-token `pastel` override when omitted.
   * @see GlazeConfigOverride.pastel
   */
  pastel?: boolean;

  /**
   * Semantic role against the token's anchor (`base`, or the literal seed
   * when `contrast` / a relative `tone` is set without one): how this token
   * is used. Fixes APCA contrast polarity; WCAG ignores it. Defaults to
   * `'text'` — the token is the foreground and the anchor the background,
   * with or without `base`. Unlike a theme color, a token never infers its
   * role from `name`, so `inferRole` has no effect on it.
   */
  role?: RoleInput;
}

/**
 * Object input for `glaze.color()` that carries a raw color value plus
 * optional color overrides in the same object.
 *
 * ```ts
 * glaze.color({ from: '#1a1a2e', base: bg, contrast: 'AA' })
 * glaze.color({ from: { r: 38, g: 252, b: 178 }, tone: '+10' })
 * ```
 */
export interface GlazeFromInput extends GlazeColorOverrides {
  /** The source color value. Accepts the same forms as a bare `GlazeColorValue`. */
  from: GlazeColorValue;
}

/** Options for `GlazeColorToken.css()`. */
export interface GlazeColorCssOptions {
  /**
   * Custom property base name (without leading `--`). Required.
   * Becomes the variable identifier in the output, e.g.
   * `name: 'brand'` → `--brand-color: …`.
   */
  name: string;
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
  /**
   * Suffix appended to the name. Default: '-color' (matches
   * `theme.css` default).
   */
  suffix?: string;
  /**
   * Emit hue as a separate `--{name}-hue` custom property, referenced via
   * `var()`. Requires `format: 'oklch'` (any other format throws) and a
   * pastel token.
   */
  splitHue?: boolean;
}

/** Return type for `glaze.color()`. */
export interface GlazeColorToken {
  /** Resolve the color across all scheme variants. */
  resolve(): ResolvedColor;
  /** Export as a flat token map (no color name key). */
  token(options?: GlazeTokenOptions): Record<string, string>;
  /**
   * Export as a tasty style-to-state binding (no color name key).
   * Uses `#name` keys and state aliases (`''`, `'@media(prefers-color-scheme: dark)'`, etc.).
   * @see https://tasty.style/docs
   */
  tasty(options?: GlazeTokenOptions): Record<string, string>;
  /** Export as a flat JSON map (no color name key). */
  json(options?: GlazeJsonOptions): Record<string, string>;
  /** Export as CSS custom property declarations grouped by scheme variant. */
  css(options: GlazeColorCssOptions): GlazeCssResult;
  /**
   * Export as W3C DTCG color tokens (one per scheme variant, no color name
   * key). Each entry is a full `{ $type: 'color', $value }` token.
   * @see https://www.designtokens.org/
   */
  dtcg(options?: GlazeDtcgOptions): GlazeColorDtcgResult;
  /**
   * Export as a single W3C DTCG Resolver-Module document for this color,
   * keyed by `name` across all scheme variants. `name` is required.
   * @see https://www.designtokens.org/
   */
  dtcgResolver(
    options: GlazeColorDtcgResolverOptions,
  ): GlazeDtcgResolverDocument;
  /**
   * Export as a Tailwind CSS v4 `@theme` block (light baseline) plus dark /
   * high-contrast overrides. Returns a single ready-to-paste CSS string.
   * `name` is required (forms `--color-<name>`).
   * @see https://tailwindcss.com/docs/theme
   */
  tailwind(options: GlazeColorTailwindOptions): string;
  /**
   * Serialize the token as a JSON-safe object. Captures the original
   * input value, overrides, and config so it can be rehydrated via
   * `glaze.colorFrom(...)`. `base` is recursively serialized.
   * Optional `override` is merged over the instance local at export time.
   */
  export(override?: GlazeConfigOverride): GlazeColorTokenExport;
}

/**
 * JSON-safe serialization of a `glaze.color()` token. Pass to
 * `glaze.colorFrom(...)` to rehydrate.
 */
export interface GlazeColorTokenExport {
  /** Snapshot kind. Always written by `token.export()`; optional on legacy snapshots. */
  kind?: 'color';
  /** Schema version. Always written by `token.export()`; optional on legacy snapshots. */
  version?: number;
  /**
   * Discriminator for the source overload that created the token.
   * - `'value'`: created via `glaze.color(value)` or `glaze.color({ from, ...overrides })`.
   * - `'structured'`: created via `glaze.color({ hue, saturation, ... })`.
   */
  form: 'value' | 'structured';
  /** Original input. For `form: 'value'` this is the raw `GlazeColorValue`; for `form: 'structured'` this is the structured input. */
  input: GlazeColorValue | GlazeColorInputExport;
  /**
   * Overrides recorded at creation time. `base` is recursively
   * serialized. Only present for `form: 'value'`.
   */
  overrides?: GlazeColorOverridesExport;
  /**
   * Effective config freeze from `.export()` — `getConfig() ∪ local ∪
   * exportArg` at call time. Used by `glaze.colorFrom()` to pin
   * deterministic behavior across later `configure()` calls.
   */
  config?: GlazeConfigSnapshot;
}

/**
 * JSON-safe serialization of a `glaze.palette()` composition.
 * Pass to `glaze.paletteFrom(...)` to rehydrate.
 */
export interface GlazePaletteExport {
  /** Snapshot kind. Always written by `palette.export()`. */
  kind?: 'palette';
  /** Schema version. Always written by `palette.export()`. */
  version?: number;
  /** Per-theme authoring snapshots keyed by theme name. */
  themes: Record<string, GlazeThemeExport>;
  /** Primary theme name, if set on the palette. */
  primary?: string;
}

/**
 * Serializable shape of a structured `glaze.color({...})` input.
 * Differs from `GlazeColorInput` only in that `base` is replaced by an
 * `export` instead of a token reference.
 */
export interface GlazeColorInputExport {
  hue: number;
  saturation: number;
  tone: HCPair<number | ExtremeValue>;
  saturationFactor?: number;
  darkHue?: number | RelativeValue;
  darkSaturation?: number;
  darkSaturationFactor?: number;
  mode?: AdaptationMode;
  autoFlip?: boolean;
  opacity?: number;
  base?: GlazeColorTokenExport | GlazeColorValue;
  backdrop?: GlazeColorTokenExport | GlazeColorValue;
  contrast?: HCPair<ContrastSpec>;
  name?: string;
  pastel?: boolean;
  role?: RoleInput;
}

/**
 * Serializable shape of `GlazeColorOverrides`. `base` is replaced by
 * its export (or left as a `GlazeColorValue` if it was originally a value).
 */
export interface GlazeColorOverridesExport {
  hue?: number | RelativeValue;
  saturation?: number;
  darkHue?: number | RelativeValue;
  darkSaturation?: number;
  darkSaturationFactor?: number;
  tone?: HCPair<ToneValue>;
  saturationFactor?: number;
  mode?: AdaptationMode;
  autoFlip?: boolean;
  contrast?: HCPair<ContrastSpec>;
  base?: GlazeColorTokenExport | GlazeColorValue;
  backdrop?: GlazeColorTokenExport | GlazeColorValue;
  opacity?: number;
  keepAlpha?: boolean;
  name?: string;
  pastel?: boolean;
  role?: RoleInput;
}

// ============================================================================
// Theme API
// ============================================================================

/**
 * The hue/saturation seed pair a theme resolves against.
 *
 * `darkHue` / `darkSaturation` are a separate seed for the `dark` and
 * `darkContrast` variants; each falls back to its light counterpart. Setting
 * `darkSaturation` opts the theme out of the global `darkDesaturation`
 * reduction — the authored value is used literally.
 */
export interface GlazeThemeSeed {
  /** Light-scheme hue seed (0–360). */
  hue: number;
  /** Light-scheme saturation seed (0–100). */
  saturation: number;
  /** Dark-scheme hue seed (0–360). Defaults to `hue`. */
  darkHue?: number;
  /** Dark-scheme saturation seed (0–100). Defaults to `saturation`. */
  darkSaturation?: number;
}

export interface GlazeTheme {
  /** The hue seed (0–360). */
  readonly hue: number;
  /** The saturation seed (0–100). */
  readonly saturation: number;
  /** The dark-scheme hue seed (0–360), or `undefined` when `hue` is reused. */
  readonly darkHue: number | undefined;
  /** The dark-scheme saturation seed (0–100), or `undefined` when `saturation` is reused. */
  readonly darkSaturation: number | undefined;
  /** The effective config for this theme. */
  getConfig(): GlazeConfigResolved;

  /** Add/replace colors (additive merge with existing definitions). */
  colors(defs: ColorMap): void;

  /** Get a color definition by name. */
  color(name: string): ColorDef | undefined;
  /** Set a single color definition. */
  color(name: string, def: ColorDef): void;

  /** Remove one or more color definitions. */
  remove(names: string | string[]): void;

  /** Check if a color is defined. */
  has(name: string): boolean;

  /** List all defined color names. */
  list(): string[];

  /** Clear all color definitions. */
  reset(): void;

  /** Export the theme configuration as a JSON-safe object. */
  export(override?: GlazeConfigOverride): GlazeThemeExport;

  /** Create a child theme inheriting all color definitions. */
  extend(options: GlazeExtendOptions): GlazeTheme;

  /** Resolve all colors and return the result map. */
  resolve(): Map<string, ResolvedColor>;

  /**
   * Export as a flat token map grouped by scheme variant.
   *
   * ```ts
   * theme.tokens()
   * // → { light: { surface: 'okhsl(...)' }, dark: { surface: 'okhsl(...)' } }
   * ```
   *
   * With `modes.hdr`, each scheme map is followed by a dense `<scheme>Hdr`
   * map (`lightHdr`, `darkHdr`, …): every glow with an HDR value in any
   * emitted scheme, as extended `color(srgb …)`, or its SDR value where
   * that scheme has none.
   */
  tokens(options?: GlazeJsonOptions): Record<string, Record<string, string>>;

  /**
   * Export as tasty style-to-state bindings.
   * Uses `#name` color token keys and state aliases (`''`, `'@media(prefers-color-scheme: dark)'`, etc.).
   * Spread into component styles or register as a recipe via `configure({ recipes })`.
   * With `modes.hdr`, a glow's HDR value follows each SDR key that has one,
   * under `states.hdr` (`'@media(dynamic-range: high)'`) combined with it.
   * @see https://tasty.style/docs
   */
  tasty(options?: GlazeTastyOptions): Record<string, Record<string, string>>;

  /**
   * Export as plain JSON. With `modes.hdr`, a glow variant with an HDR value
   * adds a `<scheme>Hdr` key (`lightHdr`, …) right after its SDR key.
   */
  json(options?: GlazeJsonOptions): Record<string, Record<string, string>>;

  /** Export as CSS custom property declarations. */
  css(options?: GlazeCssOptions): GlazeCssResult;

  /**
   * Export as W3C Design Tokens Format Module (2025.10) documents, one per
   * scheme variant. Consumable by Figma, Tokens Studio, Style Dictionary,
   * Terrazzo, and any DTCG-compatible tool.
   * @see https://www.designtokens.org/
   */
  dtcg(options?: GlazeDtcgOptions): GlazeDtcgResult;

  /**
   * Export as a single W3C DTCG Resolver-Module document describing every
   * scheme variant as one `sets` entry plus a single `scheme` modifier with a
   * context per variant. Consumable by resolver tools such as Dispersa.
   * @see https://www.designtokens.org/
   */
  dtcgResolver(options?: GlazeDtcgResolverOptions): GlazeDtcgResolverDocument;

  /**
   * Export as a Tailwind CSS v4 `@theme` block (light baseline) plus dark /
   * high-contrast overrides under configurable selectors. Returns a single
   * ready-to-paste CSS string.
   * @see https://tailwindcss.com/docs/theme
   */
  tailwind(options?: GlazeTailwindOptions): string;
}

export interface GlazeExtendOptions {
  hue?: number;
  saturation?: number;
  /** Replace the dark-scheme hue seed (0–360). Defaults to the parent's. */
  darkHue?: number;
  /** Replace the dark-scheme saturation seed (0–100). Defaults to the parent's. */
  darkSaturation?: number;
  colors?: ColorMap;
  /** Config override for the child theme. Merged with the parent's override. */
  config?: GlazeConfigOverride;
}

// ============================================================================
// Palette API
// ============================================================================

/**
 * Options for `token.token()` / `token.tasty()`, and the base of the theme and
 * palette `tasty()` options: output format, scheme variants, state aliases.
 */
export interface GlazeTokenOptions {
  /**
   * Override state aliases for this export. `hdr` keys an HDR glow value
   * (with `modes.hdr`); a `glaze.color()` token is never a glow, so it never
   * uses it.
   */
  states?: {
    dark?: string;
    highContrast?: string;
    hdr?: string;
  };
  /** Override which scheme variants to include. */
  modes?: GlazeOutputModes;
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
}

/** Options for `theme.tasty()`. */
export interface GlazeTastyOptions extends GlazeTokenOptions {
  /**
   * Emit hue as a separate custom property, referenced via `var()`.
   * Requires `format: 'oklch'` (any other format throws) and every color to
   * be pastel.
   */
  splitHue?: boolean;
  /**
   * Base name for the theme-level hue var (`--{name}-hue`). Default: `'theme'`.
   * Must not equal the name of a color that sets its own hue (throws).
   */
  name?: string;
}

/** Options for `theme.tokens()` / `theme.json()` and their palette and token counterparts. */
export interface GlazeJsonOptions {
  /** Override which scheme variants to include. */
  modes?: GlazeOutputModes;
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
}

/** Options for `theme.css()`. */
export interface GlazeCssOptions {
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
  /** Suffix appended to each CSS custom property name. Default: '-color'. */
  suffix?: string;
  /**
   * Emit hue as a separate custom property, referenced via `var()`.
   * Requires `format: 'oklch'` (any other format throws) and every color to
   * be pastel.
   */
  splitHue?: boolean;
  /**
   * Base name for the theme-level hue var (`--{name}-hue`). Default: `'theme'`.
   * Must not equal the name of a color that sets its own hue (throws).
   */
  name?: string;
  /**
   * Add the HDR tier as `result.hdr` (see {@link GlazeCssResult.hdr}).
   * Default: the global `modes.hdr` (false). `css()` has no `modes` — it
   * always emits all four schemes — so this is its HDR switch.
   * @experimental No browser paints a CSS color past SDR white yet, so this
   * tier looks like SDR at best today, and its shape may change (for example
   * to CSS `hdr-color()`) once one does.
   */
  hdr?: boolean;
}

/** CSS custom property declarations for each scheme variant. */
export interface GlazeCssSchemeBlocks {
  light: string;
  dark: string;
  lightContrast: string;
  darkContrast: string;
}

/** CSS custom property declarations grouped by scheme variant. */
export interface GlazeCssResult extends GlazeCssSchemeBlocks {
  /**
   * The HDR tier, present when HDR output is on — the `hdr` option, which
   * defaults to the global `modes.hdr`: one block per scheme,
   * each re-declaring every color that has an HDR value in any scheme — its
   * HDR value (extended `color(srgb R G B)`) where that scheme has one, and
   * the scheme's SDR declaration where it has none. The blocks are dense so
   * a light HDR value can never leak into dark: wire each one after the SDR
   * blocks, under the same selector plus `(dynamic-range: high)`. Every block
   * is an empty string when no color has an HDR value.
   */
  hdr?: GlazeCssSchemeBlocks;
}

// ============================================================================
// DTCG & Tailwind export types
// ============================================================================

/**
 * Color space used for DTCG `$value` color objects.
 * @see https://www.designtokens.org/
 */
export type DtcgColorSpace = 'srgb' | 'oklch';

/**
 * A DTCG color `$value` in the sRGB color space: gamma sRGB components in
 * 0–1 plus a 6-digit `hex` hint. Universally understood by Figma, Tokens
 * Studio, Style Dictionary, and every DTCG reader.
 */
export interface DtcgSrgbColorValue {
  colorSpace: 'srgb';
  components: [number, number, number];
  hex: HexColor;
  /** Opacity 0–1. Omitted when fully opaque (alpha = 1). */
  alpha?: number;
}

/**
 * A DTCG color `$value` in the OKLCH color space: `[L, C, H]` components
 * (L/C: 0–1, H: degrees). Wide-gamut and Glaze-native; no `hex` is emitted.
 */
export interface DtcgOklchColorValue {
  colorSpace: 'oklch';
  components: [number, number, number];
  /** Opacity 0–1. Omitted when fully opaque (alpha = 1). */
  alpha?: number;
}

/** A DTCG `$value` for a color token, in either supported color space. */
export type DtcgColorValue = DtcgSrgbColorValue | DtcgOklchColorValue;

/**
 * The HDR value of a glow past SDR white, carried in a DTCG token's
 * `$extensions['me.tenphi.glaze'].hdr` (`$value` stays the SDR color, since
 * DTCG color components stop at 1). Maps onto native APIs: UIKit
 * `UIColor(red:green:blue:alpha:exposure:)` (AppKit: its `NSColor` twin) from
 * `base` and `exposure`, or Android
 * `Color.pack(r, g, b, 1f, ColorSpace.get(ColorSpace.Named.EXTENDED_SRGB))`
 * from `value`.
 */
export interface GlazeDtcgHdr {
  /** Gain over `base` in stops (`log2` of the linear factor), above 0. */
  exposure: number;
  /**
   * Luminance tone of the HDR value on the ordinary tone axis (`REF_EPS`;
   * e.g. `115.14` for a 12-tone glow on white, whose step is measured in
   * lighting tone) — past 100 when the headroom covers the step; a saturated base capped by `headroom` can land below 100,
   * though its brightest channel still exceeds 1.
   */
  tone: number;
  /** The opaque base (what SDR paints), as a DTCG sRGB color. */
  base: DtcgSrgbColorValue;
  /**
   * The HDR color, `base × 2^exposure` in linear light, as extended sRGB
   * components (the numbers of `glaze.formatHdr()`): its brightest channel
   * above 1 (the others may stay below).
   */
  value: {
    colorSpace: 'srgb';
    components: [number, number, number];
  };
}

/** The Glaze namespace of a DTCG token's `$extensions`. */
export interface GlazeDtcgExtensions {
  'me.tenphi.glaze': {
    /** Present only with `modes.hdr`, on a glow variant that has an HDR value. */
    hdr: GlazeDtcgHdr;
  };
}

/**
 * A single W3C DTCG color token: `{ $type: 'color', $value }`.
 * `$description` is optional and not populated by Glaze today. `$extensions`
 * is set only with `modes.hdr`, on a glow variant with an HDR value.
 */
export interface DtcgColorToken {
  $type: 'color';
  $value: DtcgColorValue;
  $description?: string;
  $extensions?: GlazeDtcgExtensions;
}

/**
 * A W3C Design Tokens Format Module (2025.10) token tree for one scheme.
 * Glaze emits one document per scheme variant — the most tool-compatible
 * convention (one file per Style Dictionary theme / Tokens Studio set /
 * Figma variable mode).
 */
export type DtcgDocument = Record<string, DtcgColorToken>;

/** DTCG token documents grouped by scheme variant. Light is always present. */
export interface GlazeDtcgResult {
  light: DtcgDocument;
  dark?: DtcgDocument;
  lightContrast?: DtcgDocument;
  darkContrast?: DtcgDocument;
}

/** A single DTCG color token grouped by scheme variant (standalone tokens). */
export interface GlazeColorDtcgResult {
  light: DtcgColorToken;
  dark?: DtcgColorToken;
  lightContrast?: DtcgColorToken;
  darkContrast?: DtcgColorToken;
}

/** Options for `theme.dtcg()` / `palette.dtcg()`. */
export interface GlazeDtcgOptions {
  /** Override which scheme variants to include. */
  modes?: GlazeOutputModes;
  /**
   * DTCG color space. `'srgb'` (default) emits sRGB components plus a `hex`
   * hint — universally understood (Figma, Tokens Studio). `'oklch'` emits
   * OKLCH components with no hex — Glaze-native, wide-gamut.
   */
  colorSpace?: DtcgColorSpace;
}

// ============================================================================
// DTCG Resolver-Module export types
// (W3C Design Tokens Resolver Module — one document for all scheme variants)
// ============================================================================

/**
 * A node in a DTCG Resolver-Module token tree: either a leaf color token or a
 * nested group. A flat `DtcgDocument` (top-level color-name keys) is a valid
 * shallow tree, so Glaze's per-scheme documents slot directly into
 * `sets.<name>.sources` and `modifiers.<name>.contexts.<ctx>` entries.
 */
export interface DtcgTokenTree {
  [key: string]: DtcgColorToken | DtcgTokenTree;
}

/** A named set in a resolver document: a list of token-tree sources. */
export interface DtcgResolverSet {
  sources: DtcgTokenTree[];
}

/**
 * A named modifier (an axis such as `scheme`) in a resolver document.
 * `default` names the context applied when no override is selected; `contexts`
 * maps each context name to the token-tree overrides applied for it.
 */
export interface DtcgResolverModifier {
  default: string;
  contexts: Record<string, DtcgTokenTree[]>;
}

/** A JSON-pointer `$ref` entry in a resolver document's `resolutionOrder`. */
export interface DtcgResolverRef {
  $ref: string;
}

/**
 * A W3C DTCG Resolver-Module document. Describes every scheme variant in a
 * single file as `sets` (base token sources) plus `modifiers` (per-context
 * overrides) composed in `resolutionOrder`. Consumable by resolver tools such
 * as Dispersa.
 * @see https://www.designtokens.org/
 */
export interface GlazeDtcgResolverDocument {
  version: string;
  sets: Record<string, DtcgResolverSet>;
  modifiers: Record<string, DtcgResolverModifier>;
  resolutionOrder: DtcgResolverRef[];
}

/** Renaming of the four scheme variants as resolver-modifier context names. */
export interface GlazeDtcgResolverContextNames {
  light?: string;
  dark?: string;
  lightContrast?: string;
  darkContrast?: string;
}

/**
 * Options for `theme.dtcgResolver()` / `palette.dtcgResolver()`. Extends
 * `GlazeDtcgOptions` so `modes` + `colorSpace` pass through to the underlying
 * per-scheme `dtcg()` build.
 */
export interface GlazeDtcgResolverOptions extends GlazeDtcgOptions {
  /** Name of the single set holding the default (light) token tree. Default `'base'`. */
  setName?: string;
  /**
   * Name of the modifier describing the scheme axis. Default `'scheme'`
   * (Glaze's term for the light / dark / high-contrast axis).
   */
  modifierName?: string;
  /**
   * Override the four context names emitted on the modifier. Defaults to the
   * Glaze variant keys: `light` / `dark` / `lightContrast` / `darkContrast`.
   */
  contextNames?: GlazeDtcgResolverContextNames;
  /** Resolver document version. Default `'2025.10'`. */
  version?: string;
}

/** Options for `glaze.color().dtcgResolver()`. `name` is required. */
export interface GlazeColorDtcgResolverOptions extends GlazeDtcgResolverOptions {
  /** Token name keying the color within each token tree. Required. */
  name: string;
}

/** Options for `theme.tailwind()` / `palette.tailwind()`. */
export interface GlazeTailwindOptions {
  /** Override which scheme variants to include. */
  modes?: GlazeOutputModes;
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
  /**
   * CSS custom property namespace, forming `--<namespace><name>`.
   * Default: `'color-'` → `--color-surface`. (Tailwind v4's `--color-*`
   * convention, which auto-generates `bg-*` / `text-*` / `border-*`.)
   *
   * Named `namespace` rather than `prefix` to avoid clashing with the
   * palette theme-prefix option on `palette.tailwind()`.
   */
  namespace?: string;
  /**
   * Selector wrapping the dark-scheme overrides. Default: `'.dark'`.
   * Pass a media query such as `'@media (prefers-color-scheme: dark)'` to
   * drive dark mode from the OS preference instead of a class.
   */
  darkSelector?: string;
  /**
   * Selector wrapping the light high-contrast overrides. Default:
   * `'.high-contrast'`. The combined dark + high-contrast overrides are
   * emitted under `${darkSelector}${highContrastSelector}` (e.g.
   * `.dark.high-contrast`).
   */
  highContrastSelector?: string;
  /**
   * Selector wrapping the HDR overrides, emitted with `modes.hdr` after every
   * SDR block. Default: `'@media (dynamic-range: high)'`. Each HDR block is
   * dense (every color with an HDR value in any emitted scheme, SDR value
   * where the scheme has none) and is scoped by this selector alone (light),
   * combined with `darkSelector` (dark), with `highContrastSelector` (light
   * high contrast), or with both.
   * @experimental No browser paints a CSS color past SDR white yet, so this
   * tier looks like SDR at best today, and its shape may change (for example
   * to CSS `hdr-color()`) once one does.
   */
  hdrSelector?: string;
}

/** Options for `glaze.color().tailwind()`. `name` is required. */
export interface GlazeColorTailwindOptions extends GlazeTailwindOptions {
  /** Custom property base name (without leading `--`). Required. */
  name: string;
}

/** Options for `glaze.palette()` creation. */
export interface GlazePaletteOptions {
  /**
   * Name of the primary theme. The primary theme's tokens are duplicated
   * without prefix in all exports, providing convenient short aliases
   * alongside the prefixed versions. Can be overridden per-export.
   *
   * @example
   * ```ts
   * const palette = glaze.palette({ brand, accent }, { primary: 'brand' });
   * palette.tokens()
   * // → { light: { 'brand-surface': '...', 'surface': '...', 'accent-surface': '...' } }
   * ```
   */
  primary?: string;
}

/**
 * Options shared by every palette export except `json()`: `tokens()`,
 * `tasty()`, `css()`, `dtcg()`, `dtcgResolver()`, and `tailwind()`.
 */
export interface GlazePaletteExportOptions {
  /**
   * Prefix mode. `true` uses `"<themeName>-"`, or provide a custom map.
   * Defaults to `true` for palette export methods.
   * Set to `false` explicitly to disable prefixing. Colliding keys
   * produce a console.warn and the first-written value wins.
   */
  prefix?: boolean | Record<string, string>;
  /**
   * Override the palette-level primary theme for this export.
   * Pass a theme name to set/change the primary, or `false` to disable it.
   * When omitted, inherits the palette-level `primary`.
   */
  primary?: string | false;
}

/**
 * Options for `palette.tasty()`. There is no `name`: each theme's hue var is
 * named after the theme.
 */
export interface GlazePaletteTastyOptions
  extends GlazeTokenOptions, GlazePaletteExportOptions {
  /**
   * Emit hue as a separate custom property, referenced via `var()`.
   * Requires `format: 'oklch'` (any other format throws) and every color to
   * be pastel. The theme-level hue var is `--{themeName}-hue`.
   */
  splitHue?: boolean;
}

/**
 * Options for `palette.css()`. There is no `name`: each theme's hue var is
 * named after the theme.
 */
export interface GlazePaletteCssOptions extends GlazePaletteExportOptions {
  /** Output color format. Default: 'oklch'. */
  format?: GlazeColorFormat;
  /** Suffix appended to each CSS custom property name. Default: '-color'. */
  suffix?: string;
  /**
   * Emit hue as a separate custom property, referenced via `var()`.
   * Requires `format: 'oklch'` (any other format throws) and every color to
   * be pastel. The theme-level hue var is `--{themeName}-hue`.
   */
  splitHue?: boolean;
  /**
   * Add the HDR tier as `result.hdr` (see {@link GlazeCssResult.hdr}).
   * Default: the global `modes.hdr` (false).
   * @experimental No browser paints a CSS color past SDR white yet, so this
   * tier looks like SDR at best today, and its shape may change (for example
   * to CSS `hdr-color()`) once one does.
   */
  hdr?: boolean;
}

export interface GlazePalette {
  /** Theme names in insertion order. */
  list(): string[];

  /** Primary theme name, if set at palette creation. */
  readonly primary: string | undefined;

  /** Get a theme by name. Returns the live instance held by the palette. */
  theme(name: string): GlazeTheme | undefined;

  /**
   * Shallow copy of the theme map (same instances the palette holds).
   * Mutating a returned theme affects subsequent palette exports.
   */
  themes(): Record<string, GlazeTheme>;

  /**
   * Export the palette authoring configuration as a JSON-safe object.
   * Restorable via `glaze.paletteFrom(...)`. Distinct from `json()`, which
   * emits resolved color strings. Optional `override` is forwarded to each
   * nested `theme.export(override)`.
   */
  export(override?: GlazeConfigOverride): GlazePaletteExport;

  /**
   * Export all themes as a flat token map grouped by scheme variant.
   * Prefix defaults to `true` — all tokens are prefixed with the theme name.
   * Inherits the palette-level `primary`; override per-call or pass `false` to disable.
   *
   * ```ts
   * const palette = glaze.palette({ brand, accent }, { primary: 'brand' });
   * palette.tokens()
   * // → { light: { 'brand-surface': '...', 'surface': '...', 'accent-surface': '...' } }
   * ```
   */
  tokens(
    options?: GlazeJsonOptions & GlazePaletteExportOptions,
  ): Record<string, Record<string, string>>;

  /**
   * Export all themes as tasty style-to-state bindings.
   * Uses `#name` color token keys and state aliases (`''`, `'@media(prefers-color-scheme: dark)'`, etc.).
   * Prefix defaults to `true`. Inherits the palette-level `primary`.
   * @see https://tasty.style/docs
   */
  tasty(
    options?: GlazePaletteTastyOptions,
  ): Record<string, Record<string, string>>;

  /**
   * Export all themes as plain JSON grouped by theme name. No prefix, primary
   * alias, or collision handling: each theme keeps its own key.
   */
  json(
    options?: GlazeJsonOptions,
  ): Record<string, Record<string, Record<string, string>>>;

  /** Export all themes as CSS custom property declarations. */
  css(options?: GlazePaletteCssOptions): GlazeCssResult;

  /**
   * Export all themes as W3C DTCG documents, one per scheme variant.
   * Prefix defaults to `true`. Inherits the palette-level `primary`.
   * @see https://www.designtokens.org/
   */
  dtcg(options?: GlazeDtcgOptions & GlazePaletteExportOptions): GlazeDtcgResult;

  /**
   * Export all themes as a single W3C DTCG Resolver-Module document. Prefix
   * defaults to `true`. Inherits the palette-level `primary`.
   * @see https://www.designtokens.org/
   */
  dtcgResolver(
    options?: GlazeDtcgResolverOptions & GlazePaletteExportOptions,
  ): GlazeDtcgResolverDocument;

  /**
   * Export all themes as a Tailwind CSS v4 `@theme` block plus dark /
   * high-contrast overrides. Returns a single ready-to-paste CSS string.
   * Prefix defaults to `true`.
   * @see https://tailwindcss.com/docs/theme
   */
  tailwind(options?: GlazeTailwindOptions & GlazePaletteExportOptions): string;
}
