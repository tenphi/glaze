---
title: Output formats
description: Every exporter, its options and exact output. Color formats, output modes, state aliases, splitHue and HDR values.
---

Themes and [palettes](./palette.md) have the same exporters. [Color tokens](./color-tokens.md#token-methods) have single-color versions.

| Method | Returns | For |
| --- | --- | --- |
| [`css()`](#cssoptions) | Declarations, one string per scheme | Plain CSS |
| [`tailwind()`](#tailwindoptions) | A stylesheet | Tailwind CSS v4 |
| [`tasty()`](#tastyoptions) | `{ '#name': { _: …, '<state>': … } }` | [Tasty](https://tasty.style) |
| [`tokens()`](#tokensoptions) | `{ light: { name: … }, dark: {…} }` | JavaScript, by scheme |
| [`json()`](#jsonoptions) | `{ name: { light: …, dark: … } }` | JavaScript, by color |
| [`dtcg()`](#dtcgoptions) | One design-token document per scheme | Figma, Style Dictionary, Tokens Studio |
| [`dtcgResolver()`](#dtcgresolveroptions) | One document for every scheme | Tools with DTCG resolvers |

The examples use this theme:

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze(280, 80);
theme.colors({
  surface: { tone: 97 },
  'surface-text': { base: 'surface', tone: '-52', contrast: 'AA' },
});
```

## Output modes

`modes` picks the schemes to write. Pass it to an exporter, or set it for all with `glaze.configure({ modes })`.

| Field | Default | Adds |
| --- | --- | --- |
| `dark` | `true` | `dark` |
| `highContrast` | `false` | `lightContrast`, and `darkContrast` with `dark` |
| `hdr` | `false` | [HDR values](#hdr-output) of glows |

- `light` is always there.
- **`css()` ignores `modes`**: it always returns all four strings.
- A **global** [`contrastLevel`](./contrast.md#manual-contrast-level) of `100` drops the high-contrast variants, which would be copies.

## Color formats

`format` applies to every exporter but the DTCG ones, which take `colorSpace`.

| `format` | Example | Notes |
| --- | --- | --- |
| `'oklch'` (default) | `oklch(0.97 0.0128 280)` | The only one for [`splitHue`](#hue-channel-splitting-splithue) |
| `'rgb'` | `rgb(243.08 244.36 253.89)` | Fractional channels, so rounding does not break a floor |
| `'hsl'` | `hsl(232.87 82.96% 97.45%)` | |
| `'hex'` | `#f3f4fe` | 8-bit. For tools that read only hex: D3, Vega, map and canvas libraries. Rounding can cost a floor a little. |
| `'okhsl'`, `'okhst'` | `okhst(280 80% 97.15%)` | Not CSS. Only for `tasty()`, any other exporter throws. |

A translucent color adds its alpha: `oklch(0 0 0 / 0.1869)`, `#0000002f`. Its alpha was solved for its own surface, so paint it there.

## `css(options?)`

```ts
theme.css().light;
// --surface-color: oklch(0.97 0.0128 280);
// --surface-text-color: oklch(0.5286 0.1912 280);
```

Returns `{ light, dark, lightContrast, darkContrast }`. You write the selectors around them.

| Option | Default | Description |
| --- | --- | --- |
| `format` | `'oklch'` | A native [format](#color-formats) |
| `suffix` | `'-color'` | Added to each name. `''` gives `--surface`. |
| `splitHue` | `false` | See [`splitHue`](#hue-channel-splitting-splithue) |
| `name` | `'theme'` | Name of the hue variable, with `splitHue` |
| `hdr` | Global `modes.hdr` | Adds `result.hdr`, see [HDR output](#hdr-output) |

## `tailwind(options?)`

```css
/* theme.tailwind({ modes: { highContrast: true } }) */
@theme {
  --color-surface: oklch(0.97 0.0128 280);
}
.dark {
  --color-surface: oklch(0.279 0.1015 280);
}
.high-contrast { /* … */ }
.dark.high-contrast { /* … */ }
```

| Option | Default | Description |
| --- | --- | --- |
| `darkSelector` | `'.dark'` | A selector or an at-rule, such as `'@media (prefers-color-scheme: dark)'` |
| `highContrastSelector` | `'.high-contrast'` | The same for high contrast. The two are combined for dark high contrast. |
| `hdrSelector` | `'@media (dynamic-range: high)'` | With `modes.hdr` |
| `namespace` | `'color-'` | `--<namespace><name>` |
| `format`, `modes` | | As above |

An at-rule wraps the other selector, or `:root` when there is none.

## `tasty(options?)`

```ts
theme.tasty()['#surface'];
// {
//   _: 'oklch(0.97 0.0128 280)',
//   '@media(prefers-color-scheme: dark)': 'oklch(0.279 0.1015 280)',
// }
```

| Option | Default | Description |
| --- | --- | --- |
| `states` | See below | State aliases, merged over the global ones |
| `format` | `'oklch'` | Any [format](#color-formats) |
| `modes` | | See [Output modes](#output-modes) |
| `splitHue`, `name` | | As in `css()`, as `$<name>-hue` tokens |

Needs Tasty 2.7 or later. In Tasty 3, a color that overrides a base style [needs the `''` key](../migration.md#36--_-for-the-default-state-in-tasty).

### State aliases

| Variant | Key | Default |
| --- | --- | --- |
| `light` | `_` | |
| `dark` | `states.dark` | `@media(prefers-color-scheme: dark)` |
| `lightContrast` | `states.highContrast` | `@media(prefers-contrast: more)` |
| `darkContrast` | Both, joined with `&` | |
| HDR of a variant | Its key and `states.hdr` | `@media(dynamic-range: high)` |

To follow a class or an attribute instead, register an alias such as `@dark` in Tasty and name it here:

```ts
glaze.configure({ states: { dark: '@dark', highContrast: '@hc' } });
```

Tasty gives later keys priority, so keep the order.

## `tokens(options?)`

```ts
theme.tokens({ format: 'hex' });
// { light: { surface: '#f3f4fe', … }, dark: { surface: '#211e58', … } }
```

Options: `format` (native ones) and `modes`.

## `json(options?)`

```ts
theme.json({ format: 'hex' });
// { surface: { light: '#f3f4fe', dark: '#211e58' }, … }
```

The options of `tokens()`. These are resolved colors. To save a theme and restore it, use [`theme.export()`](./theme.md#themeexportoverride). A palette's `json()` groups by theme name.

## `dtcg(options?)`

W3C [Design Tokens](https://www.designtokens.org/) (2025.10), one document per scheme. Write each to its own `.tokens.json` file.

```ts
theme.dtcg().light.surface;
// {
//   $type: 'color',
//   $value: {
//     colorSpace: 'srgb',
//     components: [0.953256, 0.958291, 0.995646],
//     hex: '#f3f4fe',
//   },
// }
```

| Option | Default | Description |
| --- | --- | --- |
| `colorSpace` | `'srgb'` | `'srgb'` with a `hex`, read by every tool, or `'oklch'` without one |
| `modes` | | See [Output modes](#output-modes) |

A translucent color has an `alpha` in its `$value`.

## `dtcgResolver(options?)`

Every scheme in one DTCG Resolver document. The light colors are the base set, and each other scheme is a context of one `scheme` modifier:

```ts
theme.dtcgResolver();
// {
//   version: '2025.10',
//   sets: { base: { sources: [{ surface: {…}, … }] } },
//   modifiers: {
//     scheme: { default: 'light', contexts: { light: [], dark: [{…}] } },
//   },
//   resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/scheme' }],
// }
```

| Option | Default | Description |
| --- | --- | --- |
| `colorSpace`, `modes` | | As in `dtcg()` |
| `setName` | `'base'` | Name of the set |
| `modifierName` | `'scheme'` | Name of the modifier |
| `contextNames` | The variant names | Such as `{ dark: 'night' }` |
| `version` | `'2025.10'` | The document's version |

It is one modifier because dark high contrast is solved on its own. Two modifiers, one for dark and one for contrast, would give wrong colors for the combination.

## Hue channel splitting (`splitHue`)

Writes the hue as a variable of its own, so a page can change the hue of a whole theme without Glaze:

```ts
const theme = glaze(240, 18, { pastel: true });
theme.colors({ surface: { tone: 97 }, accent: { tone: 52, hue: '+20' } });

theme.css({ splitHue: true, name: 'brand' }).light;
// --brand-hue: 240;
// --accent-hue: calc(var(--brand-hue) + 20);
// --surface-color: oklch(0.97 0.0025 var(--brand-hue));
// --accent-color: oklch(0.5961 0.0182 var(--accent-hue));
```

- **Works in** `css()` and `tasty()` of themes and palettes, and in `token.css()`.
- **Needs** `format: 'oklch'`, and `pastel` for every color: only pastel chroma stays inside sRGB at every hue. Otherwise it throws.
- **Contrast** holds closely, not exactly, after the hue changes. Solve again when a floor must be exact.

How each color refers to the hue:

| Color | Reference |
| --- | --- |
| No hue of its own | The theme's variable |
| `hue: '+20'` | Its own variable, computed from the theme's |
| `hue: 23`, or `from` | Its own variable with a fixed hue |
| `mode: 'static'` in a theme with a dark hue | Its own variable with a fixed hue |
| Shadow, glow, mix, or gray in light | None: the full color |

When dark uses another hue, the `dark` and `darkContrast` strings declare the whole set of hue variables again.

**Names.** Hue variables and value properties share one namespace. When two would get the same name, such as a `brand` color with its own hue next to `name: 'brand'`, or `suffix: '-hue'`, the export throws and says what to rename.

`HuePlan`, `HueDeclaration` and `ChannelCtx` are exported for custom exporters.

## HDR output

A glow with a [`headroom`](./color-definitions.md#hdr-values-resolvedhdr) can go above white. Exporters write that value only when asked, with `modes: { hdr: true }` (`css({ hdr: true })`). The SDR output stays the same.

| Method | Where the HDR value goes |
| --- | --- |
| `css()` | `result.hdr`, with the same four strings |
| `tailwind()` | Blocks under `hdrSelector`, after all the others |
| `tasty()` | A state key after the variant's own |
| `tokens()` | `lightHdr`, `darkHdr`, … maps |
| `json()` | `lightHdr`, `darkHdr`, … keys |
| `dtcg()`, `dtcgResolver()` | `$extensions['me.tenphi.glaze'].hdr` |

- **The value is always `color(srgb R G B)`** with channels above 1, whatever the `format`. `oklch()` and `rgb()` stop at white.
- **`css()`, `tailwind()` and `tokens()` list the same colors in every scheme.** A scheme without an HDR value repeats the SDR one, so a light glow cannot leak into dark. Put the HDR blocks after the SDR ones.
- **The CSS forms are experimental.** No browser paints CSS colors above white yet. Native apps and WebGPU can use the data exports today: see [HDR glows](https://glaze.tenphi.me/hdr/).

### DTCG `$extensions`

`$value` stays SDR. The extension holds:

| Field | Description |
| --- | --- |
| `base` | The opaque SDR color, as an sRGB `$value` |
| `exposure` | Stops above it |
| `value` | The result: `{ colorSpace: 'srgb', components }`, with components above 1 |
| `tone` | Its tone, above 100 when it is brighter than white. This is the ordinary tone, not the lighting tone a step is measured in. |
