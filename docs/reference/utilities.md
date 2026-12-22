---
title: Utilities
description: Measure, composite and format single colors, solve one shadow, and the math functions Glaze exports for custom pipelines.
---

[Measure and format](#measure-and-format) is for app code. The rest is for tools built on Glaze's math.

**Scales.** Hue is 0–360. Saturation, lightness and stored tone are 0–1, except in `toTone()`, `fromTone()`, `toneFromY()` and `yFromTone()`, where tone is 0–100.

A **variant** is one scheme of a resolved color: `theme.resolve().get('text').dark` or `token.resolve().dark`.

## Measure and format

### `glaze.contrast(text, background)`

The contrast of two colors or variants, as the solver measures it:

```ts
glaze.contrast('#777777', '#ffffff'); // { wcag: 4.478…, apca: 71.11… }
glaze.contrast(text.resolve().dark, page.resolve().dark);
```

- `wcag` is 1–21. `apca` is a signed Lc, positive for dark text on a light background: compare `Math.abs(apca)` with `APCA_PRESETS`.
- Both colors are read as opaque. Paint a translucent one first, with `glaze.composite()`.
- To **make** a color readable, give it a [`base` and a `contrast`](./color-tokens.md#pairing-colors) instead.

### `glaze.composite(top, bottom)`

The opaque color you see when a translucent variant lies on another, mixed as browsers do it:

```ts
const fill = glaze.color({ from: '#ff000080', keepAlpha: true });
const page = glaze.color('#ffffff');
const painted = glaze.composite(fill.resolve().light, page.resolve().light);
glaze.format(painted, 'hex'); // '#ff7f7f'
```

Pass variants of the same scheme. The alpha of `bottom` is ignored.

### `glaze.format(variant, format?, pastel?)`

A variant as a string, with its alpha. `format` is any [color format](./output.md#color-formats), `'oklch'` by default. `pastel` is only for a hand-made variant without the flag.

```ts
glaze.format(token.resolve().light, 'hex'); // '#7a4dbf'
```

### `glaze.formatHdr(variant, hdrFormat?)`

A variant's [HDR value](./color-definitions.md#hdr-values-resolvedhdr) as `color(srgb …)`, or `color(srgb-linear …)` with `'srgb-linear'`. `undefined` when it has none.

### `glaze.shadow(input)` / `glaze.glow(input)`

One shadow or glow outside a theme, over one surface:

```ts
const shade = glaze.shadow({ bg: '#ffffff', intensity: 6 });
glaze.format(shade); // 'oklch(0 0 0 / 0.1009)'

const lift = glaze.glow({ bg: '#1e1e22', fg: '#3a3a44', intensity: 4 });
glaze.format(lift); // 'oklch(1 0 0 / 0.0336)'
```

`bg` and `fg` are [color values](./color-tokens.md#glazecolorvalue). `intensity` and `tuning` work [as in a theme](./color-definitions.md#shadowcolordef--glowcolordef). There are no schemes here: call it once for each surface.

### `hdrToSrgb(hdr)` / `hdrToLinearSrgb(hdr)`

The channels of `variant.hdr` as numbers, unclamped, for APIs such as WebGPU:

```ts
const glow = glaze.glow({ bg: '#fff', intensity: 12, tuning: { headroom: 1 } });
hdrToSrgb(glow.hdr); // [1.2332…, 1.2332…, 1.2332…]
hdrToLinearSrgb(glow.hdr); // [1.615…, 1.615…, 1.615…]
```

## OKHST tone utilities

| Export | Description |
| --- | --- |
| `toTone(l, eps?)`, `fromTone(t, eps?)` | OKHSL lightness ↔ tone |
| `toneFromY(y, eps?)`, `yFromTone(t, eps?)` | Luminance ↔ tone, unclamped |
| `okhstToOkhsl({ h, s, t })`, `okhslToOkhst({ h, s, l })` | Between the two color spaces |
| `variantToOkhsl(variant)` | A variant as `{ h, s, l }` |
| `REF_EPS` | `0.05`, the tone scale |
| `LIGHTING_EPS` | `0.02`, the scale shadow and glow steps are measured on |

[Tone and OKHST](https://glaze.tenphi.me/okhst/) has the formulas.

## Color math

`pastel` (default `false`) uses the chroma limit every hue can reach.

| Function | Returns |
| --- | --- |
| `okhslToSrgb(h, s, l, pastel?)` | sRGB, clamped to 0–1 |
| `okhslToLinearSrgb(h, s, l, pastel?)` | Linear sRGB, not clamped |
| `okhslToOklab(h, s, l, pastel?)`, `okhslToOklch(h, s, l, pastel?)` | OKLab, OKLCH |
| `oklabToOkhsl([L, a, b], pastel?)`, `srgbToOkhsl([r, g, b], pastel?)` | `[h, s, l]` |
| `hslToSrgb(h, s, l)` | sRGB from CSS HSL |
| `parseHex(hex)` | sRGB, or `null` when it is not a 3- or 6-digit hex |
| `parseHexAlpha(hex)` | `{ rgb, alpha? }`, also for 4 and 8 digits, or `null` |
| `srgbToHex([r, g, b])` | `'#rrggbb'` |
| `cuspLightness(h)` | The lightness where a hue is most vivid |
| `gamutClampedLuminance(linear)` | WCAG luminance as a browser paints it. The WCAG solver uses this one. |
| `relativeLuminanceFromLinearRgb(linear)` | WCAG luminance without clamping |
| `apcaLuminanceFromLinearRgb(linear)` | APCA luminance `Ys`. The APCA solver uses this one. |
| `contrastRatioFromLuminance(yA, yB)` | WCAG ratio |
| `apcaContrast(ysText, ysBackground)` | Signed APCA Lc |

### Format writers

| Function | Output |
| --- | --- |
| `formatOklch`, `formatRgb`, `formatHsl`, `formatOkhsl` `(h, s, l, pastel?)` | A string in that format |
| `formatOkhst(h, s, t, pastel?)` | `okhst(…)` |
| `formatSrgb([r, g, b])`, `formatSrgbLinear([r, g, b])` | `color(srgb …)`, `color(srgb-linear …)`, unclamped, from channels in that space |

They write no alpha. For a variant, `glaze.format()` is simpler.

## Contrast solver

What Glaze runs for a `contrast` floor, for tools that work outside a theme.

### Resolving a spec

| Function | Returns |
| --- | --- |
| `resolveContrastForMode(spec, isHighContrast, polarity?, outerExplicitHC?)` | `{ metric, target, polarity? }` for normal or high contrast, with the [automatic step](./contrast.md#high-contrast-escalation). `outerExplicitHC` says that `spec` is the second entry of a pair, which gets no step. |
| `resolveContrastForLevel(spec, level, polarity?)` | The same at a [contrast level](./contrast.md#manual-contrast-level). Takes a whole pair. |
| `resolveMinContrast(value)` | A WCAG number or preset as a ratio |
| `resolveApcaTarget(value)` | An APCA number or preset as an Lc |

`polarity` is `'fg'` (default) when the color is the text, `'bg'` when it is the background.

Constants: `APCA_PRESETS`, `APCA_HC_ENHANCEMENT` (15), `APCA_MAX_LC` (106).

### `findToneForContrast(options)`

The tone nearest to `preferredTone` that meets a floor. All tones are 0–1.

```ts
import { findToneForContrast, okhslToLinearSrgb, fromTone } from '@tenphi/glaze';

findToneForContrast({
  hue: 280,
  saturation: 0.6,
  preferredTone: 0.9,
  baseLinearRgb: okhslToLinearSrgb(280, 0.1, fromTone(97)),
  contrast: { metric: 'wcag', target: 4.5 },
});
// { tone: 0.4846…, contrast: 4.54…, met: true, branch: 'darker' }
```

| Option | Default | Description |
| --- | --- | --- |
| `hue`, `saturation`, `preferredTone` | | The color |
| `baseLinearRgb` | | The base, in linear sRGB |
| `contrast` | | `{ metric, target, polarity? }` |
| `initialDirection` | The side with more contrast | `'lighter'` or `'darker'`: where to look first |
| `flip` | `false` | Try the other side too. When both work, the nearer one wins. |
| `preferInitial` | `false` | With `flip`: stay on the first side when both work |
| `toneRange` | `[0, 1]` | Limits of the search |
| `pastel` | `false` | Use the pastel limit |
| `epsilon`, `maxIterations` | `1e-4`, `18` | Precision |

Returns `{ tone, contrast, met, branch, flipped? }`. When the floor is not met, `met` is `false` and `tone` is the end of the first side. `branch` is `'preferred'` when the preferred tone was good already. The search aims 1% (WCAG) or 0.5 Lc (APCA) past the target.

### `findValueForMixContrast(options)`

The same for the share of a mix. Takes `preferredValue`, `baseLinearRgb`, `contrast`, `luminanceAtValue(t)` (the luminance of your mix at `t`, in the metric's own scale) and optional `flip`, `epsilon` and `maxIterations`. Returns `{ value, contrast, met, flipped? }`.

## Role helpers

| Function | Returns |
| --- | --- |
| `normalizeRole(input)` | `'text'`, `'surface'` or `'border'` for a role or [alias](./color-definitions.md#roles), else `undefined` |
| `inferRoleFromName(name)` | The role of the last keyword in a name, else `undefined` |
| `roleToPolarity(role)` | `'bg'` for a surface, else `'fg'` |
| `oppositeRole(role)` | `'text'` for a surface, else `'surface'` |

## Export guards

For custom exporters:

| Function | Throws when |
| --- | --- |
| `assertNativeFormat(format, method)` | The format is `'okhsl'` or `'okhst'`, which CSS does not know |
| `assertAllPastel(resolved, { dark, highContrast })` | A color in those modes is not pastel |

## Measuring module

`@tenphi/glaze/harness/measure` is what the [`glaze` command](./cli.md) measures with. Import it to build your own tool, such as a token lookup for a design system. It is ESM only.

Every function that measures takes the Glaze module first. Pass the instance your themes come from.

```ts
import * as g from '@tenphi/glaze';
import { inspectTheme, missesOf } from '@tenphi/glaze/harness/measure';

const report = inspectTheme(g, theme, 'default');
missesOf([report]); // every missed floor, per scheme
```

| Export | Description |
| --- | --- |
| `inspectTheme(g, theme, name, format?)` | Every color in the four schemes, and its contrast on its `base` |
| `filterThemes(themes, { themes?, colors? })` | Only some themes, or colors whose name contains a part |
| `missesOf(themes)` | Every missed floor |
| `inspectColor(g, input, { base?, backdrop?, contrast?, format? })` | One color, as `glaze.color()` resolves it |
| `measurePair(g, text, background)` | `glaze.contrast()`, and the presets the pair passes |
| `parseColor(g, value)`, `formatVariant(g, variant, format?, pastel?)` | A color value to a variant, a variant to a string (hex by default) |
| `roleOf(g, name, defs, inferRole)` | The role a theme gives a color |
| `themesFromSnapshot(g, data, name?)`, `themesFromObject(value, name?)`, `kindOf(value)` | Read a theme or a palette, from a snapshot or live |
| `SCHEMES`, `WCAG_PRESETS`, `FORMATS` | Constants |

A translucent color, or a translucent base without a backdrop, is not measured: its scheme has `translucent: true`.
