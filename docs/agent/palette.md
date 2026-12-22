# Start a palette

Copy this, change the two seed numbers, delete what the product does not use. Read [color rules](colors.md) first.

```ts
import { glaze } from '@tenphi/glaze';

export const theme = glaze(280, 80);

theme.colors({
  surface: { tone: 100, saturation: 0.1 },
  'surface-2': { base: 'surface', tone: ['-2', '-4'], saturation: 0.1, inherit: false },
  'surface-3': { base: 'surface', tone: ['-4', '-8'], saturation: 0.1, inherit: false },
  'surface-text': { base: 'surface', tone: '-98', saturation: 0.2, contrast: 'AA' },
  'surface-text-soft': { base: 'surface', tone: '-68', saturation: 0.2, contrast: 'AA', inherit: false },
  'surface-text-soft-2': { base: 'surface', tone: '-56', saturation: 0.2, contrast: 'AA', inherit: false },
  border: { base: 'surface', tone: ['-10', '-30'], saturation: 0.175, inherit: false },

  'accent-surface-text': { tone: 100, mode: 'fixed' },
  'accent-surface': { base: 'accent-surface-text', tone: '-49', contrast: 'AA', mode: 'fixed' },
  'accent-surface-hover': { base: 'accent-surface', tone: '-4', mode: 'fixed' },
  'accent-surface-pressed': { base: 'accent-surface', tone: '-8', mode: 'fixed' },
  'accent-text': { base: 'surface', tone: '-49', contrast: 'AA' },
  'accent-icon': { base: 'surface', tone: '-40', contrast: 3 },
  focus: { base: 'surface', tone: '-40', contrast: 3, inherit: false },

  'disabled-text': { base: 'surface', tone: ['-23', '-28'], saturation: 0.1 },
  'disabled-surface': { base: 'surface', tone: '-3.5', saturation: 0.1 },
  'disabled-fill': { base: 'surface', tone: ['-9', '-13'], saturation: 0.1 },

  hover: { type: 'mix', base: 'surface', target: 'surface-text', value: 4, blend: 'transparent', inherit: false },
  pressed: { type: 'mix', base: 'surface', target: 'surface-text', value: 9, blend: 'transparent', inherit: false },
  selected: { type: 'mix', base: 'surface', target: 'accent-surface', value: 12, blend: 'transparent' },

  'shadow-sm': { type: 'shadow', bg: 'surface', intensity: 6, inherit: false },
  'shadow-md': { type: 'shadow', bg: 'surface', intensity: 9, inherit: false },
  'shadow-lg': { type: 'shadow', bg: 'surface', intensity: 12, inherit: false },
  'shadow-accent': { type: 'shadow', bg: 'surface', fg: 'accent-surface', intensity: 6, tuning: { objectInfluence: 1 }, inherit: false },

  scrim: { tone: 0, saturation: 0, mode: 'static', opacity: 0.5, inherit: false },
  'surface-inverse': { tone: 12, saturation: 0.2, mode: 'fixed', inherit: false },
});
```

- `accent-surface` is a fill under white text. `accent-text` is brand text on the page. They are never the same color.
- Placeholders use `surface-text-soft-2`. A tooltip is `surface-inverse` with `accent-surface-text`.
- `inherit: false` keeps a color out of [status themes](status.md).

Next: [buttons](buttons.md), [shadows](shadows.md), then export as [CSS](css.md), [Tailwind](tailwind.md) or [Tasty](tasty.md).
