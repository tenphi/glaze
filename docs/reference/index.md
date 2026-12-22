---
title: API reference
description: Every public export of @tenphi/glaze and the page that documents it, the number scales the API uses, and how authoring snapshots are versioned.
---

Look up exact fields, defaults and rules here. To learn how the pieces work together, read [Designing a palette](https://glaze.tenphi.me/methodology/) or the concept pages on the site.

```ts
import { glaze } from '@tenphi/glaze';
import type { GlazeTheme, ColorMap } from '@tenphi/glaze';
```

The package ships ESM and CommonJS with type declarations, and has no runtime dependencies.

| Page | Covers |
| --- | --- |
| [Themes](./theme.md) | `glaze()`, theme methods, `extend`, `resolve`, `export` |
| [Color definitions](./color-definitions.md) | Every field of regular, shadow, glow and mix colors |
| [Contrast and high contrast](./contrast.md) | Contrast floors, presets, high-contrast pairs, the contrast level |
| [Color tokens](./color-tokens.md) | `glaze.color()`: one color without a theme |
| [Palettes](./palette.md) | `glaze.palette()`: several themes in one export |
| [Output formats](./output.md) | Every exporter and its options, color formats, `splitHue`, HDR |
| [Configuration](./configuration.md) | `glaze.configure()`, tone windows, validation, warnings |
| [Command line](./cli.md) | `glaze inspect`, `color`, `contrast` and `audit` |
| [Utilities](./utilities.md) | Measuring, compositing, formatting, color math, the solver |

## `glaze` and its statics

| Member | Returns | Documented in |
| --- | --- | --- |
| `glaze(hue, saturation?, config?)`, `glaze(seed, config?)` | `GlazeTheme` | [Themes](./theme.md#creating-a-theme) |
| `glaze.fromHex(hex)`, `glaze.fromRgb(r, g, b)` | `GlazeTheme` | [Themes](./theme.md#glazefromhexhex--glazefromrgbr-g-b) |
| `glaze.themeFrom(data)`, alias `glaze.from(data)` | `GlazeTheme` | [Themes](./theme.md#glazethemefromdata) |
| `glaze.palette(themes, options?)` | `GlazePalette` | [Palettes](./palette.md#glazepalettethemes-options) |
| `glaze.paletteFrom(data)` | `GlazePalette` | [Palettes](./palette.md#paletteexportoverride--glazepalettefromdata) |
| `glaze.color(input, config?)` | `GlazeColorToken` | [Color tokens](./color-tokens.md#glazecolorinput-config) |
| `glaze.colorFrom(data)` | `GlazeColorToken` | [Color tokens](./color-tokens.md#tokenexportoverride--glazecolorfromdata) |
| `glaze.isColor(value)` | `boolean` | [Color tokens](./color-tokens.md#glazeiscolorvalue) |
| `glaze.contrast(text, background)` | `GlazeContrastResult` | [Utilities](./utilities.md#glazecontrasttext-background) |
| `glaze.composite(top, bottom)` | `ResolvedColorVariant` | [Utilities](./utilities.md#glazecompositetop-bottom) |
| `glaze.format(variant, format?, pastel?)` | `string` | [Utilities](./utilities.md#glazeformatvariant-format-pastel) |
| `glaze.formatHdr(variant, hdrFormat?)` | `string \| undefined` | [Utilities](./utilities.md#glazeformathdrvariant-hdrformat) |
| `glaze.shadow(input)`, `glaze.glow(input)` | `ResolvedColorVariant` | [Utilities](./utilities.md#glazeshadowinput--glazeglowinput) |
| `glaze.configure(config)`, `glaze.getConfig()`, `glaze.resetConfig()` | | [Configuration](./configuration.md#global-config) |
| `glaze.isThemeExport(data)`, `glaze.isColorTokenExport(data)`, `glaze.isPaletteExport(data)` | `boolean` | [Authoring snapshots](#authoring-snapshots-and-versioning) |

## Named exports

Next to `glaze`, the package exports `GlazeError` ([every error Glaze throws](./configuration.md#glazeerror)), `GLAZE_EXPORT_VERSION`, the three snapshot guards, and lower-level building blocks:

| Exports | Documented in |
| --- | --- |
| `findToneForContrast`, `findValueForMixContrast`, `resolveMinContrast`, `resolveContrastForMode`, `resolveContrastForLevel`, `resolveApcaTarget`, `apcaContrast`, `APCA_PRESETS`, `APCA_HC_ENHANCEMENT`, `APCA_MAX_LC` | [Contrast solver](./utilities.md#contrast-solver) |
| `toTone`, `fromTone`, `toneFromY`, `yFromTone`, `okhstToOkhsl`, `okhslToOkhst`, `variantToOkhsl`, `REF_EPS`, `LIGHTING_EPS` | [Tone utilities](./utilities.md#okhst-tone-utilities) |
| `okhslToLinearSrgb`, `okhslToSrgb`, `okhslToOklab`, `oklabToOkhsl`, `srgbToOkhsl`, `hslToSrgb`, `okhslToOklch`, `cuspLightness`, `parseHex`, `parseHexAlpha`, `srgbToHex`, `relativeLuminanceFromLinearRgb`, `contrastRatioFromLuminance`, `gamutClampedLuminance`, `apcaLuminanceFromLinearRgb` | [Color math](./utilities.md#color-math) |
| `formatOkhsl`, `formatOkhst`, `formatRgb`, `formatHsl`, `formatOklch`, `formatSrgb`, `formatSrgbLinear` | [Format writers](./utilities.md#format-writers) |
| `hdrToSrgb`, `hdrToLinearSrgb` | [HDR channels](./utilities.md#hdrtosrgbhdr--hdrtolinearsrgbhdr) |
| `normalizeRole`, `inferRoleFromName`, `roleToPolarity`, `oppositeRole` | [Role helpers](./utilities.md#role-helpers) |
| `assertNativeFormat`, `assertAllPastel` | [Export guards](./utilities.md#export-guards) |

`@tenphi/glaze/harness/measure` is a separate entry: the [measuring module](./utilities.md#measuring-module) behind the command line.

Every type in these pages is exported too, so `import type { ShadowColorDef } from '@tenphi/glaze'` works for any name you see.

## Conventions

### Scales

| Value | Scale |
| --- | --- |
| Hue | 0–360 degrees everywhere |
| Seed saturation: `glaze(hue, saturation)`, `darkSaturation` of a seed, `saturation` of `glaze.color()` | 0–100 |
| Saturation of a color in a theme | 0–1, a share of the seed |
| `tone`, tone deltas, shadow and glow `intensity`, mix `value`, `contrastLevel` | 0–100 |
| Tone window ends (`lightTone`, `darkTone`) | 0–100 OKHSL **lightness**, not tone |
| `opacity`, `darkDesaturation`, `tint`, `reach`, `hueBleed` | 0–1 |
| Resolved variant `{ h, s, t, alpha }`, `okhsl` and `okhst` value objects, converters, format writers | `h` 0–360, the rest 0–1 |
| `{ r, g, b }`, `glaze.fromRgb()` | 0–255 |
| `{ l, c, h }` (OKLCH) | `l` and `c` 0–1, `h` in degrees |
| `headroom` | Stops above SDR white, 0–2. Each stop doubles the luminance |
| HDR channels | Unclamped sRGB: `1` is SDR white, one stop above it is `1.3533` (`2` in linear sRGB) |

### Scheme variant names

Every color resolves to four variants: `light`, `dark`, `lightContrast` and `darkContrast`. These names are the keys in `resolve()`, `tokens()`, `json()`, `css()` and `dtcg()`.

### High-contrast pairs

```ts
type HCPair<T> = T | [T, T]; // [normal, high contrast]
```

`tone`, `contrast`, shadow and glow `intensity`, and mix `value` take a pair. The first entry is for `light` and `dark`, the second for `lightContrast` and `darkContrast`. See [Contrast and high contrast](./contrast.md).

## Authoring snapshots and versioning

`export()` saves the **definitions** and a frozen config as JSON, not the resolved colors:

| Save | Restore | `kind` |
| --- | --- | --- |
| [`theme.export()`](./theme.md#themeexportoverride) | [`glaze.themeFrom()`](./theme.md#glazethemefromdata) | `'theme'` |
| [`token.export()`](./color-tokens.md#tokenexportoverride--glazecolorfromdata) | `glaze.colorFrom()` | `'color'` |
| [`palette.export()`](./palette.md#paletteexportoverride--glazepalettefromdata) | `glaze.paletteFrom()` | `'palette'` |

Exporter output (`tokens()`, `css()`, `json()`, …) cannot be restored.

### `kind` and `version`

A snapshot carries its `kind` and `version: 2` (`GLAZE_EXPORT_VERSION`). The restore functions check them:

- **Both are optional**, so a hand-written snapshot without them is accepted.
- **A wrong `kind`, or a `version` newer than the library supports, throws.**
- **A `version: 1` snapshot (Glaze 1.1–2) with shadows throws**, because Glaze 3 changed what shadow `intensity`, `fg` and tuning mean. Without shadows it restores as before. A theme inside a palette snapshot uses the palette's `version` when it has none.
- **A snapshot without `version` is not checked for old shadows.** Re-author them first, as in [3.0 — shadows and glows](https://glaze.tenphi.me/migration/#30--shadows-and-glows).

### Type guards

`isThemeExport`, `isColorTokenExport` and `isPaletteExport` tell parsed JSON apart. They look at `kind`, or at the shape when there is none. They do not check `version` or the color definitions.

```ts
const data: unknown = JSON.parse(saved);

if (glaze.isPaletteExport(data)) glaze.paletteFrom(data);
else if (glaze.isThemeExport(data)) glaze.themeFrom(data);
else if (glaze.isColorTokenExport(data)) glaze.colorFrom(data);
```
