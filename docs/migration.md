---
title: Migration and upgrading
description: Move an existing color system to Glaze without renaming tokens, and upgrade between Glaze versions.
---

## Moving an existing color system to Glaze

Keep every token name, get each one to come from Glaze, and improve the colors after that. Components do not change.

1. **List the tokens** by what they do: surfaces, text, borders, brand fills, brand text, disabled, shadows. The kind decides the definition, as shown in [Designing a palette](https://glaze.tenphi.me/methodology/).
2. **Define each one by its relation**, close to the old light value. `glaze color '#1f2937'` prints the tone, hue and saturation of an old color. Use [`from`](./reference/color-definitions.md#from) for a value that must stay exact.
3. **Keep the names.** Token names are free: `'dark-02': { base: 'surface', … }` is fine. A [prefix map](./reference/palette.md#glazepaletteexportoptions) handles names with a theme in them.
4. **Check dark and high contrast.** Only light was matched to the old system. Run `glaze inspect`, then look at real screens. The usual fixes are `mode: 'fixed'` for a brand fill, and `base: 'surface'` for brand text.
5. **Clean up.** Set `inherit: false` on what status themes do not need, and rename the tokens when nothing depends on the old names.

### Common surprises

| You see | Why | Fix |
| --- | --- | --- |
| A brand fill turns dark in dark mode | `mode: 'auto'` inverts it | `mode: 'fixed'` on the fill and its label |
| Brand text is hard to read in dark | Its `base` is the brand fill | Set `base` to the page surface |
| Disabled stops looking disabled in dark | It is made with opacity | Solid grays: [Disabled states](https://glaze.tenphi.me/methodology/#disabled-states) |
| Fine in light, wrong in high contrast | It uses the full tone range, and floors rise | A `[normal, high contrast]` pair |
| `'+48'` makes a color darker | There was no room above, so it went below | `autoFlip: false`, or `tone: 'max'` |

For warnings, see [Warnings](./reference/configuration.md#warnings).

## Upgrading Glaze

Save `theme.json({ format: 'hex', modes: { highContrast: true } })` before you update, and compare it after.

### 3.6 — `_` for the default state in `tasty()`

Tasty 4 writes the default state as `_`, so Glaze does too: `{ _: …, '@dark': … }`, was `{ '': …, '@dark': … }`. This is the output of `tasty()`, and of `token()` of a single color.

- **`configure({ tokens: theme.tasty() })` needs no change.** Tasty 2.7 and later paint the same colors.
- **Code that reads a value** needs the new key: `theme.tasty()['#surface']._`.
- **In Tasty 3, a Glaze color that overrides a base style needs the old key.** Otherwise the default state keeps the color of the base:

```ts
const { _: value, ...states } = token.tasty();

const Badge = tasty(Card, { styles: { fill: { '': value, ...states } } });
```

### 3.4 — shadow and glow steps in lighting tone

`intensity` is now measured on a scale made for shadows, so a step looks alike in light and dark. The same number gives more opacity on light surfaces and less on dark ones: 6 tones went from 0.081 to 0.101 on white, and from 0.477 to 0.303 on a nearly black surface.

- To keep the look in dark, raise `intensity`. To keep it in light, lower it.
- Remove an `objectInfluence` or an `fg` that was there only to make light shadows deeper.
- HDR glows move too: 12 tones on white is `color(srgb 1.2332 …)`, was `1.1813`.

Surfaces, text and contrast do not change.

### 3.0 — shadows and glows

`shadow` was rebuilt, and `glow` was added as its opposite. The opacity is now solved, so the surface ends up an exact number of tones darker.

- **`intensity` is a number of tones**, the same on every surface. In 2.x, `10` gave about 9 tones on white, 14 in the middle and 8 on a dark surface.
- **`fg` is the object that casts the shadow.** In 2.x the docs used the text color. Remove `fg: 'text'`, or name the card or the button.
- **`tuning` has new fields**: `objectInfluence`, `tint`, `reach`, `hueBleed`. `saturationFactor`, `maxSaturation`, `lightnessFactor`, `lightnessBounds`, `minGapTarget`, `alphaMax` and `bgHueBlend` are gone. For a tinted shadow, use `{ tint: 0.3, reach: 0.85 }`.
- **White layers made by hand** for dark elevation or hovers can become `{ type: 'glow', bg, intensity }`.
- **Snapshots with shadows do not load.** Rebuild the theme and export it again. To edit the JSON instead, fix the shadow colors, remove `config.shadowTuning`, and set `version` to `2` on the palette and on each theme.
- **A `switch` over `def.type`** needs a `'glow'` case.

### 3.0 — even dark steps for tone deltas

In 2.x a step from a base came out uneven in dark. Now it is about 0.87 times the step in light, on every base, and exact in high contrast. Expect dark colors to move by a fraction of a tone on light surfaces, by about 2 on a base in the middle, and by more on a base placed by a floor or with `mode: 'fixed'`.

### 3.0 — other changes to resolved colors

- **Floors are met more closely.** Blues, violets and reds used to overshoot: an `'AA'` text could be at 5.03:1 and is now at 4.55:1.
- **A color with a floor and no tone**, on a base in the middle of the scale, can land on the other side of it.
- **`glaze.color()` tokens are text by default.** Set `role: 'surface'` for a fill with an APCA floor. WCAG floors do not change.
- **A token with a structured `base`** (`{ hue, saturation, tone }`) is now measured against what the base paints.
- **Transparent mixes with a floor** are solved the way browsers blend, so their opacity changes.
- **`glaze(seed, config)`** uses the config. 2.x ignored it.

### 3.0 — stricter input validation

Input that gave wrong or `NaN` colors now throws:

- a window with `lo` above `hi`, not finite, or `null`;
- a relative tone in a pair without a `base`, such as `[50, '+20']`;
- a misspelled preset, such as `'aa'`, and other broken `contrast` values;
- hex with other characters, color functions with components that are not numbers, objects with negative components;
- numbers that are not finite in any field, and an `opacity` outside 0–1.

`parseHex()` returns `null` for broken hex. Hues in `turn`, `rad` and `grad` are converted, and components out of range are clamped as in CSS.

### 3.0 — output options

- Options that did nothing are gone, and TypeScript names them: `prefix` of `palette.json()`, `splitHue` of `tokens()`, `dtcg()`, `dtcgResolver()`, `tailwind()` and tokens, `name` of `palette.css()` and `palette.tasty()`.
- `splitHue` throws for a format other than `'oklch'`, and when two variables get one name.

### 3.0 — contrast solver utilities

- `findValueForMixContrast()` has no `targetLinearRgb`. It was never read: delete it.
- `findToneForContrast()` returns `branch: 'preferred'` when it keeps the preferred tone.

### 2.0 — `format*` takes 0–1

`formatOkhsl`, `formatOkhst`, `formatRgb`, `formatHsl` and `formatOklch` take saturation, lightness and tone as 0–1, like everything that returns them. Remove the `* 100`:

```diff
- formatOkhsl(v.h, v.s * 100, l * 100);
+ formatOkhsl(v.h, v.s, l);
```

A value above 1 warns.

### 0.14 — `lightness` became `tone`

- `lightness` is now `tone`, on a scale where equal steps give equal contrast. Check absolute values in the middle: the numbers do not match.
- `lightLightness` and `darkLightness` are `lightTone` and `darkTone`. `darkCurve` is gone.
- A resolved variant is `{ h, s, t, alpha }`. `variantToOkhsl()` gives the lightness.
- A step past 0 or 100 goes to the other side of the base. `autoFlip: false` stops it at the end.
