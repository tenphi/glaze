---
title: Contrast and high contrast
description: Contrast floors in WCAG and APCA, their presets, what changes in high contrast, and the manual contrast level.
---

`contrast` is a **floor** against a color's `base`, solved in every scheme. A color that already meets it keeps the tone you wrote. One that misses moves only as far as it has to.

## `ContrastSpec`

| Form | Example | Normal | High contrast |
| --- | --- | --- | --- |
| WCAG preset | `'AA'` | 4.5 | 7 (`'AAA'`) |
| WCAG number | `4.5` | 4.5 | 4.5 |
| WCAG pair | `[4.5, 7]` or `{ wcag: [4.5, 7] }` | 4.5 | 7 |
| APCA preset | `{ apca: 'content' }` | Lc 60 | Lc 75 |
| APCA number | `{ apca: 60 }` | Lc 60 | Lc 75 |
| APCA pair | `{ apca: ['content', 'preferred'] }` | Lc 60 | Lc 90 |

- **A bare number or preset is WCAG.** `{ wcag }` and `{ apca }` name the metric.
- **A theme color needs a `base`.** A [color token](./color-tokens.md) without one is measured against its own input color.
- **One metric per pair.** `[4.5, { apca: 75 }]` throws.
- **APCA depends on the [role](./color-definitions.md#roles)**, which says which color is the text.
- **Glaze aims a little past the floor**, 1% for WCAG and 0.5 Lc for APCA, so rounding does not break it.
- **When no tone meets the floor**, the color stops at black or white and Glaze [warns](./configuration.md#contrast-unmet).

### WCAG presets

| Preset | Ratio | For | In high contrast |
| --- | --- | --- | --- |
| `'AA-large'` | 3 | Large text | `'AAA-large'` |
| `'AA'` | 4.5 | Text | `'AAA'` |
| `'AAA-large'` | 4.5 | Large text, enhanced | same |
| `'AAA'` | 7 | Text, enhanced | same |

Icons, borders of inputs and focus rings need 3:1 too (WCAG 1.4.11): write `3`, or `[3, 4.5]` to raise it in high contrast.

### APCA presets

| Preset | Lc | For |
| --- | --- | --- |
| `'preferred'` | 90 | Body text, preferred |
| `'body'` | 75 | Body text, minimum |
| `'content'` | 60 | Other text people read (close to WCAG 4.5) |
| `'large'` | 45 | Large or bold headings, fine icons (close to 3) |
| `'non-text'` | 30 | Solid icons and controls, placeholders |
| `'min'` | 15 | Dividers, decoration |

`APCA_PRESETS` holds the same map.

## `HCPair<T>`

A single value is used in both contrast modes. A pair is `[normal, high contrast]`:

```ts
theme.colors({
  border: { base: 'surface', tone: ['-8', '-16'] },
  icon: { base: 'surface', tone: '-40', contrast: [3, 4.5] },
  shadow: { type: 'shadow', bg: 'surface', intensity: [8, 14] },
  tint: { type: 'mix', base: 'surface', target: 'accent', value: [10, 20] },
});
```

## High-contrast escalation

What `lightContrast` and `darkContrast` do on their own, without a pair:

- **WCAG presets move up**: `'AA'` to `'AAA'`, `'AA-large'` to `'AAA-large'`.
- **APCA floors gain 15 Lc**, up to 106.
- **Bare WCAG numbers stay.** So do tones, `intensity` and `value`: give them a pair when they should change.
- **Tones use the full 0–100 scale** instead of the [tone window](./configuration.md#tone-windows).

An explicit pair replaces the automatic step. Use one to hold a value back: APCA recommends at most Lc 90 for large bold text, so a heading can be `{ apca: ['preferred', 'preferred'] }`.

## Manual contrast level

`contrastLevel` puts the **normal** variants on a slider from your palette (`0`) to its high-contrast version (`100`), for apps that let people choose their contrast:

```ts
glaze.configure({ contrastLevel: 60 }); // everywhere
const theme = glaze(280, 80, { contrastLevel: 60 }); // or for one theme
```

| Value | `light` and `dark` |
| --- | --- |
| `'auto'` (default), `0` | As authored |
| `1`–`99` | In between |
| `100` | Equal to the high-contrast variants |

A number outside 0–100 is clamped. Anything else throws.

### What the level interpolates

- **Pairs**: the two entries of `tone`, `contrast`, `intensity` and `value`.
- **Floors**, with their automatic step: `'AA'` at level 50 is 5.75. The floor is then solved, not estimated.
- **The tone window**, which widens to the full scale.

A pair of different kinds has nothing in between, so it switches at level 50: `[50, 'max']`, `[50, '+20']`, `['max', 'min']`.

A color normally stays on the same side of its base over the whole slider. It can cross at level 50 when the two ends are on different sides, or at a level where its side cannot meet the floor and the other can.

### High-contrast output

`lightContrast` and `darkContrast` **ignore the level**. Keep emitting them: a reader can use your slider and ask the system for more contrast.

One exception: at a **global** level of `100` they would be copies, so the exporters drop them, even when `modes.highContrast` asks for them. `css()` still returns all four strings.

### Driving it at runtime

Set the level and export again. Changing the config clears every cache:

```ts
slider.oninput = () => {
  glaze.configure({ contrastLevel: slider.valueAsNumber });
  const css = theme.css();
  style.textContent = `:root { ${css.light} }
@media (prefers-color-scheme: dark) { :root { ${css.dark} } }`;
};
```

- **To leave manual mode**, pass `contrastLevel: 'auto'`. `glaze.configure({})` keeps the level.
- **Snapshots** keep a level set on the theme or token, never a global one: that is the reader's choice.
- **Tokens with a `base`** should get the level on both, or globally. Each solves with its own.
