/**
 * Measures what Glaze resolves, for the `glaze` command line and the
 * `glaze:inspect`, `glaze:color` and `glaze:contrast` agent tools. Public as
 * `@tenphi/glaze/harness/measure`, so other harnesses can build tools on it.
 *
 * Every function that resolves or measures takes the Glaze module (`g`) as
 * its first argument: the command line passes the package's own build, the
 * tests pass the source, and a caller passes the same `@tenphi/glaze`
 * instance its themes come from (Glaze's config is per instance):
 *
 * ```js
 * import * as g from '@tenphi/glaze';
 * import { inspectTheme } from '@tenphi/glaze/harness/measure';
 *
 * const result = inspectTheme(g, theme, 'default');
 * ```
 *
 * Contrast is measured the way Glaze's solver measures it: in the metric's own
 * luminance basis, with each variant's `pastel` flag, and with APCA polarity
 * from the color's role (`roleOf` mirrors `resolveRoleInMap` in
 * `src/resolver.ts`). Apart from `GlazeError`, which it throws on bad input,
 * the module imports only types from the library, so it holds no copy of it.
 */
import { GlazeError } from './errors';
import type * as Glaze from './index';
import type {
  ApcaPreset,
  ColorDef,
  ContrastSpec,
  GlazeColorFormat,
  GlazeColorInput,
  GlazeColorToken,
  GlazeColorValue,
  GlazeFromInput,
  GlazePalette,
  GlazeTheme,
  HCPair,
  ResolvedColor,
  ResolvedColorVariant,
  Role,
} from './index';

/** The `@tenphi/glaze` module, as `import * as g from '@tenphi/glaze'` gives it. */
export type GlazeModule = typeof Glaze;

/** A scheme key of a resolved color. */
export type SchemeKey = 'light' | 'dark' | 'lightContrast' | 'darkContrast';

/** How the tools print a color: a `glaze.format()` format, `'hex'` included. */
export type MeasureFormat = GlazeColorFormat;

/** Anything `glaze.color()` takes. */
export type ColorInput = GlazeColorValue | GlazeFromInput | GlazeColorInput;

type Metric = 'wcag' | 'apca';
type WcagPreset = 'AA' | 'AAA' | 'AA-large' | 'AAA-large';

/** One scheme of a measured pair. `pass` is set only when there is a floor. */
export interface SchemeResult {
  value?: number;
  target?: number;
  pass?: boolean;
  translucent?: true;
}

/** A theme color measured against its `base`. */
export interface ContrastPair {
  base: string;
  role: Role;
  metric: Metric;
  schemes: Record<SchemeKey, SchemeResult>;
}

/** A theme color in every scheme, and its contrast against its base. */
export interface InspectedColor {
  name: string;
  values: Record<SchemeKey, string>;
  contrast?: ContrastPair;
}

/** A theme: every color in every scheme. */
export interface InspectedTheme {
  name: string;
  hue: number;
  saturation: number;
  colors: InspectedColor[];
}

/** A floor missed in one scheme. */
export interface Miss {
  theme: string;
  color: string;
  /** The scheme's label, such as `light HC`. */
  scheme: string;
  metric: Metric;
  value: number;
  target: number;
}

/**
 * One scheme of a standalone color. `hue` is in degrees; `saturation` and
 * `tone` are 0–100. `base`, `wcag` and `apca` are set when there is a base;
 * `target` and `pass` when there is also a floor. `painted` is a translucent
 * base painted over the backdrop, the color the contrast is measured on.
 * `translucent` means a translucent color or base that was not measured.
 */
export interface ColorScheme {
  value: string;
  hue: number;
  saturation: number;
  tone: number;
  alpha: number;
  base?: string;
  painted?: string;
  wcag?: number;
  apca?: number;
  target?: number;
  pass?: boolean;
  translucent?: true;
}

/** A standalone color in every scheme. `metric` is set when it has a floor and a base. */
export interface InspectedColorToken {
  role: Role;
  metric?: Metric;
  schemes: Record<SchemeKey, ColorScheme>;
}

/** WCAG and APCA of a text color on a background, with the presets the pair passes. */
export interface MeasuredPair {
  text: GlazeColorValue;
  background: GlazeColorValue;
  wcag: number;
  /** Signed APCA Lc: negative for light text on a dark background. */
  apca: number;
  passes: {
    wcag: Record<WcagPreset, boolean>;
    apca: Record<ApcaPreset, boolean>;
  };
}

/** The four schemes, in display order. */
export const SCHEMES: readonly {
  key: SchemeKey;
  label: string;
  highContrast: boolean;
}[] = [
  { key: 'light', label: 'light', highContrast: false },
  { key: 'dark', label: 'dark', highContrast: false },
  { key: 'lightContrast', label: 'light HC', highContrast: true },
  { key: 'darkContrast', label: 'dark HC', highContrast: true },
];

/** WCAG 2 presets, as Glaze names them in `contrast`. */
export const WCAG_PRESETS: Readonly<Record<WcagPreset, number>> = {
  AA: 4.5,
  AAA: 7,
  'AA-large': 3,
  'AAA-large': 4.5,
};

/** Every format the tools print, as `glaze.format()` names them. */
export const FORMATS: readonly MeasureFormat[] = [
  'hex',
  'okhsl',
  'okhst',
  'rgb',
  'hsl',
  'oklch',
];

const isLighting = (def: ColorDef | undefined): boolean =>
  def !== undefined &&
  'type' in def &&
  (def.type === 'shadow' || def.type === 'glow');

/** The fields of a color definition that pair it with a base. */
interface PairedDef {
  base?: string;
  contrast?: HCPair<ContrastSpec>;
  role?: Parameters<GlazeModule['normalizeRole']>[0];
}

/** A definition as its pairing fields: shadows and glows have none. */
const paired = (def: ColorDef | undefined): PairedDef | undefined =>
  def === undefined || isLighting(def) ? undefined : (def as PairedDef);

function linearOf(
  g: GlazeModule,
  variant: ResolvedColorVariant,
  pastel: boolean,
): [number, number, number] {
  const { h, s, l } = g.variantToOkhsl(variant);
  return g.okhslToLinearSrgb(h, s, l, variant.pastel ?? pastel);
}

function luminance(
  g: GlazeModule,
  metric: Metric,
  linear: [number, number, number],
): number {
  return metric === 'apca'
    ? g.apcaLuminanceFromLinearRgb(linear)
    : g.gamutClampedLuminance(linear);
}

/** WCAG ratio, or APCA Lc magnitude with the color as text (`fg`) or background (`bg`). */
function score(
  g: GlazeModule,
  metric: Metric,
  yColor: number,
  yBase: number,
  polarity?: 'fg' | 'bg',
): number {
  if (metric === 'wcag') return g.contrastRatioFromLuminance(yColor, yBase);
  return Math.abs(
    polarity === 'bg'
      ? g.apcaContrast(yBase, yColor)
      : g.apcaContrast(yColor, yBase),
  );
}

/** A variant in a `glaze.format()` format: hex by default (with an alpha byte when translucent). */
export function formatVariant(
  g: GlazeModule,
  variant: ResolvedColorVariant,
  format: MeasureFormat = 'hex',
  pastel = false,
): string {
  return g.glaze.format(variant, format, variant.pastel ?? pastel);
}

/**
 * The role Glaze gives a theme color (see `resolveRoleInMap` in
 * src/resolver.ts): explicit `role`, else the name, else the opposite of its
 * base's role, else text. Shadows and glows are surfaces.
 */
export function roleOf(
  g: GlazeModule,
  name: string,
  defs: Readonly<Record<string, ColorDef>>,
  inferRole: boolean,
  cache = new Map<string, Role>(),
): Role {
  const cached = cache.get(name);
  if (cached !== undefined) return cached;
  const def = defs[name];
  let role: Role;
  const fields = paired(def);
  if (!fields) role = 'surface';
  else {
    const fromBase = fields.base
      ? defs[fields.base]
        ? g.oppositeRole(roleOf(g, fields.base, defs, inferRole, cache))
        : 'text'
      : undefined;
    role =
      g.normalizeRole(fields.role) ??
      (inferRole ? g.inferRoleFromName(name) : undefined) ??
      fromBase ??
      'text';
  }
  cache.set(name, role);
  return role;
}

/**
 * Every color of a theme in every scheme, and every color with a `base`
 * measured against it. A color with a `contrast` floor gets a verdict.
 */
export function inspectTheme(
  g: GlazeModule,
  theme: GlazeTheme,
  name: string,
  format: MeasureFormat = 'hex',
): InspectedTheme {
  const snapshot = theme.export();
  const defs = snapshot.colors ?? {};
  const config = snapshot.config ?? {};
  const inferRole = config.inferRole ?? true;
  const pastel = config.pastel ?? false;
  const level =
    typeof config.contrastLevel === 'number' ? config.contrastLevel : 0;
  const resolved: Map<string, ResolvedColor> = theme.resolve();
  const roles = new Map<string, Role>();
  const colors: InspectedColor[] = [];

  for (const [colorName, color] of resolved) {
    const def = paired(defs[colorName]);
    const values = {} as Record<SchemeKey, string>;
    for (const scheme of SCHEMES) {
      values[scheme.key] = formatVariant(g, color[scheme.key], format, pastel);
    }
    const entry: InspectedColor = { name: colorName, values };
    const base = def?.base ? resolved.get(def.base) : undefined;
    if (def?.base && base) {
      const role = roleOf(g, colorName, defs, inferRole, roles);
      const polarity = g.roleToPolarity(role);
      const contrast = def.contrast;
      const specAt = (lvl: number) =>
        contrast === undefined
          ? undefined
          : g.resolveContrastForLevel(contrast, lvl, polarity);
      const metric = specAt(level)?.metric ?? 'wcag';
      const schemes = {} as Record<SchemeKey, SchemeResult>;
      for (const scheme of SCHEMES) {
        const spec = specAt(scheme.highContrast ? 100 : level);
        const c = color[scheme.key];
        const b = base[scheme.key];
        if (c.alpha < 1 || b.alpha < 1) {
          schemes[scheme.key] = spec
            ? { translucent: true, target: spec.target }
            : { translucent: true };
          continue;
        }
        const value = score(
          g,
          metric,
          luminance(g, metric, linearOf(g, c, pastel)),
          luminance(g, metric, linearOf(g, b, pastel)),
          polarity,
        );
        schemes[scheme.key] = spec
          ? { value, target: spec.target, pass: value >= spec.target - 1e-9 }
          : { value };
      }
      entry.contrast = { base: def.base, role, metric, schemes };
    }
    colors.push(entry);
  }

  return {
    name,
    hue: snapshot.hue,
    saturation: snapshot.saturation,
    colors,
  };
}

/**
 * Keeps the named themes and, in each, the colors whose name contains any of
 * the parts, plus the base each kept color is measured against. Empty or
 * missing lists keep everything. Throws when a theme name is unknown or no
 * color matches.
 */
export function filterThemes(
  inspected: InspectedTheme[],
  { themes = [], colors = [] }: { themes?: string[]; colors?: string[] } = {},
): InspectedTheme[] {
  let kept = inspected;
  if (themes.length > 0) {
    const unknown = themes.filter((t) => !inspected.some((i) => i.name === t));
    if (unknown.length > 0) {
      throw new GlazeError(
        `no theme named ${unknown.map((t) => `"${t}"`).join(', ')}. Themes: ${inspected.map((i) => i.name).join(', ')}`,
      );
    }
    kept = inspected.filter((i) => themes.includes(i.name));
  }
  if (colors.length === 0) return kept;
  const parts = colors.map((c) => c.replace(/^#/, '').toLowerCase());
  const matches = (name: string) =>
    parts.some((part) => name.toLowerCase().includes(part));
  if (!kept.some((theme) => theme.colors.some((c) => matches(c.name)))) {
    throw new GlazeError(
      `no color name contains ${parts.map((p) => `"${p}"`).join(' or ')}`,
    );
  }
  return kept.map((theme) => {
    const matched = new Set(
      theme.colors.filter((c) => matches(c.name)).map((c) => c.name),
    );
    const bases = new Set(
      theme.colors.flatMap((c) =>
        matched.has(c.name) && c.contrast ? [c.contrast.base] : [],
      ),
    );
    return {
      ...theme,
      colors: theme.colors.filter(
        (c) => matched.has(c.name) || bases.has(c.name),
      ),
    };
  });
}

/** Every missed floor in a list of inspected themes. */
export function missesOf(themes: InspectedTheme[]): Miss[] {
  const misses: Miss[] = [];
  for (const theme of themes) {
    for (const color of theme.colors) {
      if (!color.contrast) continue;
      for (const scheme of SCHEMES) {
        const result = color.contrast.schemes[scheme.key];
        if (result.pass === false) {
          misses.push({
            theme: theme.name,
            color: color.name,
            scheme: scheme.label,
            metric: color.contrast.metric,
            value: result.value as number,
            target: result.target as number,
          });
        }
      }
    }
  }
  return misses;
}

/** Whether a value is a Glaze theme or palette, by duck type. */
export function kindOf(value: unknown): 'theme' | 'palette' | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const object = value as Record<string, unknown>;
  if (typeof object.export !== 'function') return undefined;
  if (typeof object.themes === 'function') return 'palette';
  if (
    typeof object.resolve === 'function' &&
    typeof object.colors === 'function'
  )
    return 'theme';
  return undefined;
}

/** `[name, theme]` pairs from a theme or palette snapshot, or `{ hue, saturation, colors }`. */
export function themesFromSnapshot(
  g: GlazeModule,
  data: unknown,
  fallbackName = 'theme',
): [string, GlazeTheme][] {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new GlazeError(
      'expected a theme or palette snapshot (a JSON object)',
    );
  }
  const snapshot = data as Record<string, unknown>;
  if (
    snapshot.kind === 'palette' ||
    (snapshot.kind === undefined && snapshot.themes)
  ) {
    return Object.entries(
      g.glaze
        .paletteFrom(data as Parameters<GlazeModule['glaze']['paletteFrom']>[0])
        .themes(),
    );
  }
  return [
    [
      fallbackName,
      g.glaze.themeFrom(
        data as Parameters<GlazeModule['glaze']['themeFrom']>[0],
      ),
    ],
  ];
}

/** `[name, theme]` pairs from a theme or palette object. */
export function themesFromObject(
  value: GlazeTheme | GlazePalette,
  fallbackName = 'theme',
): [string, GlazeTheme][] {
  return kindOf(value) === 'palette'
    ? Object.entries((value as GlazePalette).themes())
    : [[fallbackName, value as GlazeTheme]];
}

const isToken = (value: unknown): value is GlazeColorToken =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as Record<string, unknown>).resolve === 'function' &&
  typeof (value as Record<string, unknown>).export === 'function';

/** A `glaze.color()` input with `overrides` added (a value becomes `{ from }`). */
function withOverrides(
  input: ColorInput,
  overrides: Record<string, unknown>,
): ColorInput {
  const set = Object.fromEntries(
    Object.entries(overrides).filter(([, v]) => v !== undefined),
  );
  if (Object.keys(set).length === 0) return input;
  const isInput =
    !!input && typeof input === 'object' && ('from' in input || 'hue' in input);
  return (
    isInput ? { ...input, ...set } : { from: input, ...set }
  ) as ColorInput;
}

/** The fields of a token snapshot that pair it: its overrides, or its structured input. */
interface TokenFields {
  base?: Parameters<GlazeModule['glaze']['colorFrom']>[0];
  backdrop?: Parameters<GlazeModule['glaze']['colorFrom']>[0];
  contrast?: HCPair<ContrastSpec>;
  role?: Parameters<GlazeModule['normalizeRole']>[0];
}

/**
 * One standalone color as `glaze.color()` resolves it, in every scheme, with
 * its hue, saturation and tone. With a base, each scheme is measured against
 * the base in that scheme, with WCAG and APCA (APCA polarity from the color's
 * role, `'text'` unless the input sets one), and a `contrast` floor gets a
 * verdict in its own metric. A translucent base is measured as painted over
 * the backdrop (`painted`), or not at all without one (`translucent: true`).
 *
 * `input` is a token or anything `glaze.color()` takes. For an input that is
 * not a token, `base`, `backdrop` and `contrast` replace the input's own,
 * wrapped as `glaze.color()` wraps them (a translucent base keeps its alpha
 * as a token or `{ from, keepAlpha: true }`; a raw string's alpha is
 * dropped, as in the library); a token throws with any of them.
 */
export function inspectColor(
  g: GlazeModule,
  input: ColorInput | GlazeColorToken,
  {
    base,
    backdrop,
    contrast,
    format = 'hex',
  }: {
    base?: ColorInput | GlazeColorToken;
    backdrop?: ColorInput | GlazeColorToken;
    contrast?: HCPair<ContrastSpec>;
    format?: MeasureFormat;
  } = {},
): InspectedColorToken {
  if (
    isToken(input) &&
    (base !== undefined || backdrop !== undefined || contrast !== undefined)
  ) {
    throw new GlazeError(
      'a glaze.color() token already has its base, backdrop and contrast: pass its input instead',
    );
  }
  const wrap = (value: ColorInput | GlazeColorToken | undefined) =>
    value === undefined || isToken(value) ? value : g.glaze.color(value);
  const given = wrap(base);
  const givenBackdrop = wrap(backdrop);
  const token = isToken(input)
    ? input
    : g.glaze.color(
        withOverrides(input, {
          base: given,
          backdrop: givenBackdrop,
          contrast,
        }),
      );
  const exported = token.export();
  const fields = (
    exported.form === 'value' ? (exported.overrides ?? {}) : exported.input
  ) as TokenFields;
  // A base or backdrop the input brought along is measured as its snapshot
  // rehydrates.
  const linked = (
    value: GlazeColorToken | undefined,
    key: 'base' | 'backdrop',
  ): GlazeColorToken | undefined => {
    const field = fields[key];
    return (
      value ?? (field === undefined ? undefined : g.glaze.colorFrom(field))
    );
  };
  const baseToken = linked(given, 'base');
  const backdropToken = linked(givenBackdrop, 'backdrop');
  const resolved = token.resolve();
  const baseResolved = baseToken?.resolve();
  const backdropResolved = backdropToken?.resolve();
  const role = g.normalizeRole(fields.role) ?? 'text';
  const polarity = g.roleToPolarity(role);
  const config = exported.config ?? {};
  const pastel = config.pastel ?? false;
  const level =
    typeof config.contrastLevel === 'number' ? config.contrastLevel : 0;
  const floor = fields.contrast;
  const specAt = (lvl: number) =>
    floor === undefined || !baseResolved
      ? undefined
      : g.resolveContrastForLevel(floor, lvl, polarity);

  const schemes = {} as Record<SchemeKey, ColorScheme>;
  const result: InspectedColorToken = { role, schemes };
  const metric = specAt(level)?.metric;
  if (metric) result.metric = metric;
  for (const scheme of SCHEMES) {
    const v = resolved[scheme.key];
    const entry: ColorScheme = {
      value: formatVariant(g, v, format, pastel),
      hue: v.h,
      saturation: v.s * 100,
      tone: v.t * 100,
      alpha: v.alpha,
    };
    const on = baseResolved?.[scheme.key];
    if (on) {
      entry.base = formatVariant(g, on, format, pastel);
      // What the browser paints under the color: the base over its backdrop.
      const b =
        on.alpha < 1 && backdropResolved
          ? g.glaze.composite(on, backdropResolved[scheme.key])
          : on;
      if (b !== on) entry.painted = formatVariant(g, b, format, pastel);
      const spec = specAt(scheme.highContrast ? 100 : level);
      if (v.alpha < 1 || b.alpha < 1) {
        entry.translucent = true;
        if (spec) entry.target = spec.target;
      } else {
        const c = linearOf(g, v, pastel);
        const bl = linearOf(g, b, pastel);
        const wcag = score(
          g,
          'wcag',
          luminance(g, 'wcag', c),
          luminance(g, 'wcag', bl),
        );
        const apca = score(
          g,
          'apca',
          luminance(g, 'apca', c),
          luminance(g, 'apca', bl),
          polarity,
        );
        entry.wcag = wcag;
        entry.apca = apca;
        if (spec) {
          entry.target = spec.target;
          entry.pass =
            (spec.metric === 'apca' ? apca : wcag) >= spec.target - 1e-9;
        }
      }
    }
    schemes[scheme.key] = entry;
  }
  return result;
}

/** The exact light variant of any color Glaze accepts. */
export function parseColor(
  g: GlazeModule,
  value: GlazeColorValue,
): ResolvedColorVariant {
  return g.glaze.color(value).resolve().light;
}

/** WCAG ratio and APCA Lc of text on a background, with the presets each passes. */
export function measurePair(
  g: GlazeModule,
  text: GlazeColorValue,
  background: GlazeColorValue,
): MeasuredPair {
  const { wcag, apca } = g.glaze.contrast(text, background);
  const passes = <K extends string>(
    presets: Readonly<Record<K, number>>,
    value: number,
  ) =>
    Object.fromEntries(
      Object.entries<number>(presets).map(([preset, target]) => [
        preset,
        value >= target,
      ]),
    ) as Record<K, boolean>;
  return {
    text,
    background,
    wcag,
    apca,
    passes: {
      wcag: passes(WCAG_PRESETS, wcag),
      apca: passes(g.APCA_PRESETS, Math.abs(apca)),
    },
  };
}
