# Buttons and disabled states

The page needs `surface`, `surface-text` and `border` from the [palette](palette.md).

```ts
theme.colors({
  'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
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
| Shadow, every state | `shadow-accent`, twice | `shadow-sm` |

- **Primary states get darker in every scheme**, so the white label never loses contrast. Do not lighten hover in dark.
- **Base the states on the fill, not on the label.** They then stay apart when a floor moves the fill.
- **Disabled is gray, not a pale brand color**, on every kind of button. Do not fade with `opacity`.
- **Primary needs the stronger `disabled-fill`**: it has no border.
- **Both kinds keep their shadow in every state**, disabled too. It tells a button from a text field, which stays flat. Text and icon buttons have none.
- **Disabled has no floor**: WCAG exempts it. Add `contrast: 3` to `disabled-text` only if people must read it.

```css
.button { border: 1px solid var(--border-color); background: var(--surface-color); color: var(--surface-text-color); box-shadow: 0 1px 2px -0.5px var(--shadow-sm-color); }
.button:hover { background: linear-gradient(var(--hover-color) 0 0) var(--surface-color); }
.button:active { background: linear-gradient(var(--pressed-color) 0 0) var(--surface-color); }
.button:disabled { background: var(--disabled-surface-color); color: var(--disabled-text-color); }

/* Next to .button: set every state */
.button-primary { border-color: transparent; background: var(--accent-surface-color); color: var(--accent-surface-text-color); box-shadow: 0 1px 2px -0.5px var(--shadow-accent-color), 0 2px 4px -1px var(--shadow-accent-color); }
.button-primary:hover { background: var(--accent-surface-hover-color); }
.button-primary:active { background: var(--accent-surface-pressed-color); }
.button-primary:disabled { background: var(--disabled-fill-color); }
```

A danger button is the same colors of a [status theme](status.md).
