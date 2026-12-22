---
title: Configuration
description: Global settings, per-theme overrides, tone windows, the scheme mapping formulas, and every error and warning with its fix.
---

The global config applies to every theme, palette and token. A theme or a token can override part of it.

## Global config

```ts
import { glaze } from '@tenphi/glaze';

glaze.configure({ darkTone: [12, 95], modes: { highContrast: true } });
```

| Function | Description |
| --- | --- |
| `glaze.configure(config)` | Merges into the global config. Every theme and token resolves again on the next export. |
| `glaze.getConfig()` | A copy of the current config, with defaults |
| `glaze.resetConfig()` | Back to the defaults |

`configure()` keeps the fields you leave out. `states`, `modes` and a [partial window](#partial-windows) merge field by field. `shadowTuning` and `glowTuning` are replaced whole. A call that throws changes nothing.

### Fields

| Field | Default | Description | Override |
| --- | --- | --- | --- |
| `lightTone` | `[10, 100]` | Lightness range of the light scheme. See [Tone windows](#tone-windows). | ✓ |
| `darkTone` | `[15, 95]` | Lightness range of the dark scheme | ✓ |
| `darkDesaturation` | `0.1` | Share of the saturation removed in dark, 0–1 | ✓ |
| `autoFlip` | `true` | Default of a color's [`autoFlip`](./color-definitions.md#autoflip) | ✓ |
| `inferRole` | `true` | Read [roles](./color-definitions.md#roles) from color names | ✓ |
| `contrastLevel` | `'auto'` | See [Manual contrast level](./contrast.md#manual-contrast-level) | ✓ |
| `shadowTuning`, `glowTuning` | | See [below](#shadowtuning--glowtuning) | ✓ |
| `pastel` | `false` | Default of a color's [`pastel`](./color-definitions.md#per-color-pastel) | Only here |
| `modes` | `{ dark: true, highContrast: false, hdr: false }` | See [Output modes](./output.md#output-modes) | |
| `states` | Media queries | See [State aliases](./output.md#state-aliases) | |

### `shadowTuning` / `glowTuning`

Defaults for every shadow or glow, in the fields of [`LightingTuning`](./color-definitions.md#lightingtuning). A color's own `tuning` is merged over them field by field.

`glowTuning.headroom` (0–2 stops, default `0`) lets glows go above white on HDR screens. More than 2 is clamped with a warning. On a shadow it throws.

## `GlazeConfigOverride`

The fields marked ✓ above, for one instance:

| Call | Effect |
| --- | --- |
| `glaze(hue, saturation, override)`, `glaze.color(input, override)` | Sets them for the theme or token |
| `theme.extend({ config })` | Merged over the parent's override |
| `.export(override)` | Only in the snapshot |

- **Fields you set are fixed** for the instance, and the others follow the live global config.
- **The object is copied** at creation. It is validated when the instance resolves.
- **A `shadowTuning` or `glowTuning` replaces** the global one whole.

## Tone windows

A window is the range of lightness a scheme uses, so the darkest color is not pure black and dark mode is not black and white. The authored 0–100 scale is spread over it.

| Form | Meaning |
| --- | --- |
| `[15, 95]` | From 15 to 95 in OKHSL lightness |
| `false` | The full range |
| `{ hi: 100 }` | A [partial window](#partial-windows) |
| `{ lo, hi, eps }` | With a custom render curve. See [the OKHST spec](https://glaze.tenphi.me/okhst/#reference-and-render-epsilon). |

- **High contrast uses the full range**, and `contrastLevel` moves the windows toward it.
- **`static` colors skip the windows**, and a [`from`](./color-definitions.md#from) color skips the light one.
- Ends outside 0–100 are clamped.

### Partial windows

A field you leave out comes from the window below: the current global one, the parent's in `extend()`, or the full light range of a value token.

```ts
// Let a user-picked black become pure white in dark
glaze.color('#000000', { darkTone: { hi: 100 } });
```

## Scheme mapping

For an authored tone `T` and the scheme's window:

```text
T'  = 100 − T    in dark, with mode 'auto'
    = T          otherwise
lo' = toTone(lo / 100, eps)
hi' = toTone(hi / 100, eps)
l   = fromTone(lo' + (T' / 100) × (hi' − lo'), eps)    OKHSL lightness
t   = toTone(l)                                        stored tone
```

`static` colors skip this: `t = T`. With a contrast level `L` and `f = L / 100`, the window is `lo × (1 − f)` and `hi + (100 − hi) × f`.

Stored tones with the default windows:

| Authored | Mode | `light` | `dark` | `lightContrast` | `darkContrast` |
| ---: | --- | ---: | ---: | ---: | ---: |
| 0 | `auto` | 4.95 | 95.9 | 0 | 100 |
| 50 | `auto` | 52.47 | 52.57 | 50 | 50 |
| 100 | `auto` | 100 | 9.25 | 100 | 0 |
| 0 | `fixed` | 4.95 | 9.25 | 0 | 0 |
| 100 | `fixed` | 100 | 95.9 | 100 | 100 |
| 50 | `static` | 50 | 50 | 50 | 50 |

**Saturation** in `dark` and `darkContrast` is multiplied by `1 − darkDesaturation`, unless the color is `static` or you wrote a [dark saturation](./color-definitions.md#dark-seed-darkhue--darksaturation). **Hue** changes only with a `darkHue`.

[Deltas in dark](./color-definitions.md#deltas-in-dark) covers steps from a base.

## Validation

A theme is checked at its first resolve after a change, not in `colors()`. Config values are checked in `configure()`, color values when they are parsed.

### `GlazeError`

Every error Glaze throws is a `GlazeError`, so you can tell bad input from a bug:

```ts
import { glaze, GlazeError } from '@tenphi/glaze';

try {
  token = glaze.color(userInput);
} catch (error) {
  if (!(error instanceof GlazeError)) throw error;
  token = fallback;
}
```

Its `name` is `'GlazeError'`: check that instead when both the ESM and the CommonJS build may be loaded. To check only a color, use [`glaze.isColor()`](./color-tokens.md#glazeiscolorvalue).

### Errors

| Message says | Fix |
| --- | --- |
| `has "contrast" without "base"`, `has relative "tone" without "base"` | Add a `base`. In a pair, both entries count. |
| `must have either absolute "tone" (root), "from" …, or "base"` | Give the color one of them. |
| `references non-existent …` | The name is missing from the theme, or was not inherited. |
| `references a shadow color`, `… a glow color` | Nothing can refer to a shadow or a glow. |
| `circular base reference` | Break the cycle. |
| `is missing "bg"` | A shadow or glow needs its surface. |
| `"contrast" pair that switches metric` | Use one metric in both entries. |
| `invalid "contrast"`, `invalid "tone"`, … | The value is misspelled, not finite, or a malformed `'+N'`. |
| `lo (90) is above hi (20)` | Swap the ends of the window. |
| `unsupported color string`, `invalid hex color`, `invalid component` | See [`GlazeColorValue`](./color-tokens.md#glazecolorvalue). |
| `must be in 0–1 range` | An OKHSL object takes 0–1. Did you mean `{ hue, saturation, tone }`? |
| `splitHue requires …`, `splitHue would declare … twice` | See [`splitHue`](./output.md#hue-channel-splitting-splithue). |
| `output is only supported by tasty()` | `okhsl` and `okhst` are not CSS formats. |

These are clamped without a message: tones, `intensity` and `value` to 0–100, saturation factors to 0–1, a WCAG number to at least 1.

## Warnings

Problems Glaze can work around go to `console.warn`, starting with `glaze:`. Most are printed once per color, scheme and value.

### Contrast unmet

```text
glaze: color "badge-text" cannot meet WCAG 7.00 in light scheme (got 4.94).
```

No tone meets the floor against this base, so the color stopped at black or white. Move the **base** further from the text (often a fill of a middle tone), or lower the floor. `glaze inspect` shows the pair.

### Mix contrast unmet

```text
glaze: mix "accent-wash" cannot meet WCAG 4.50 against its base in light scheme (got 3.54).
```

Even the pure target does not have enough contrast. Mix toward a color further from the base, or lower the floor. When the message names the pastel gamut, `pastel: false` on the mix helps too.

### Contrast drift

A safety check: the final color measures below a floor the solver had met. You should not see it. Please [report it](https://github.com/tenphi/glaze/issues).

### Shadow or glow out of reach

```text
glaze: glow "g" cannot reach a 5.0-tone step in light scheme (reached 0.0 at full strength).
```

Nothing is lighter than white or darker than black. Lower the `intensity`, move the surface away from that end, or raise a reduced `reach`. For a glow on white, a `headroom` helps on HDR screens. In high contrast and under a contrast level, this appears only when the step is missed in both light and dark.

### Others

| Warning | Meaning |
| --- | --- |
| `has both "contrast" and "opacity"` | The floor is solved for the opaque color. Use a [transparent mix](./color-definitions.md#mixcolordef) instead. |
| `alpha component dropped` | Use `opacity`, or [`keepAlpha`](./color-tokens.md#keeping-a-colors-alpha) on a token. |
| `token … collides with theme` | Two themes write one name. See [Collisions](./palette.md#collisions). |
| `headroom … is above the 2-stop maximum` | `headroom` counts doublings of white, not a ratio. |
| `got a value above 1` | A [format writer](./utilities.md#format-writers) takes 0–1, not percentages. |
