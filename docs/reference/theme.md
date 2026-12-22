---
title: Themes
description: Create themes with glaze(), manage their colors, extend them, read resolved values, and save them as snapshots.
---

A theme is a hue and saturation seed plus a map of named color definitions. Glaze resolves every definition into four variants: `light`, `dark`, `lightContrast` and `darkContrast`.

## Creating a theme

```ts
import { glaze } from '@tenphi/glaze';

glaze(280, 80); // hue 0–360, saturation 0–100 (default 100)
glaze(280, 80, { darkTone: [10, 95] }); // with a config override
glaze({ hue: 280, saturation: 80, darkHue: 268, darkSaturation: 65 });
glaze({ hue: 280, saturation: 80 }, { pastel: true });
glaze.fromHex('#7a4dbf');
glaze.fromRgb(122, 77, 191);
glaze.themeFrom(snapshot);
```

### `GlazeThemeSeed`

| Field | Type | Description |
| --- | --- | --- |
| `hue` | `number` | Hue, 0–360. Required. |
| `saturation` | `number` | Saturation, 0–100. Required. |
| `darkHue` | `number` | Hue of the two dark variants. Default: `hue`. |
| `darkSaturation` | `number` | Saturation of the two dark variants. Default: `saturation`, reduced by the global `darkDesaturation`. A value set here is not reduced. |

[Dark seed](./color-definitions.md#dark-seed-darkhue--darksaturation) says how these combine with a color's own `darkHue` and `darkSaturation`.

### `glaze.fromHex(hex)` / `glaze.fromRgb(r, g, b)`

Seed a theme with the OKHSL hue and saturation of a color. **The lightness is dropped**: tones come from your definitions. To keep the exact color, use [`from`](./color-definitions.md#from).

- `fromHex` takes `#rgb` or `#rrggbb`, with or without `#`. Hex with alpha throws.
- `fromRgb` takes channels on 0–255.
- Neither takes a config. Pass the seed on when you need one: `glaze(t.hue, t.saturation, config)`.

### `glaze.themeFrom(data)`

Restores a [`theme.export()`](#themeexportoverride) snapshot. The snapshot's config becomes the theme's override. It throws when `data` is not an object, a seed field is not a number, or the [kind or version](./index.md#kind-and-version) does not fit. Color definitions are validated at the first resolve.

### Per-theme config override

The last argument is a [`GlazeConfigOverride`](./configuration.md#glazeconfigoverride): tone windows, `darkDesaturation`, `autoFlip`, `contrastLevel`, `pastel` and more.

- **It is merged over the live global config at resolve.** Fields you leave out keep following `glaze.configure()`.
- **It is copied at creation.** Changing the object later has no effect.
- **`pastel` can only be set here** or on a color, not in `glaze.configure()`.
- **`modes` and `states` are not part of it.** They are global, or options of the [exporters](./output.md).

## Theme properties

`theme.hue`, `theme.saturation`, `theme.darkHue` and `theme.darkSaturation` are the seed, read-only. The dark ones are `undefined` when the theme has no dark seed.

## Theme methods

| Method | Description |
| --- | --- |
| `theme.colors(defs)` | Add or replace definitions. Colors you do not name stay. |
| `theme.color(name)` | One definition, or `undefined`. Do not change the returned object: set a new one. |
| `theme.color(name, def)` | Set one definition. |
| `theme.remove(name \| names[])` | Remove definitions. Removing a color that others refer to makes the next resolve throw. |
| `theme.has(name)`, `theme.list()` | Whether a color is defined; all names, in definition order. |
| `theme.reset()` | Remove every definition. |
| `theme.extend(options)` | A child theme with the same definitions. |
| `theme.resolve()` | Every color, resolved. |
| `theme.export(override?)` | A snapshot for `glaze.themeFrom()`. |
| `theme.getConfig()` | The config in effect: the global one with the override on top. A copy. |

Every theme also has the exporters `tokens()`, `tasty()`, `json()`, `css()`, `dtcg()`, `dtcgResolver()` and `tailwind()`: see [Output formats](./output.md).

### `theme.extend(options)`

```ts
const danger = primary.extend({
  hue: 23,
  colors: { surface: { tone: 96, saturation: 0.8 } },
});
```

| Field | Type | Description |
| --- | --- | --- |
| `hue`, `saturation`, `darkHue`, `darkSaturation` | `number` | Replace a seed field. The rest come from the parent, **the dark seed included**: when you change `hue` on a theme with a `darkHue`, set `darkHue` too. |
| `colors` | `ColorMap` | Definitions to add or replace. |
| `config` | `GlazeConfigOverride` | Merged over the parent's override, field by field. |

- Colors with [`inherit: false`](./color-definitions.md#inherit) are not copied.
- The child is independent: later changes to the parent do not reach it.
- In `config`, a tone window with only some fields, such as `{ darkTone: { hi: 100 } }`, keeps the parent's others. `shadowTuning` and `glowTuning` replace the parent's as a whole.

### `theme.resolve()`

Returns `Map<string, ResolvedColor>`. Use it for tests, diagnostics and custom output.

```ts
const surface = theme.resolve().get('surface');
surface.light; // { h: 280, s: 0.8, t: 0.971…, alpha: 1, pastel: false }
```

`ResolvedColor` has `name`, `mode` (`undefined` for shadows, glows and mixes) and the four variants. All four are always resolved; `modes` only filters what the exporters write.

`ResolvedColorVariant`:

| Field | Type | Description |
| --- | --- | --- |
| `h` | `number` | OKHSL hue, 0–360. |
| `s` | `number` | OKHSL saturation, 0–1. |
| `t` | `number` | [Tone](https://glaze.tenphi.me/okhst/), 0–1. |
| `alpha` | `number` | Opacity, 0–1. |
| `pastel` | `boolean` | Which gamut limit `s` is in. Keep it when you format the variant. |
| `hdr` | `ResolvedHdr` | Only on a glow that passes white: see [HDR values](./color-definitions.md#hdr-values-resolvedhdr). |

Turn a variant into a string with [`glaze.format()`](./utilities.md#glazeformatvariant-format-pastel), and into OKHSL with `variantToOkhsl()`.

- **Order.** Definition order, except that a color others depend on comes before the first of them. The exporters use the same order.
- **Cache.** The result is cached until a definition or the global config changes. Treat the `ResolvedColor` objects as read-only.

### `theme.export(override?)`

Returns a JSON-safe copy of the seed, the definitions and the config, to restore with `glaze.themeFrom()`:

```ts
const snapshot = theme.export();
// {
//   kind: 'theme', version: 2,
//   hue: 280, saturation: 80,          // and darkHue / darkSaturation when set
//   colors: { surface: { tone: 97 }, … },
//   config: { lightTone: { lo: 10, hi: 100, eps: 0.05 }, … },
// }
const restored = glaze.themeFrom(JSON.parse(JSON.stringify(snapshot)));
```

The config is the one in effect, with `override` on top, so a restored theme no longer depends on the global config:

| Field | Frozen |
| --- | --- |
| `lightTone`, `darkTone`, `darkDesaturation`, `autoFlip`, `pastel`, `inferRole` | Always |
| `shadowTuning`, `glowTuning` | When set |
| `contrastLevel` | Only when the theme or `override` sets it. A global level is the user's live preference |
| `modes`, `states` | Never: they belong to the export |
