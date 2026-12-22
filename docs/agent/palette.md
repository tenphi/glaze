# Build a palette

For a new design system or product theme, or to replace an old palette. Read it all, copy the code, then adapt it. To add one color to a palette that exists, [color rules](colors.md) is enough.

## 1. Collect

Look in the repository first. Ask only for what is not there.

- **Brand color.** `npx @tenphi/glaze color '#2f5bff'` prints its hue and saturation, the two seed numbers. If the exact value must appear in the UI, also read [exact brand color](brand.md).
- **Surfaces**: page, cards, nested panels, dialogs, and any area that is always dark, such as a sidebar.
- **Statuses**: usually success, danger and warning. When the brand is close to one of their hues, move the status 15–30 degrees away from it.
- **Colors in use**: `rg -oIN '#[0-9a-fA-F]{6}\b' src | sort | uniq -c | sort -rn`. Group them by what they do, not by how they look. Most old palettes shrink to the roles below.
- **Exporter**: [CSS](css.md), [Tailwind](tailwind.md) or [Tasty](tasty.md).

## 2. Four questions for every color

| Question | Field | Answer |
| --- | --- | --- |
| What does it lie on? | `base` | The surface behind a text, border or layer. For a brand fill, the **label** on it. Only the page surface has no base. |
| How far is it from there? | `tone` | A step, such as `'-10'`. Equal steps look equal anywhere, so one step works in light and dark. |
| Do people read it, or need to find it? | `contrast` | `'AA'` for text, `3` for icons and focus rings. None for borders, hovers and disabled colors. |
| Does it keep its color in dark? | `mode` | `'fixed'` for brand fills and their label, `'static'` for a scrim. Leave it out for all the rest, which inverts. |

**Name the role, not the look**: `accent-surface`, never `purple-600`. A numbered ramp does not say what a color lies on, so nobody can check its contrast. End names with the kind: `-text`, `-surface`, `-border`, `-icon`.

## 3. The palette

Replace the two seed numbers. Every floor holds for any hue and saturation.

```ts
import { glaze } from '@tenphi/glaze';

export const theme = glaze(280, 80); // brand hue, strongest saturation

theme.colors({
  // Surfaces: one absolute tone, the others step from it
  surface: { tone: 100, saturation: 0.1 },
  'surface-2': { base: 'surface', tone: ['-2', '-4'], saturation: 0.1, inherit: false },
  'surface-3': { base: 'surface', tone: ['-4', '-8'], saturation: 0.1, inherit: false },

  // Text and borders
  'surface-text': { base: 'surface', tone: '-98', saturation: 0.2, contrast: 'AA' },
  'surface-text-soft': { base: 'surface', tone: '-68', saturation: 0.2, contrast: 'AA', inherit: false },
  'surface-text-soft-2': { base: 'surface', tone: '-56', saturation: 0.2, contrast: 'AA', inherit: false },
  border: { base: 'surface', tone: ['-10', '-30'], saturation: 0.175, inherit: false },

  // Primary button: label first, then the fill, then its states
  'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
  'accent-surface': { base: 'accent-surface-text', tone: '-49', contrast: 'AA', mode: 'fixed' },
  'accent-surface-hover': { base: 'accent-surface', tone: '-4', mode: 'fixed' },
  'accent-surface-pressed': { base: 'accent-surface', tone: '-8', mode: 'fixed' },

  // Hover and pressed of everything neutral: outline buttons, rows, icon buttons
  hover: { type: 'mix', base: 'surface', target: 'surface-text', value: 4, blend: 'transparent', inherit: false },
  pressed: { type: 'mix', base: 'surface', target: 'surface-text', value: 9, blend: 'transparent', inherit: false },

  // Button shadows: outline, primary
  'shadow-sm': { type: 'shadow', bg: 'surface', intensity: 6, inherit: false },
  'shadow-accent': { type: 'shadow', bg: 'surface', fg: 'accent-surface', intensity: 6, tuning: { objectInfluence: 1 }, inherit: false },

  // Disabled: every label, outline fill, primary fill
  'disabled-text': { base: 'surface', tone: ['-23', '-28'], saturation: 0.1 },
  'disabled-surface': { base: 'surface', tone: '-3.5', saturation: 0.1 },
  'disabled-fill': { base: 'surface', tone: ['-9', '-13'], saturation: 0.1 },

  // Card and dialog shadows
  'shadow-md': { type: 'shadow', bg: 'surface', intensity: 9, inherit: false },
  'shadow-lg': { type: 'shadow', bg: 'surface', intensity: 12, inherit: false },

  // Brand on the page: links, icons, focus, selection
  'accent-text': { base: 'surface', tone: '-49', contrast: 'AA' },
  'accent-icon': { base: 'surface', tone: '-40', contrast: 3 },
  focus: { base: 'surface', tone: '-40', contrast: 3, inherit: false },
  selected: { type: 'mix', base: 'surface', target: 'accent-surface', value: [12, 20], blend: 'transparent' },

  // Overlays
  scrim: { tone: 0, saturation: 0, mode: 'static', opacity: 0.5, inherit: false },
  'surface-inverse': { tone: 12, saturation: 0.2, mode: 'fixed', inherit: false },
});

// The same palette in the status hues, on a tinted surface
const tinted = { surface: { tone: 96, saturation: 0.8 } };

export const palette = glaze.palette({
  default: theme,
  success: theme.extend({ hue: 157, colors: tinted }),
  danger: theme.extend({ hue: 23, colors: tinted }),
  warning: theme.extend({ hue: 84, colors: tinted }),
});
```

Export it with `prefix: { default: '' }`: `surface`, `danger-surface`. `inherit: false` keeps a color out of the status themes.

## 4. Why, so you can change it safely

- **A pair is `[normal, high contrast]`.** Steps do not grow by themselves there. `'AA'` does: it becomes `'AAA'`.
- **The primary fill is based on its white label**, so the label is readable on every hue. `saturation: 0` keeps the label white in dark too. Hover and pressed get **darker in every scheme**, away from the label. They step from the fill, not from the label, so they stay apart when a floor moves the fill.
- **`accent-surface` and `accent-text` are two colors.** The fill stays the same in dark. Brand text lies on the page and has to get lighter there.
- **Neutral states are a layer of text color.** It darkens a light surface and lightens a dark one, on every surface of the ladder.
- **Outline and primary buttons both have a shadow.** An outline button has the fill and border of a text field: the shadow is what makes it a button, so fields stay flat. A primary button needs its own, `shadow-accent`. It is black too, and `fg` only sets its strength: more than `shadow-sm` in light, where the dark fill hides a weak shadow, and less in dark, where the fill stands out already. Every solid button uses it, danger too.
- **A button keeps its shadow in every state**, disabled too. The shadow says "button", the color says if it can be pressed.
- **Disabled is gray, not a pale brand color.** Color tells what an action does, and this one does nothing now. A primary button takes the stronger `disabled-fill`, since it has no border to hold its shape.
- **`selected` has a pair**, since it tells something and stays on the screen. Hover does not need one.
- **Dark high contrast has no shadows**, since its page is black. The strong border replaces them.

## 5. Which color goes where

| Element | Fill | Text | Border | Shadow |
| --- | --- | --- | --- | --- |
| Page | `surface-2`, or `surface` without cards | `surface-text` | | |
| Card | `surface` | `surface-text`, `surface-text-soft` | `border` | `shadow-md` |
| Menu, dialog | `surface`, over `scrim` | `surface-text` | `border` | `shadow-lg` |
| Primary button | `accent-surface`, `-hover`, `-pressed` | `accent-surface-text` | transparent | `shadow-accent`, twice |
| Outline button | `surface` under `hover`, `pressed` | `surface-text` | `border` | `shadow-sm` |
| Text or icon button | none, `hover`, `pressed` | `surface-text` | | none |
| Disabled button | `disabled-fill`, outline: `disabled-surface`, text: none | `disabled-text` | as enabled | as enabled |
| Danger button | `danger-accent-surface`, … | `danger-accent-surface-text` | transparent | `shadow-accent`, twice |
| Text field | `surface` | `surface-text`, placeholder: `surface-text-soft-2` | `border`, invalid: `danger-accent-icon` | none |
| Disabled text field | `disabled-surface` | `disabled-text` | `border` | none |
| Checkbox or switch that is on | `accent-surface` | `accent-surface-text` | | |
| Row: hovered, selected | `hover`, `selected` | `surface-text` | | |
| Link, icon | | `accent-text`, `accent-icon` | | |
| Link: hovered, disabled | | `accent-text` with another underline, `disabled-text` | | |
| Focus ring | | | `focus` | |
| Tooltip | `surface-inverse` | `accent-surface-text` | | |
| Notice | `danger-surface` | `danger-surface-text`, icon: `danger-accent-icon` | | |
| Status text on the page | | `danger-accent-text` | | |
| Always-dark area | [its own theme](dark-area.md) | | | |

Shadow shapes: [shadows](shadows.md). CSS of every button state: [buttons](buttons.md). Status text and icons are solved on their own tint, and also pass on `surface`.

## 6. Adapt it

| To get | Change |
| --- | --- |
| A calmer or stronger brand | The second seed number |
| A tinted page | `surface` to `{ tone: 97, saturation: 0.3 }` |
| Stronger separation | `border` to `['-16', '-30']`, `surface-2` to `['-4', '-8']`, `surface-3` to `['-8', '-16']` |
| A darker brand fill | `accent-surface` to `'-60'`. It cannot get much lighter than `'-49'`: the label stops it. |
| Softer or deeper shadows | `intensity`, 4–14 |
| A softer dark scheme | `darkTone`, see [dark mode](dark.md) |
| Charts, code, stronger field borders, a second brand | [More colors](more-colors.md) |
| A sidebar or footer that is always dark | [Always-dark area](dark-area.md) |

Keep the bases, floors and modes. If you want to change one of them, answer the four questions again.

**A floor holds only on its `base`.** `surface-text-soft-2` has 4.5:1 on `surface`, but 4.3:1 on `surface-2` and 4.1:1 on `surface-3` in dark. Most products put soft text or links on the page or on nested panels: then also do [text on several surfaces](more-colors.md#text-on-several-surfaces). `inspect` cannot find this, since it measures a color only on its `base`.

## 7. Check it

1. `npx @tenphi/glaze inspect <file>` exits with 0 and prints no ✗ and no warning. It checks the palette the file exports, with all its themes.
2. Compare with these ratios to `surface`, normal and high contrast. A color far from them has a wrong `base` or `mode`.

   | `surface-2` | `border` | `disabled-text` | `disabled-surface` | `disabled-fill` |
   | --- | --- | --- | --- | --- |
   | 1.06, 1.13 | 1.3, 2.5 | 1.9, 2.3 | 1.1, 1.1 | 1.3, 1.5 |

3. Render one page with every row of the table above, buttons in all states, and look at it in light, dark and both high-contrast schemes.
4. Replace the old colors in the code by role, then remove them. No component keeps a hex value or a dark override of its own.

## Mistakes

- ❌ A separate dark palette, or dark values written by hand.
- ❌ Lighter hover on a primary button in dark: the label loses contrast.
- ❌ `opacity: 0.5` for disabled.
- ❌ A `contrast` floor on a hover, a divider or a disabled color. It only moves the color.
- ❌ `danger-*` colors defined one by one instead of `extend()`.
- ❌ A new color for a role that exists. Search the table first.
