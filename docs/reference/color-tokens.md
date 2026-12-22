---
title: Color tokens
description: glaze.color() turns one color into an adaptive token without a theme. Input forms, pairing with a background, translucent bases, methods and snapshots.
---

`glaze.color()` makes one adaptive color without a theme. It resolves the same four variants and has the same exporters. Use it for colors known only at runtime, such as one a user picks. For a set of related colors, use a [theme](./theme.md).

```ts
import { glaze } from '@tenphi/glaze';

const brand = glaze.color('#26fcb2');
brand.json(); // { light: 'oklch(0.8789 0.1857 162.47)', dark: 'oklch(0.3446 0.066 162.47)' }

const text = glaze.color({ from: '#26fcb2', base: '#ffffff', contrast: 'AA' });
```

## `glaze.color(input, config?)`

| Input | Example |
| --- | --- |
| A [color value](#glazecolorvalue) | `'#26fcb2'`, `{ h: 152, s: 0.95, l: 0.74 }` |
| A value with [options](#glazecoloroverrides) | `{ from: '#26fcb2', base: '#fff', contrast: 'AA' }` |
| [Structured](#glazecolorinput) | `{ hue: 152, saturation: 95, tone: 74 }` (saturation and tone 0–100) |

- **A value keeps its exact color in light** and adapts in dark and high contrast. Pass `lightTone` in the config to change that. The structured form uses the global tone window, like a theme color.
- **`mode` is `'auto'`**: the color inverts in dark. Use `'fixed'` for a fill that should stay as it is.
- **`config`** is a [`GlazeConfigOverride`](./configuration.md#glazeconfigoverride), copied at creation. Fields you leave out follow the live global config.

## `GlazeColorValue`

Accepted by `glaze.color()`, by [`from`](./color-definitions.md#from) in a theme, by `base` and `backdrop`, and by `glaze.contrast()`, `glaze.composite()`, `glaze.shadow()` and `glaze.glow()`.

| Form | Example |
| --- | --- |
| Hex, 3, 4, 6 or 8 digits | `'#26fcb2'`, `'#abc'` |
| `rgb()`, `rgba()` | `'rgb(38 252 178)'`, `'rgba(38, 252, 178, 0.8)'` |
| `hsl()`, `hsla()` | `'hsl(152 97% 57%)'` |
| `oklch()` | `'oklch(0.85 0.18 152)'` |
| `okhsl()`, `okhst()` | `'okhsl(152 95% 74%)'`, `'okhst(152 95% 70%)'` |
| RGB object | `{ r: 38, g: 252, b: 178 }`, 0–255 |
| OKLCH, OKHSL, OKHST objects | `{ l: 0.85, c: 0.18, h: 152 }`, `{ h: 152, s: 0.95, l: 0.74 }`, `{ h: 152, s: 0.95, t: 0.7 }`, 0–1 |

- **Alpha is dropped with a warning**, unless a token sets [`keepAlpha`](#keeping-a-colors-alpha).
- **Saturation and lightness** in `hsl()`, `okhsl()` and `okhst()` are percentages, or fractions from 0 to 1. A bare `hsl(120 50 50)` is out of range and becomes white.
- **Out-of-range components of a string are clamped**, as in CSS. An object throws instead, which catches 0–100 values passed where 0–1 is expected.
- **Hues** take `deg`, `turn`, `rad` and `grad`. `none` is 0.
- **Not supported**: named colors, relative color syntax, `[r, g, b]` arrays.

### `glaze.isColor(value)`

Whether `glaze.color()` accepts the value. It never throws or warns, so use it to check user input:

```ts
glaze.isColor('#7a4dbf'); // true
glaze.isColor('red'); // false
```

## `GlazeColorOverrides`

The options next to `from`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `base` | token or color value | | The color it is placed and measured against. See [Pairing colors](#pairing-colors). |
| `contrast` | `HCPair<ContrastSpec>` | | Floor against `base`, or against the token's own input color when there is no `base`. |
| `backdrop` | token or color value | | What is under a translucent `base`. See [Translucent bases](#translucent-bases). |
| `keepAlpha` | `boolean` | `false` | Keep the alpha of `from`. See [Keeping a color's alpha](#keeping-a-colors-alpha). |
| `tone` | `HCPair<ToneValue>` | The value's | Absolute, `'max'` / `'min'`, or a step from `base` (from the value itself without one). |
| `hue` | `number \| '+N' \| '-N'` | The value's | Relative to the value's own hue, not to the base's. |
| `saturation` | `number` | The value's | 0–100. |
| `saturationFactor` | `number` | `1` | Multiplies the saturation, 0–1. |
| `darkHue`, `darkSaturation`, `darkSaturationFactor` | | The light ones | The same for the dark variants. A dark saturation you write is not reduced by `darkDesaturation`. |
| `opacity` | `number` | `1` | A fixed alpha. Wins over `keepAlpha`. |
| `role` | `RoleInput` | `'text'` | See [Roles on tokens](#roles-on-tokens). |
| `mode`, `autoFlip`, `pastel` | | | As on a [theme color](./color-definitions.md#regularcolordef). |
| `name` | `string` | | A label for warnings and errors. It changes nothing else. |

### Keeping a color's alpha

```ts
const picked = glaze.color({ from: '#7a4dbf80', keepAlpha: true });
glaze.format(picked.resolve().light, 'hex'); // '#7a4dbf80'
```

The alpha becomes the token's `opacity` in every variant and output. A fully opaque alpha adds none.

## `GlazeColorInput`

The structured form: `hue` (0–360), `saturation` (0–100) and `tone` (0–100, `'max'` or `'min'`) are required; a tone delta is not accepted. The other fields are the options above, without `from` and `keepAlpha`. Values out of range throw.

## Pairing colors

`base` ties a token to a background, so its floor holds in every scheme:

```ts
const bg = glaze.color('#1a1a2e');
const text = glaze.color({ from: '#ffffff', base: bg, contrast: 'AA' });
// light: #ffffff on #1a1a2e, dark: #222222 on #dadbec
```

- **The base is read as it is painted** in each scheme, under its own config. A plain value is wrapped with `glaze.color(value)`.
- **A tone delta steps from the base**, and mirrors in dark, as [in a theme](./color-definitions.md#deltas-in-dark).
- **Chains work**: a token can be the base of the next one.
- **A floor that cannot be met** stops at black or white and warns. Set `name` to recognize the warning.

### Translucent bases

A translucent fill shows what is under it, so contrast has to be solved on the mixed color. Pass the fill with its alpha, and the surface as `backdrop`:

```ts
const fill = glaze.color({ from: 'rgb(220 38 38 / 0.3)', keepAlpha: true });
const cellText = glaze.color({
  from: '#ffffff',
  base: fill,
  backdrop: '#ffffff',
  contrast: 'AA',
});
// light: the cell paints #f5bebe, so the text becomes #565656 (4.55:1)
```

Without a `backdrop`, Glaze reads the fill as opaque. A plain string as `base` loses its alpha: pass a token with `keepAlpha`. The backdrop's own alpha is ignored, and `backdrop` without `base` throws. To get the painted color itself, use [`glaze.composite()`](./utilities.md#glazecompositetop-bottom).

### Roles on tokens

For APCA, a token is the text and its base is the background. Set `role: 'surface'` for a fill whose text is the `base`. A token does not read its role from `name`.

## Token methods

| Method | Returns |
| --- | --- |
| `token.resolve()` | The four variants, as [`ResolvedColor`](./theme.md#themeresolve) |
| `token.css({ name })` | Declarations per scheme: `--brand-color: …;`. Always all four |
| `token.json()` | `{ light, dark, lightContrast?, darkContrast? }` |
| `token.tasty()`, `token.token()` | A Tasty state map: `{ '': …, '<dark state>': … }` |
| `token.tailwind({ name })` | An `@theme` block for `--color-<name>`, with overrides |
| `token.dtcg()`, `token.dtcgResolver({ name })` | Design tokens |
| `token.export(override?)` | A snapshot |

They take the options of the [theme exporters](./output.md) (`format`, `modes`, `states`, `colorSpace`, `suffix`, `splitHue`, selectors). `name` is required where it is shown. A token never has an HDR value.

## `token.export(override?)` / `glaze.colorFrom(data)`

```ts
const data = text.export(); // { kind: 'color', version: 2, form, input, overrides, config }
const restored = glaze.colorFrom(JSON.parse(JSON.stringify(data)));
```

The snapshot holds the input, the options (a `base` and a `backdrop` as snapshots of their own) and the config in effect. The same fields are frozen as in [`theme.export()`](./theme.md#themeexportoverride). `colorFrom()` throws on data of [another kind or a newer version](./index.md#kind-and-version).
