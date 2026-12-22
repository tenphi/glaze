---
title: Color definitions
description: Every field of regular, shadow, glow and mix colors, and the exact rules for tones, dark mode, literal colors, roles and HDR.
---

`theme.colors(defs)` takes a map of names to definitions. The `type` field picks the shape:

| `type` | Shape | Produces | Refers to |
| --- | --- | --- | --- |
| omitted | [`RegularColorDef`](#regularcolordef) | A color placed by tone | `base` |
| `'shadow'`, `'glow'` | [`ShadowColorDef` / `GlowColorDef`](#shadowcolordef--glowcolordef) | A translucent overlay that darkens or lightens by an exact step | `bg`, `fg` |
| `'mix'` | [`MixColorDef`](#mixcolordef) | A blend of two colors | `base`, `target` |

- A reference names another color of the **same theme**. A missing name or a cycle throws at the first resolve.
- Definitions can come in any order.
- Nothing can refer to a shadow or a glow.

[Validation](./configuration.md#validation) and [Warnings](./configuration.md#warnings) list what Glaze checks.

## `RegularColorDef`

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `HCPair<ToneValue>` | The tone of `from`, else of `base` | `0`–`100`; a delta from the base, `'+N'` / `'-N'`; or `'max'` / `'min'`. See [Tone values](#tone-values). |
| `base` | `string` | | The color this one is placed and measured against. |
| `contrast` | `HCPair<ContrastSpec>` | | Minimum contrast against `base`, such as `'AA'`, `4.5` or `{ apca: 'content' }`. Needs `base`. See [Contrast](./contrast.md#contrastspec). |
| `saturation` | `number` | `1` | Share (0–1) of the seed's saturation. |
| `hue` | `number \| '+N' \| '-N'` | The seed's hue | Absolute, or relative to the **seed's** hue (never to the base's). |
| `mode` | `'auto' \| 'fixed' \| 'static'` | `'auto'` | How the color changes in dark. See [`mode`](#mode). |
| `from` | `GlazeColorValue` | | An exact color to start from. See [`from`](#from). |
| `darkHue` | `number \| '+N' \| '-N'` | `hue` | Hue in the two dark variants. See [Dark seed](#dark-seed-darkhue--darksaturation). |
| `darkSaturation` | `number` | `saturation` | Share (0–1) of the dark seed's saturation, used as it is. |
| `opacity` | `number` | `1` | A fixed alpha. See [`opacity`](#opacity). |
| `autoFlip` | `boolean` | The config's (`true`) | Go to the other side of the base when a delta or floor does not fit. See [`autoFlip`](#autoflip). |
| `role` | `RoleInput` | Inferred | Which side is the text, for APCA. See [Roles](#roles). |
| `pastel` | `boolean` | The theme's (`false`) | Limit chroma to what every hue can reach. See [`pastel`](#per-color-pastel). |
| `inherit` | `boolean` | `true` | Whether `extend()` copies the color. See [`inherit`](#inherit). |

Every regular color needs an absolute `tone`, a `from` or a `base`.

```ts
theme.colors({
  surface: { tone: 97, saturation: 0.1 },
  'surface-text': { base: 'surface', tone: '-52', contrast: 'AA' },
  border: { base: 'surface', tone: ['-8', '-16'] },
  accent: { tone: 52, mode: 'fixed' },
  brand: { from: '#2f5bff', base: 'surface', contrast: 3 },
});
```

### Tone values

Tone is a 0–100 lightness scale on which equal steps give equal WCAG contrast between grays. Chromatic colors can drift a little.

| Form | Meaning |
| --- | --- |
| `45` | Absolute. With a `base`, it still sets the tone; the base is only used for `contrast`. |
| `'-52'`, `'+4'` | A step from the base's tone. Needs `base`. |
| `'max'`, `'min'` | The light or dark end of the scheme. |
| `['-7', '-20']` | `[normal, high contrast]`. The two entries can take different forms. |

A `base` without a `tone` takes the base's tone.

#### Deltas in dark

In light, a step is exact. In dark it depends on the color's `mode`:

- **`auto`** mirrors: text 52 tones darker than a light surface becomes text lighter than a dark one. The dark scale is a little narrower, so a step is about **0.87×** as large at the default window (`'-10'` becomes +8.7). In dark high contrast it is exact.
- **`fixed`** and **`static`** apply the step to the base's tone as it is, sign included.

An `auto` step in dark is mirrored around the base's **anchor**:

| Base | Anchor |
| --- | --- |
| `auto`, placed by a tone | Its authored tone |
| `auto`, placed by a delta | Its base's anchor plus the delta |
| Any other: `fixed`, `static`, placed by a floor, by `'max'` / `'min'` on a base, or a mix | Its own dark tone, read back through the dark window |

So a dependent always sits on the right side of its base, wherever the base ends up. Near the ends of the scale the dark step can come out shorter: it stops at the window's edge, or at the base when a floor pushed the base past the window. Add a `contrast` floor when a step must survive there.

#### Extremes

- **Without a `base`**, `'max'` acts like tone `100` and `'min'` like `0`: `auto` swaps them in dark, `fixed` and `static` do not.
- **With a `base`**, the color keeps the contrast the light scheme gives the pair, and may leave the dark window to do so.

### `mode`

| Mode | In dark | For |
| --- | --- | --- |
| `'auto'` | The tone is inverted, then fitted to the dark window | Surfaces, text, borders, links |
| `'fixed'` | Fitted to the dark window, not inverted | Buttons and other brand fills, with their labels |
| `'static'` | The same color in every scheme | Scrims, colors that must never change |

High-contrast variants use the full scale instead of a window. [Scheme mapping](./configuration.md#scheme-mapping) has the formulas.

### `from`

Starts from an exact color: hex, `rgb()`, `hsl()`, `okhsl()`, `okhst()`, `oklch()` or a [value object](./color-tokens.md#glazecolorvalue). It sets the hue, the tone and an **absolute** saturation, which can go above the seed's.

- **Light, normal contrast shows the exact value.** Dark and high contrast adapt it. Add `mode: 'static'` to keep it everywhere.
- **A `contrast` floor still wins.** The value moves only when it misses the floor, and only as far as the floor.
- **Other fields replace parts of it.** `tone` and an absolute `hue` replace the value's. A relative `hue` counts from the seed. `saturation` goes back to a share of the seed.
- **In dark**, `darkDesaturation` reduces the value's own saturation, even when the theme has a dark seed, unless the color sets `saturation` or `darkSaturation`.
- **`base` is optional.** Without one the color stands alone.

### Dark seed (`darkHue` / `darkSaturation`)

By default dark keeps the hue and reduces the saturation by `darkDesaturation` (10%). Set these on the seed, on a color, or both, to choose the dark values yourself:

```ts
const theme = glaze({ hue: 280, saturation: 80, darkHue: 268, darkSaturation: 65 });

theme.colors({
  surface: { tone: 97 },
  accent: { tone: 55, hue: '+20', darkHue: '+35' },
});
```

- They apply to `dark` and `darkContrast`.
- The seed's `darkSaturation` is 0–100, a color's is a share of it (0–1).
- A relative `darkHue`, and a relative `hue` without a `darkHue`, count from the **dark** seed's hue. An absolute `hue` stays the same in dark.
- Any dark saturation you write turns off `darkDesaturation` for it.
- `static` colors ignore both. Shadows, glows and mixes follow the colors they refer to.

### `autoFlip`

- **A delta that leaves 0–100** is mirrored to the other side of the base, when it fits there. Otherwise it stops at the end of the scale. The light variant decides the side, and dark mirrors it.
- **A floor that cannot be met on one side** is tried on the other.

Set `autoFlip: false` to stay on the side you wrote. Mixes use the theme's setting.

### `opacity`

A fixed alpha that ends up in the output: `oklch(0 0 0 / 0.5)`. It is ignored by contrast solving, so `opacity` together with `contrast` warns. For an opacity solved against what it covers, use a [shadow or glow](#shadowcolordef--glowcolordef), or a [transparent mix](#mixcolordef) with a floor.

### Per-color `pastel`

Hues reach different chroma: a full-saturation yellow is far more vivid than a blue of the same tone. `pastel: true` limits a color to the chroma **every** hue can reach at that tone.

- It applies while solving and in the output, and it is kept on the variant as `variant.pastel`.
- A pastel mix caps a vivid base or target at that limit. A standard mix shows a pastel one exactly.
- [`splitHue`](./output.md#hue-channel-splitting-splithue) needs every color to be pastel.

### Roles

APCA measures text on a background and gives another number when you swap them. The role says which side a color is on. WCAG ignores it.

| Role | Measured as | Names and aliases |
| --- | --- | --- |
| `'text'` | Text on its base | `text`, `fg`, `foreground`, `content`, `ink`, `label`, `stroke` |
| `'border'` | Text on its base | `border`, `divider`, `outline`, `separator`, `hairline`, `rule` |
| `'surface'` | The background, with its base as the text | `surface`, `bg`, `background`, `fill`, `canvas`, `paper`, `layer` |

Glaze takes the first of these:

1. The color's `role`.
2. The **last** keyword in its name: `button-text` is text, `inputBg` is a surface. Turn this off with `inferRole: false` in the config.
3. The opposite of its base's role.
4. `'text'`.

Shadows and glows are always surfaces. [Color tokens](./color-tokens.md#roles-on-tokens) use only an explicit role.

### `inherit`

`inherit: false` keeps a color out of the themes made with [`extend()`](./theme.md#themeextendoptions). A color that is inherited needs its `base` to be inherited too, or defined again in the child.

## `ShadowColorDef` / `GlowColorDef`

An overlay whose opacity is solved, so that the surface under it ends up exactly `intensity` tones darker (`shadow`) or lighter (`glow`) once the browser paints it. The direction is the same in every scheme.

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'shadow' \| 'glow'` | | Required. |
| `bg` | `string` | | The surface it falls on. Required. |
| `intensity` | `HCPair<number>` | | The step, 0–100 tones. Required. |
| `fg` | `string` | | The object that casts it. A darker object casts a deeper shadow, a lighter one a stronger glow. |
| `tuning` | `ShadowTuning` / `GlowTuning` | | See [`LightingTuning`](#lightingtuning). |
| `pastel`, `inherit` | `boolean` | | As on a regular color. |

```ts
theme.colors({
  surface: { tone: 97 },
  accent: { tone: 45, mode: 'fixed' },
  'shadow-md': { type: 'shadow', bg: 'surface', intensity: 8 },
  'accent-hover': { type: 'glow', bg: 'accent', intensity: [6, 10] },
});
```

- **The step is measured in lighting tone**, a scale made for shadows: a step looks alike on white and on a dark surface, so the opacity in dark is several times higher.
- **With `fg`**, the step is `intensity × k`, where `k = max(0, 1 + β × (t_bg − t_fg) / 100)` for a shadow (the difference is reversed for a glow) and `β` is `objectInfluence`. An object as light as the surface changes nothing.
- **A step that does not fit** stops at the strongest overlay (opaque black, or fully transparent when nothing can be darker) and [warns](./configuration.md#shadow-or-glow-out-of-reach). In high contrast and under a manual contrast level it warns only when the step is missed in both light and dark, because a shadow on a page that high contrast turns black is expected to vanish.

### `LightingTuning`

| Field | Default | Description |
| --- | --- | --- |
| `objectInfluence` | `0.5` | `β` above: how much `fg` changes the step. `0` ignores it. |
| `reach` | `1` | How close the pigment is to black (white for a glow), 0–1. Less than `1` leaves room for a tint, and covers a smaller step. |
| `tint` | `0` | The pigment's saturation, 0–1, in the surface's hue. Shows only with `reach` below `1`. On a gray surface it needs `hueBleed`. |
| `hueBleed` | `0` | How far the pigment's hue moves toward the object's, 0–1. Needs `fg` and `tint`. |
| `headroom` | `0` | Glows only: stops above SDR white the glow may use, 0–2. See below. |

A color's `tuning` is merged field by field over the global `shadowTuning` or `glowTuning` of [`glaze.configure()`](./configuration.md#shadowtuning--glowtuning).

```ts
theme.colors({
  'shadow-tinted': {
    type: 'shadow',
    bg: 'surface',
    intensity: 8,
    tuning: { tint: 0.3, reach: 0.85 },
  },
});
```

### HDR values (`ResolvedHdr`)

A glow cannot lift white in SDR. With a `headroom`, a glow whose step passes white also gets an HDR value, next to its unchanged SDR one:

```ts
const theme = glaze(280, 80, { glowTuning: { headroom: 1 } });
theme.colors({
  surface: { tone: 100 },
  'surface-glow': { type: 'glow', bg: 'surface', intensity: 12 },
});

const glow = theme.resolve().get('surface-glow').light;
glaze.format(glow); // 'oklch(1 0 0 / 0)'
glaze.formatHdr(glow); // 'color(srgb 1.2332 1.2332 1.2332)'
```

`variant.hdr` is `{ h, s, t, exposure }`: an opaque base color (what SDR shows at its brightest; `s` is standard, not pastel) and a gain over it in stops. Each linear channel is multiplied by `2^exposure`, up to `2^headroom`. A step the headroom still does not cover warns.

The key is missing on every other color, on a glow that stays below white, and on a glow whose pigment cannot lift a surface that is not white. Exporters write it only when asked: see [HDR output](./output.md#hdr-output).

## `MixColorDef`

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'mix'` | | Required. |
| `base` | `string` | | The color at `0`. Required. |
| `target` | `string` | | The color at `100`. Required. |
| `value` | `HCPair<number>` | | How much of the target, 0–100. Required. |
| `blend` | `'opaque' \| 'transparent'` | `'opaque'` | A solid blend, or the target with `value`% opacity, to lay over the base. |
| `space` | `'okhsl' \| 'srgb'` | `'okhsl'` | Space of an opaque blend. `'srgb'` is linear light, like CSS `color-mix(in srgb-linear, …)`. |
| `contrast` | `HCPair<ContrastSpec>` | | Floor against `base`. The value or opacity rises until it is met. |
| `role`, `pastel`, `inherit` | | | As on a regular color. |

```ts
theme.colors({
  surface: { tone: 97 },
  accent: { tone: 50, mode: 'fixed' },
  tint: { type: 'mix', base: 'surface', target: 'accent', value: 20 },
  selected: {
    type: 'mix',
    base: 'surface',
    target: 'accent',
    value: 12,
    blend: 'transparent',
  },
});
```

- **Schemes.** A mix reads its colors in each scheme, so it adapts with them.
- **Grays.** In `'okhsl'`, a gray has no hue, so the blend takes the other color's.
- **Transparent floors** are solved against what the browser paints.
- **An unreachable floor** leaves the mix at the pure target and [warns](./configuration.md#mix-contrast-unmet). When `value` is already `100`, it falls back to the pure base.
- **Chains.** A mix can use another mix. The alpha of a translucent `base`, `target`, `bg` or `fg` is ignored.
