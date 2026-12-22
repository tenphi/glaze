# Buttons and disabled states

The page needs `surface`, `surface-text` and `border` from the [starter palette](palette.md).

```ts
theme.colors({
  'accent-surface-text': { tone: 100, mode: 'fixed' },
  'accent-surface': { base: 'accent-surface-text', tone: '-49', contrast: 'AA', mode: 'fixed' },
  'accent-surface-hover': { base: 'accent-surface', tone: '-4', mode: 'fixed' },
  'accent-surface-pressed': { base: 'accent-surface', tone: '-8', mode: 'fixed' },
  hover: { type: 'mix', base: 'surface', target: 'surface-text', value: 4, blend: 'transparent', inherit: false },
  pressed: { type: 'mix', base: 'surface', target: 'surface-text', value: 9, blend: 'transparent', inherit: false },
  'disabled-text': { base: 'surface', tone: ['-23', '-28'], saturation: 0.1 },
  'disabled-surface': { base: 'surface', tone: '-3.5', saturation: 0.1 },
  'disabled-fill': { base: 'surface', tone: ['-9', '-13'], saturation: 0.1 },
});
```

| State | Primary | Outline |
| --- | --- | --- |
| Rest | `accent-surface`, `accent-surface-text`, transparent border | `surface`, `surface-text`, `border` |
| Hover | `accent-surface-hover` | `hover` over `surface` |
| Pressed | `accent-surface-pressed` | `pressed` over `surface` |
| Disabled | `disabled-fill`, `disabled-text` | `disabled-surface`, `disabled-text`, `border` |
| Shadow | `shadow-accent`, twice | `shadow-sm` |

- **Primary states get darker in every scheme**, so the white label never loses contrast. Do not lighten hover in dark.
- **Base the states on the fill, not on the label.** They then stay apart when a floor moves the fill.
- **Disabled is gray, not a pale brand color**, on every kind of button. Do not fade with `opacity`.
- **A primary button needs the stronger `disabled-fill`**: it has no border to hold its shape.
- **Disabled has no shadow** and no floor. WCAG exempts it. Add `contrast: 3` to `disabled-text` only if people must read it.

[Shadow shapes](shadows.md). A danger button is the same colors of a [status theme](status.md).
