/**
 * Standalone single-color tokens (`glaze.color()` / `glaze.colorFrom()`).
 *
 * Owns the value-shorthand parser (hex, `rgb()` / `hsl()` / `okhsl()` /
 * `okhst()` / `oklch()`, `{ r, g, b }`, `{ h, s, l }`, `{ h, s, t }`,
 * `{ l, c, h }`), the structured-input validator, the two factory paths
 * (value vs structured), and the JSON-safe export / rehydration round-trip.
 *
 * A token that links to another as `base` resolves against the base token's
 * own variants — what the base actually paints, under its own config — in
 * every scheme, so a light `'+0'` lands on it and a light `contrast` floor is
 * measured against it. Every token also registers an internal dark-delta
 * anchor hook: a linking token passes it to the resolver, so a `'+N'` link
 * steps in dark from where the base sits under the base's own windows (the
 * resolver reads a base under another dark window back through the link's
 * own). The hook's result is cached per pass with the token's resolve.
 *
 * With a `backdrop`, a translucent base is painted over it in each scheme
 * (`paintOver`) before the token resolves against it, and a painted base
 * resolves without the base's hook: the resolver reads the painted color's dark
 * tone back through the window. With `keepAlpha`, a value string's alpha below
 * 1 becomes the token's `opacity` (`readValueInput`).
 *
 * A token's role is pinned here rather than left to the resolver's chain: an
 * explicit `role`, else `'text'`. The token is the foreground against its
 * anchor — its `base`, or the hidden seed holding its own input color — and
 * the user-supplied `name` is a debug label that never drives role inference.
 *
 * Tokens store a sparse local config override only, copied once at creation so
 * the caller's object can't reach it later. Resolve merges the live global
 * config with that local override (invalidated on `configure()`). Authoring
 * `.export(override?)` freezes `getConfig() ∪ local ∪ override` at call time.
 *
 * `css()` with `splitHue` claims the token's `--{name}-hue` and its value
 * property in one namespace, so `suffix: '-hue'` throws whenever the token
 * declares a hue var (it is chromatic in light), instead of emitting a value
 * that reads itself through `var()`.
 */

import { GlazeError } from './errors';
import {
  copyConfigOverride,
  layerToneWindow,
  freezeConfigForExport,
  getConfig,
  getConfigVersion,
  mergeConfig,
} from './config';
import {
  assertExportKind,
  assertExportVersion,
  GLAZE_EXPORT_VERSION,
  isColorTokenExport,
} from './serialize';
import {
  assertSplitHueFormat,
  claimHueVars,
  claimValueProps,
  type ChannelCtx,
  type HueVarLabels,
  type SplitHueOwners,
} from './channels';
import {
  copyColorValue,
  extractOkhslFromValue,
  readColorValue,
} from './color-value';
import { paintOver } from './composite';
import { assertAllPastel, assertNativeFormat } from './format-guard';
import { toTone } from './okhst';
import { pairNormal, showValue } from './hc-pair';
import {
  anchorAtAuthoredTone,
  darkAnchorOf,
  resolveAllColors,
} from './resolver';
import type { DarkAnchorHook, ExternalDarkAnchor } from './resolver';
import { normalizeRole } from './roles';
import { hasRelativeTone, isRelativeValue } from './validation';
import {
  buildCssMap,
  buildDtcgMap,
  buildDtcgResolver,
  buildJsonMap,
  buildTailwindMap,
  buildTokenMap,
  resolveModes,
} from './formatters';
import type {
  ColorMap,
  GlazeColorCssOptions,
  GlazeColorDtcgResolverOptions,
  GlazeColorDtcgResult,
  GlazeColorInput,
  GlazeColorInputExport,
  GlazeColorOverrides,
  GlazeColorOverridesExport,
  GlazeColorTailwindOptions,
  GlazeColorToken,
  GlazeColorTokenExport,
  GlazeColorValue,
  GlazeCssResult,
  GlazeConfigOverride,
  GlazeConfigResolved,
  GlazeDtcgOptions,
  GlazeDtcgResolverDocument,
  GlazeDtcgResult,
  GlazeJsonOptions,
  GlazeThemeSeed,
  GlazeTokenOptions,
  HCPair,
  ContrastSpec,
  OkhslColor,
  RegularColorDef,
  ResolvedColor,
  Role,
  RoleInput,
  ToneValue,
} from './types';

// ============================================================================
// Standalone color constants
// ============================================================================

/** Internal name of the user-facing standalone color in the synthesized def map. */
const STANDALONE_VALUE = 'value';
/** Internal name of the hidden static-anchor seed used for relative tone / contrast. */
const STANDALONE_SEED = 'seed';
/** Internal name of an externally-resolved `GlazeColorToken` injected as a base reference. */
const STANDALONE_BASE = 'externalBase';

/** Reserved internal names that user-supplied `name` must not collide with. */
const RESERVED_STANDALONE_NAMES = new Set([
  STANDALONE_VALUE,
  STANDALONE_SEED,
  STANDALONE_BASE,
]);

// ============================================================================
// Sparse local config (no global freeze at create)
// ============================================================================

/**
 * Value-form local override: `lightTone` defaults to `false` (preserve
 * input tone). User override fields win. Returns a detached copy.
 */
function sparseValueFormLocal(
  userOverride?: GlazeConfigOverride,
): GlazeConfigOverride {
  const own = copyConfigOverride(userOverride);
  return {
    ...own,
    // A partial window merges with this default, the window it overrides.
    lightTone: layerToneWindow(false, own?.lightTone),
  };
}

// ============================================================================
// Input validation
// ============================================================================

/**
 * Validate a user-supplied `opacity` override on `glaze.color()`.
 * Must be a finite number in `0..=1`.
 */
function validateStandaloneOpacity(value: number): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new GlazeError(
      `glaze.color: opacity must be a finite number in 0–1 (got ${value}).`,
    );
  }
}

/**
 * Validate a structured `GlazeColorInput`. Range-checks the `hue` /
 * `saturation` / `tone` numerics (and any HC-pair second value)
 * before the resolver sees them so out-of-range or non-finite inputs
 * fail with a helpful, top-level error rather than producing a
 * NaN-laden token. `opacity` is checked here too so all input
 * validation lives in one place.
 */
function validateStructuredInput(input: GlazeColorInput): void {
  if (!Number.isFinite(input.hue)) {
    throw new GlazeError(
      `glaze.color: structured hue must be a finite number (got ${input.hue}).`,
    );
  }
  if (
    !Number.isFinite(input.saturation) ||
    input.saturation < 0 ||
    input.saturation > 100
  ) {
    throw new GlazeError(
      `glaze.color: structured saturation must be a finite number in 0–100 (got ${input.saturation}).`,
    );
  }
  const checkTone = (value: number | string, label: string): void => {
    // 'max' / 'min' extreme keywords are always valid.
    if (value === 'max' || value === 'min') return;
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 100
    ) {
      throw new GlazeError(
        `glaze.color: structured ${label} must be a finite number in 0–100 or 'max'/'min' (got ${String(value)}).`,
      );
    }
  };
  if (Array.isArray(input.tone)) {
    checkTone(input.tone[0], 'tone[normal]');
    checkTone(input.tone[1], 'tone[hc]');
  } else {
    checkTone(input.tone, 'tone');
  }
  if (input.saturationFactor !== undefined) {
    if (
      !Number.isFinite(input.saturationFactor) ||
      input.saturationFactor < 0 ||
      input.saturationFactor > 1
    ) {
      throw new GlazeError(
        `glaze.color: structured saturationFactor must be a finite number in 0–1 (got ${input.saturationFactor}).`,
      );
    }
  }
  if (
    input.darkHue !== undefined &&
    !(typeof input.darkHue === 'number'
      ? Number.isFinite(input.darkHue)
      : isRelativeValue(input.darkHue))
  ) {
    throw new GlazeError(
      `glaze.color: structured darkHue must be a finite number or a '+N' / '-N' offset (got ${showValue(input.darkHue)}).`,
    );
  }
  if (input.darkSaturation !== undefined) {
    if (
      !Number.isFinite(input.darkSaturation) ||
      input.darkSaturation < 0 ||
      input.darkSaturation > 100
    ) {
      throw new GlazeError(
        `glaze.color: structured darkSaturation must be a finite number in 0–100 (got ${input.darkSaturation}).`,
      );
    }
  }
  if (input.darkSaturationFactor !== undefined) {
    if (
      !Number.isFinite(input.darkSaturationFactor) ||
      input.darkSaturationFactor < 0 ||
      input.darkSaturationFactor > 1
    ) {
      throw new GlazeError(
        `glaze.color: structured darkSaturationFactor must be a finite number in 0–1 (got ${input.darkSaturationFactor}).`,
      );
    }
  }
  if (input.opacity !== undefined) validateStandaloneOpacity(input.opacity);
}

/**
 * Validate a user-supplied `name` override. Rejects empty / whitespace-only
 * strings and names colliding with `glaze`'s reserved internal sentinels.
 */
function validateStandaloneName(name: string): void {
  if (typeof name !== 'string' || name.trim() === '') {
    throw new GlazeError(
      'glaze.color: name must be a non-empty string. ' +
        'Omit `name` if you do not want to set a debug label.',
    );
  }
  if (RESERVED_STANDALONE_NAMES.has(name)) {
    const reserved = [...RESERVED_STANDALONE_NAMES]
      .map((n) => `"${n}"`)
      .join(', ');
    throw new GlazeError(
      `glaze.color: name "${name}" is reserved (used internally). ` +
        `Reserved names are: ${reserved}. Pick a different name.`,
    );
  }
}

// ============================================================================
// Factory: shared helpers
// ============================================================================

interface ValueDefsResult {
  seed: GlazeThemeSeed;
  defs: ColorMap;
  primary: string;
}

/**
 * Resolve `'max'` / `'min'` to their literal author tones (100 / 0).
 *
 * The hidden `STANDALONE_SEED` anchor exists only so `contrast` has something
 * to measure against — it is not an authored base. Pinning the extreme keeps
 * the token on the plain scheme mapping instead of the base-anchored dark
 * replay the resolver applies to real `base` references.
 */
function pinExtremeTone(tone: HCPair<ToneValue>): HCPair<ToneValue> {
  const pin = (value: ToneValue): ToneValue =>
    value === 'max' ? 100 : value === 'min' ? 0 : value;
  return Array.isArray(tone) ? [pin(tone[0]), pin(tone[1])] : pin(tone);
}

/**
 * The role the user-facing def resolves with: an explicit `role`, else
 * `'text'`.
 *
 * A token is the foreground against its anchor in both pairings — an
 * external `base` (which the resolver treats as a background) and the hidden
 * `STANDALONE_SEED` holding the token's own input color (marked `'surface'`
 * below). Pinning the role here, instead of leaving it to the resolver's
 * chain, also keeps the user-supplied `name` a pure debug label: it becomes
 * the def's key, so the resolver would otherwise infer a role from it.
 */
function standaloneRole(role: RoleInput | undefined): Role {
  return normalizeRole(role) ?? 'text';
}

/**
 * Build the `ColorMap` for a value-shorthand `glaze.color()` call.
 *
 * The user-facing color (`STANDALONE_VALUE`) defaults to `mode: 'auto'`
 * across every value-shorthand form.
 *
 * An absolute `hue` override becomes the seed while a relative one becomes a
 * def field; `darkHue` always lands on the def in either form, so an absolute
 * `darkHue` wins outright instead of being re-offset by a relative `hue`.
 *
 * When the user requests `contrast` or relative `tone`, a hidden
 * `STANDALONE_SEED` def is synthesized at `mode: 'static'`. That keeps
 * the seed pinned to the literal user-provided color across all four
 * variants, so the contrast solver always anchors against it. Its dark-delta
 * anchor is still its authored tone (`anchorAtAuthoredTone`), so a delta on it
 * inverts in dark like one on the same color in a theme.
 */
function buildStandaloneValueDefs(
  main: OkhslColor,
  options: GlazeColorOverrides | undefined,
): ValueDefsResult {
  const seedHue = typeof options?.hue === 'number' ? options.hue : main.h;
  const seedSaturation = options?.saturation ?? main.s * 100;
  const relativeHue =
    typeof options?.hue === 'string' ? options.hue : undefined;

  const toneOption = options?.tone;
  const hasExternalBase = options?.base !== undefined;
  // Seed-anchor synthesis only kicks in when the user did NOT supply their
  // own base — in that case `contrast` and relative `tone` anchor to
  // the literal seed via the hidden `STANDALONE_SEED` def.
  const needsSeedAnchor =
    !hasExternalBase &&
    (options?.contrast !== undefined || hasRelativeTone(toneOption));

  if (options?.opacity !== undefined)
    validateStandaloneOpacity(options.opacity);

  const userName = options?.name;
  if (userName !== undefined) validateStandaloneName(userName);
  const primary = userName ?? STANDALONE_VALUE;

  // The seed color is given in OKHSL lightness; express it as canonical tone.
  const seedTone = toTone(main.l);

  const primaryTone = toneOption ?? seedTone;

  const valueDef: RegularColorDef = {
    hue: relativeHue,
    saturation: options?.saturationFactor,
    darkHue: options?.darkHue,
    darkSaturation: options?.darkSaturationFactor,
    tone: needsSeedAnchor ? pinExtremeTone(primaryTone) : primaryTone,
    contrast: options?.contrast,
    mode: options?.mode ?? 'auto',
    autoFlip: options?.autoFlip,
    opacity: options?.opacity,
    pastel: options?.pastel,
    role: standaloneRole(options?.role),
    base: hasExternalBase
      ? STANDALONE_BASE
      : needsSeedAnchor
        ? STANDALONE_SEED
        : undefined,
  };

  const defs: ColorMap = { [primary]: valueDef };

  if (needsSeedAnchor) {
    defs[STANDALONE_SEED] = anchorAtAuthoredTone({
      hue: main.h,
      saturation: 1,
      tone: seedTone,
      mode: 'static',
      // The anchor is the background the token is measured on.
      role: 'surface',
    });
  }

  return {
    seed: {
      hue: seedHue,
      saturation: seedSaturation,
      darkSaturation: options?.darkSaturation,
    },
    defs,
    primary,
  };
}

/**
 * Each token's dark-delta anchor (internal, not public API). A token linking to
 * another as its `base` hands the resolver the base's hook, so a `'+N'` link
 * steps in dark from where the base sits on its own authored scale — read in the
 * base's own resolve context, under its windows and defs, and returned with the
 * base's config so the resolver can tell whether the link's dark window is the
 * same one.
 */
const darkAnchorHooks = new WeakMap<GlazeColorToken, DarkAnchorHook>();

function withDarkAnchor(
  hook: DarkAnchorHook,
  token: GlazeColorToken,
): GlazeColorToken {
  darkAnchorHooks.set(token, hook);
  return token;
}

function createColorTokenFromDefs(
  seed: GlazeThemeSeed,
  defs: ColorMap,
  primary: string,
  configOverride: GlazeConfigOverride | undefined,
  baseToken: GlazeColorToken | undefined,
  backdropToken: GlazeColorToken | undefined,
  buildExport: (override?: GlazeConfigOverride) => GlazeColorTokenExport,
): GlazeColorToken {
  const baseHook = baseToken && darkAnchorHooks.get(baseToken);
  const baseAnchors = baseHook
    ? new Map([[STANDALONE_BASE, baseHook]])
    : undefined;

  let cache: {
    map: Map<string, ResolvedColor> | null;
    version: number;
    effectiveConfig: GlazeConfigResolved;
    /**
     * The resolved `base` the map was resolved against: painted over the
     * `backdrop` where it is translucent.
     */
    externalBases?: Map<string, ResolvedColor>;
    /** The base's dark-anchor hook, unless the base was painted. */
    externalAnchors?: Map<string, DarkAnchorHook>;
    /**
     * This token's dark-delta anchor per pass (normal, high contrast). Cached
     * with the resolve, so a token linking to it reads it in O(1): a chain of
     * links walks itself once, not once per link, and adds no stack depth.
     */
    anchors: [ExternalDarkAnchor?, ExternalDarkAnchor?];
  } | null = null;

  function getEffectiveConfig(): GlazeConfigResolved {
    const version = getConfigVersion();
    if (cache && cache.version === version) return cache.effectiveConfig;
    const effectiveConfig = mergeConfig(getConfig(), configOverride);
    cache = { map: null, version, effectiveConfig, anchors: [] };
    return effectiveConfig;
  }

  const resolveOnce = (): Map<string, ResolvedColor> => {
    const version = getConfigVersion();
    if (cache && cache.version === version && cache.map) return cache.map;
    const effectiveConfig = getEffectiveConfig();
    // Resolved here, not through a helper: a chain of linked tokens recurses
    // through this line once per link, so an extra frame shortens the chain
    // that fits on the stack.
    const base = baseToken?.resolve();
    const painted =
      base && backdropToken
        ? paintOver(base, () => backdropToken.resolve())
        : base;
    const externalBases = painted
      ? new Map([[STANDALONE_BASE, painted]])
      : undefined;
    // A painted base is no authored color, so its hook doesn't apply: the
    // resolver reads the painted color's dark tone back through the window.
    const externalAnchors = painted === base ? baseAnchors : undefined;
    const map = resolveAllColors(
      seed,
      defs,
      effectiveConfig,
      externalBases,
      externalAnchors,
    );
    cache = {
      map,
      version,
      effectiveConfig,
      externalBases,
      externalAnchors,
      anchors: [],
    };
    return map;
  };

  const darkAnchor: DarkAnchorHook = (isHighContrast) => {
    const resolved = resolveOnce();
    const { anchors, effectiveConfig, externalBases, externalAnchors } = cache!;
    const pass = isHighContrast ? 1 : 0;
    return (anchors[pass] ??= {
      tone: darkAnchorOf(primary, isHighContrast, {
        defs,
        config: effectiveConfig,
        resolved,
        externalBases,
        externalAnchors,
      }),
      config: effectiveConfig,
    });
  };

  const resolveStates = (options?: GlazeTokenOptions) => {
    const cfg = getConfig();
    return {
      dark: options?.states?.dark ?? cfg.states.dark,
      highContrast: options?.states?.highContrast ?? cfg.states.highContrast,
    };
  };

  const tokenLike = (options?: GlazeTokenOptions): Record<string, string> => {
    const tokenMap = buildTokenMap(
      resolveOnce(),
      '',
      resolveStates(options),
      resolveModes(options?.modes),
      options?.format ?? 'oklch',
      getEffectiveConfig().pastel,
    );
    return tokenMap[`#${primary}`];
  };

  return withDarkAnchor(darkAnchor, {
    resolve(): ResolvedColor {
      return resolveOnce().get(primary)!;
    },

    token: tokenLike,
    tasty: tokenLike,

    json(options?: GlazeJsonOptions): Record<string, string> {
      const format = options?.format ?? 'oklch';
      assertNativeFormat(format, 'json');
      const jsonMap = buildJsonMap(
        resolveOnce(),
        resolveModes(options?.modes),
        format,
        getEffectiveConfig().pastel,
      );
      return jsonMap[primary];
    },

    css(options: GlazeColorCssOptions): GlazeCssResult {
      const format = options.format ?? 'oklch';
      assertNativeFormat(format, 'css');
      assertSplitHueFormat(options.splitHue, format);
      const suffix = options.suffix ?? '-color';
      const resolved = resolveOnce().get(primary)!;
      const renamed = new Map<string, ResolvedColor>([
        [options.name, resolved],
      ]);

      let channelCtx: ChannelCtx | undefined;
      if (options.splitHue) {
        const modes = resolveModes();
        assertAllPastel(renamed, modes);
        channelCtx = {
          seedHue: seed.hue,
          baseName: options.name,
          prefix: '',
          defs: { [options.name]: defs[primary] },
          mode: 'standalone',
          resolvedHue: resolved.light.h,
        };
        // `--{name}-hue` and the value `--{name}{suffix}` share a namespace:
        // `suffix: '-hue'` would make the value a `var()` cycle on itself.
        const owners: SplitHueOwners = new Map();
        const fix = "Pass a `suffix` other than '-hue'.";
        const labels: HueVarLabels = {
          theme: `the hue of token "${options.name}"`,
          color: (name) => `the hue of token "${name}"`,
          value: (name) => `the value of token "${name}"`,
          fix,
          valueFix: fix,
        };
        claimHueVars(renamed, channelCtx, owners, labels);
        claimValueProps(renamed, '', suffix, owners, labels);
      }

      return buildCssMap(
        renamed,
        '',
        suffix,
        format,
        getEffectiveConfig().pastel,
        channelCtx,
      );
    },

    dtcg(options?: GlazeDtcgOptions): GlazeColorDtcgResult {
      const modes = resolveModes(options?.modes);
      const doc = buildDtcgMap(
        resolveOnce(),
        '',
        modes,
        options?.colorSpace ?? 'srgb',
        getEffectiveConfig().pastel,
      );
      const result: GlazeColorDtcgResult = { light: doc.light[primary] };
      if (doc.dark) result.dark = doc.dark[primary];
      if (doc.lightContrast) {
        result.lightContrast = doc.lightContrast[primary];
      }
      if (doc.darkContrast) result.darkContrast = doc.darkContrast[primary];
      return result;
    },

    dtcgResolver(
      options: GlazeColorDtcgResolverOptions,
    ): GlazeDtcgResolverDocument {
      const doc = buildDtcgMap(
        resolveOnce(),
        '',
        resolveModes(options?.modes),
        options?.colorSpace ?? 'srgb',
        getEffectiveConfig().pastel,
      );
      const name = options.name;
      const result: GlazeDtcgResult = {
        light: { [name]: doc.light[primary] },
      };
      if (doc.dark) result.dark = { [name]: doc.dark[primary] };
      if (doc.lightContrast) {
        result.lightContrast = { [name]: doc.lightContrast[primary] };
      }
      if (doc.darkContrast) {
        result.darkContrast = { [name]: doc.darkContrast[primary] };
      }
      return buildDtcgResolver(result, options);
    },

    tailwind(options: GlazeColorTailwindOptions): string {
      const format = options.format ?? 'oklch';
      assertNativeFormat(format, 'tailwind');
      const renamed = new Map<string, ResolvedColor>([
        [options.name, resolveOnce().get(primary)!],
      ]);
      return buildTailwindMap(
        renamed,
        '',
        options.namespace ?? 'color-',
        resolveModes(options?.modes),
        format,
        options.darkSelector ?? '.dark',
        options.highContrastSelector ?? '.high-contrast',
        getEffectiveConfig().pastel,
      );
    },

    export(override?: GlazeConfigOverride): GlazeColorTokenExport {
      return buildExport(override);
    },
  });
}

/**
 * Resolve `base` (which may be a token reference or a raw color value)
 * into a `GlazeColorToken`. Raw values are auto-wrapped via
 * `createColorTokenFromValue` so they pick up the same auto-invert
 * defaults as an explicit wrap. Returns `undefined` when no base is provided.
 */
function resolveBaseToken(
  base: GlazeColorToken | GlazeColorValue | undefined,
): GlazeColorToken | undefined {
  if (base === undefined) return undefined;
  if (isGlazeColorToken(base)) return base;
  return createColorTokenFromValue(base, undefined, undefined);
}

/**
 * Resolve `backdrop` like `base`. It is the surface under the base, so it
 * needs one.
 */
function resolveBackdropToken(
  backdrop: GlazeColorToken | GlazeColorValue | undefined,
  baseToken: GlazeColorToken | undefined,
): GlazeColorToken | undefined {
  if (backdrop === undefined) return undefined;
  if (baseToken === undefined) {
    throw new GlazeError(
      'glaze.color: "backdrop" needs a "base": it is the surface the base is painted over.',
    );
  }
  return resolveBaseToken(backdrop);
}

/**
 * Discriminate a `GlazeColorToken` from a raw `GlazeColorValue`.
 */
export function isGlazeColorToken(
  candidate: GlazeColorToken | GlazeColorValue,
): candidate is GlazeColorToken {
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    !Array.isArray(candidate) &&
    'resolve' in candidate &&
    typeof (candidate as { resolve?: unknown }).resolve === 'function'
  );
}

// ============================================================================
// Factory: structured input
// ============================================================================

export function createColorToken(
  rawInput: GlazeColorInput,
  configOverride?: GlazeConfigOverride,
): GlazeColorToken {
  // Validate the copy, so the token is built from exactly what passed.
  const input = copyTokenOptions(rawInput);
  validateStructuredInput(input);

  const userName = input.name;
  if (userName !== undefined) validateStandaloneName(userName);
  const primary = userName ?? STANDALONE_VALUE;

  const baseToken = resolveBaseToken(input.base);
  const backdropToken = resolveBackdropToken(input.backdrop, baseToken);
  const hasExternalBase = baseToken !== undefined;
  const needsSeedAnchor = !hasExternalBase && input.contrast !== undefined;

  const defs: ColorMap = {
    [primary]: {
      tone: needsSeedAnchor ? pinExtremeTone(input.tone) : input.tone,
      saturation: input.saturationFactor,
      darkHue: input.darkHue,
      darkSaturation: input.darkSaturationFactor,
      mode: input.mode ?? 'auto',
      autoFlip: input.autoFlip,
      contrast: input.contrast,
      opacity: input.opacity,
      pastel: input.pastel,
      role: standaloneRole(input.role),
      base: hasExternalBase
        ? STANDALONE_BASE
        : needsSeedAnchor
          ? STANDALONE_SEED
          : undefined,
    },
  };

  if (needsSeedAnchor) {
    defs[STANDALONE_SEED] = anchorAtAuthoredTone({
      // The seed anchor must be a concrete tone; resolve 'max'/'min' to its
      // extreme so the static anchor is well-defined.
      tone: pinExtremeTone(pairNormal(input.tone)),
      saturation: 1,
      mode: 'static',
      // The anchor is the background the token is measured on.
      role: 'surface',
    });
  }

  // Copied once, so resolve and `export()` read the same detached object.
  const localOverride = copyConfigOverride(configOverride);

  return createColorTokenFromDefs(
    {
      hue: input.hue,
      saturation: input.saturation,
      darkSaturation: input.darkSaturation,
    },
    defs,
    primary,
    localOverride,
    baseToken,
    backdropToken,
    (exportArg) => ({
      kind: 'color',
      version: GLAZE_EXPORT_VERSION,
      form: 'structured',
      input: buildStructuredInputExport(
        input,
        { base: baseToken, backdrop: backdropToken },
        exportArg,
      ),
      config: freezeConfigForExport(localOverride, exportArg),
    }),
  );
}

// ============================================================================
// Factory: value-shorthand input
// ============================================================================

export function createColorTokenFromValue(
  input: GlazeColorValue,
  inputOptions: GlazeColorOverrides | undefined,
  configOverride: GlazeConfigOverride | undefined,
): GlazeColorToken {
  const value = copyColorValue(input);
  const options = inputOptions && copyTokenOptions(inputOptions);
  const { main, defOptions } = readValueInput(value, options);
  const baseToken = resolveBaseToken(options?.base);
  const backdropToken = resolveBackdropToken(options?.backdrop, baseToken);
  const { seed, defs, primary } = buildStandaloneValueDefs(main, defOptions);

  const localOverride = sparseValueFormLocal(configOverride);
  const links = { base: baseToken, backdrop: backdropToken };

  return createColorTokenFromDefs(
    seed,
    defs,
    primary,
    localOverride,
    baseToken,
    backdropToken,
    (exportArg) => ({
      kind: 'color',
      version: GLAZE_EXPORT_VERSION,
      form: 'value',
      input: copyColorValue(value),
      ...(options !== undefined
        ? { overrides: buildOverridesExport(options, links, exportArg) }
        : {}),
      config: freezeConfigForExport(localOverride, exportArg),
    }),
  );
}

/**
 * Read a value-form token's color. With `keepAlpha`, a string's alpha below 1
 * becomes the def's `opacity` unless the options set one, and nothing warns
 * (an alpha of 1 sets nothing, so it can't trip the contrast-and-opacity
 * warning); the
 * options themselves stay as given, so `export()` keeps `keepAlpha` and a
 * restored token reads the alpha again.
 */
function readValueInput(
  value: GlazeColorValue,
  options: GlazeColorOverrides | undefined,
): { main: OkhslColor; defOptions: GlazeColorOverrides | undefined } {
  if (!options?.keepAlpha) {
    return { main: extractOkhslFromValue(value), defOptions: options };
  }
  const { color, alpha } = readColorValue(value);
  const defOptions =
    alpha !== undefined && alpha < 1 && options.opacity === undefined
      ? { ...options, opacity: alpha }
      : options;
  return { main: color, defOptions };
}

// ============================================================================
// Export / rehydrate
// ============================================================================

/**
 * Build a JSON-safe snapshot of `GlazeColorOverrides`. `base` is serialized
 * as its token's own snapshot: a raw value as the token it is wrapped in, so
 * its config is frozen with the rest and a restored token doesn't follow later
 * `glaze.configure()` calls through its base. Every object in it is a fresh
 * copy, so editing a snapshot never reaches the live token.
 */
function buildOverridesExport(
  options: GlazeColorOverrides,
  links: TokenLinks,
  exportArg?: GlazeConfigOverride,
): GlazeColorOverridesExport {
  const out: GlazeColorOverridesExport = {};
  if (options.hue !== undefined) out.hue = options.hue;
  if (options.saturation !== undefined) out.saturation = options.saturation;
  if (options.tone !== undefined) out.tone = copyPair(options.tone);
  if (options.saturationFactor !== undefined) {
    out.saturationFactor = options.saturationFactor;
  }
  if (options.darkHue !== undefined) out.darkHue = options.darkHue;
  if (options.darkSaturation !== undefined) {
    out.darkSaturation = options.darkSaturation;
  }
  if (options.darkSaturationFactor !== undefined) {
    out.darkSaturationFactor = options.darkSaturationFactor;
  }
  if (options.mode !== undefined) out.mode = options.mode;
  if (options.autoFlip !== undefined) out.autoFlip = options.autoFlip;
  if (options.contrast !== undefined) {
    out.contrast = copyContrast(options.contrast);
  }
  if (options.opacity !== undefined) out.opacity = options.opacity;
  if (options.keepAlpha !== undefined) out.keepAlpha = options.keepAlpha;
  if (options.name !== undefined) out.name = options.name;
  if (options.pastel !== undefined) out.pastel = options.pastel;
  if (options.role !== undefined) out.role = options.role;
  exportLinks(out, links, exportArg);
  return out;
}

/** The tokens a token links to: its `base`, and the `backdrop` under it. */
interface TokenLinks {
  base: GlazeColorToken | undefined;
  backdrop: GlazeColorToken | undefined;
}

/**
 * Write `base` and `backdrop` into a snapshot, each as its token's own
 * snapshot (a raw value as the token it was wrapped in).
 */
function exportLinks(
  out: GlazeColorOverridesExport | GlazeColorInputExport,
  links: TokenLinks,
  exportArg?: GlazeConfigOverride,
): void {
  if (links.base !== undefined) out.base = links.base.export(exportArg);
  if (links.backdrop !== undefined) {
    out.backdrop = links.backdrop.export(exportArg);
  }
}

/** The structured-input counterpart of `buildOverridesExport`. */
function buildStructuredInputExport(
  input: GlazeColorInput,
  links: TokenLinks,
  exportArg?: GlazeConfigOverride,
): GlazeColorInputExport {
  const out: GlazeColorInputExport = {
    hue: input.hue,
    saturation: input.saturation,
    tone: copyPair(input.tone),
  };
  if (input.saturationFactor !== undefined) {
    out.saturationFactor = input.saturationFactor;
  }
  if (input.darkHue !== undefined) out.darkHue = input.darkHue;
  if (input.darkSaturation !== undefined) {
    out.darkSaturation = input.darkSaturation;
  }
  if (input.darkSaturationFactor !== undefined) {
    out.darkSaturationFactor = input.darkSaturationFactor;
  }
  if (input.mode !== undefined) out.mode = input.mode;
  if (input.autoFlip !== undefined) out.autoFlip = input.autoFlip;
  if (input.opacity !== undefined) out.opacity = input.opacity;
  if (input.contrast !== undefined) out.contrast = copyContrast(input.contrast);
  if (input.name !== undefined) out.name = input.name;
  if (input.pastel !== undefined) out.pastel = input.pastel;
  if (input.role !== undefined) out.role = input.role;
  exportLinks(out, links, exportArg);
  return out;
}

/** A copy of a `[normal, highContrast]` pair, or the value itself. */
function copyPair<T>(value: HCPair<T>): HCPair<T> {
  return Array.isArray(value) ? ([...value] as HCPair<T>) : value;
}

/**
 * A copy of a `contrast` value, read by property access so a proxy (reactive
 * state) copies too. Other keys of a spec object are kept for the validator.
 */
function copyContrast(contrast: HCPair<ContrastSpec>): HCPair<ContrastSpec> {
  const copySpec = (spec: ContrastSpec): ContrastSpec => {
    if (typeof spec !== 'object' || spec === null) return spec;
    const out: Record<string, unknown> = { ...spec };
    for (const key of ['wcag', 'apca'] as const) {
      const value = (spec as Record<string, unknown>)[key];
      if (value !== undefined) out[key] = copyPair(value);
    }
    return out as ContrastSpec;
  };
  return Array.isArray(contrast)
    ? (contrast.map(copySpec) as HCPair<ContrastSpec>)
    : copySpec(contrast);
}

/** Every field of `GlazeColorInput` / `GlazeColorOverrides`. */
const TOKEN_OPTION_KEYS = [
  'hue',
  'saturation',
  'tone',
  'saturationFactor',
  'darkHue',
  'darkSaturation',
  'darkSaturationFactor',
  'mode',
  'autoFlip',
  'opacity',
  'keepAlpha',
  'contrast',
  'base',
  'backdrop',
  'name',
  'pastel',
  'role',
] as const;

/**
 * A detached copy of a token's input or overrides, each field read by property
 * access so a getter, an inherited field or a proxy copies like a plain one.
 * The pairs, `contrast` and a raw value `base` are copied too, so a caller
 * editing them later doesn't change the token (a token `base` is kept, as
 * tokens are immutable). Other keys (a value form's `from`) are left out.
 */
function copyTokenOptions<T extends GlazeColorOverrides | GlazeColorInput>(
  options: T,
): T {
  const source = options as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of TOKEN_OPTION_KEYS) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  const copy = out as T;
  if (copy.tone !== undefined) copy.tone = copyPair(copy.tone) as T['tone'];
  if (copy.contrast !== undefined) copy.contrast = copyContrast(copy.contrast);
  if (copy.base !== undefined && !isGlazeColorToken(copy.base)) {
    copy.base = copyColorValue(copy.base);
  }
  if (copy.backdrop !== undefined && !isGlazeColorToken(copy.backdrop)) {
    copy.backdrop = copyColorValue(copy.backdrop);
  }
  return copy;
}

/**
 * Discriminate a `GlazeColorTokenExport` from a raw `GlazeColorValue`.
 */
function isExportedToken(
  candidate: GlazeColorTokenExport | GlazeColorValue,
): candidate is GlazeColorTokenExport {
  return isColorTokenExport(candidate);
}

/** Restore `base` and `backdrop` from a snapshot: tokens, or raw values. */
function rehydrateLinks(
  out: GlazeColorOverrides | GlazeColorInput,
  data: GlazeColorOverridesExport | GlazeColorInputExport,
): void {
  for (const key of ['base', 'backdrop'] as const) {
    const link = data[key];
    if (link === undefined) continue;
    out[key] = isExportedToken(link) ? colorFromExport(link) : link;
  }
}

function rehydrateOverrides(
  data: GlazeColorOverridesExport,
): GlazeColorOverrides {
  const out: GlazeColorOverrides = {};
  if (data.hue !== undefined) out.hue = data.hue;
  if (data.saturation !== undefined) out.saturation = data.saturation;
  if (data.tone !== undefined) out.tone = data.tone;
  if (data.saturationFactor !== undefined) {
    out.saturationFactor = data.saturationFactor;
  }
  if (data.darkHue !== undefined) out.darkHue = data.darkHue;
  if (data.darkSaturation !== undefined) {
    out.darkSaturation = data.darkSaturation;
  }
  if (data.darkSaturationFactor !== undefined) {
    out.darkSaturationFactor = data.darkSaturationFactor;
  }
  if (data.mode !== undefined) out.mode = data.mode;
  if (data.autoFlip !== undefined) out.autoFlip = data.autoFlip;
  if (data.contrast !== undefined) out.contrast = data.contrast;
  if (data.opacity !== undefined) out.opacity = data.opacity;
  if (data.keepAlpha !== undefined) out.keepAlpha = data.keepAlpha;
  if (data.name !== undefined) out.name = data.name;
  if (data.pastel !== undefined) out.pastel = data.pastel;
  if (data.role !== undefined) out.role = data.role;
  rehydrateLinks(out, data);
  return out;
}

function rehydrateStructuredInput(
  data: GlazeColorInputExport,
): GlazeColorInput {
  const out: GlazeColorInput = {
    hue: data.hue,
    saturation: data.saturation,
    tone: data.tone,
  };
  if (data.saturationFactor !== undefined) {
    out.saturationFactor = data.saturationFactor;
  }
  if (data.darkHue !== undefined) out.darkHue = data.darkHue;
  if (data.darkSaturation !== undefined) {
    out.darkSaturation = data.darkSaturation;
  }
  if (data.darkSaturationFactor !== undefined) {
    out.darkSaturationFactor = data.darkSaturationFactor;
  }
  if (data.mode !== undefined) out.mode = data.mode;
  if (data.autoFlip !== undefined) out.autoFlip = data.autoFlip;
  if (data.opacity !== undefined) out.opacity = data.opacity;
  if (data.contrast !== undefined) out.contrast = data.contrast;
  if (data.name !== undefined) out.name = data.name;
  if (data.pastel !== undefined) out.pastel = data.pastel;
  if (data.role !== undefined) out.role = data.role;
  rehydrateLinks(out, data);
  return out;
}

/**
 * Rehydrate a token from its `.export()` snapshot. Recursively rebuilds
 * any base dependency. Inverse of `GlazeColorToken.export()`.
 *
 * The stored `config` field is the freeze from export time — passed as
 * the instance local override so the rehydrated token stays pinned
 * against later `glaze.configure()` calls.
 */
export function colorFromExport(data: GlazeColorTokenExport): GlazeColorToken {
  if (data === null || typeof data !== 'object') {
    throw new GlazeError(
      `glaze.colorFrom: expected an object from token.export(), got ${data === null ? 'null' : typeof data}.`,
    );
  }
  assertExportKind(data, 'color', 'glaze.colorFrom');
  assertExportVersion(data, 'glaze.colorFrom');
  if (data.form !== 'value' && data.form !== 'structured') {
    throw new GlazeError(
      `glaze.colorFrom: invalid "form" field — expected "value" or "structured" (got ${JSON.stringify((data as { form?: unknown }).form)}).`,
    );
  }
  if (data.input === undefined) {
    throw new GlazeError(
      `glaze.colorFrom: missing "input" field — expected the original ${data.form === 'value' ? 'GlazeColorValue' : 'GlazeColorInput'}.`,
    );
  }

  if (data.form === 'value') {
    const value = data.input as GlazeColorValue;
    const overrides = data.overrides
      ? rehydrateOverrides(data.overrides)
      : undefined;
    return createColorTokenFromValue(value, overrides, data.config);
  }

  const input = rehydrateStructuredInput(data.input as GlazeColorInputExport);
  return createColorToken(input, data.config);
}
