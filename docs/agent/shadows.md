# Shadows

```ts
theme.colors({
  'shadow-sm': { type: 'shadow', bg: 'surface', intensity: 6, inherit: false },
  'shadow-md': { type: 'shadow', bg: 'surface', intensity: 9, inherit: false },
  'shadow-lg': { type: 'shadow', bg: 'surface', intensity: 12, inherit: false },
  'shadow-accent': { type: 'shadow', bg: 'surface', fg: 'accent-surface', intensity: 6, tuning: { objectInfluence: 1 }, inherit: false },
});
```

`intensity` is how many tones the surface gets darker. Glaze solves the opacity for each scheme, so never write a shadow's alpha.

| Element | `box-shadow` |
| --- | --- |
| Outline button | `0 1px 2px -0.5px shadow-sm` |
| Primary button | `0 1px 2px -0.5px shadow-accent, 0 2px 4px -1px shadow-accent` |
| Card | `0 4px 16px shadow-md` |
| Dialog, menu | `0 8px 32px shadow-lg` |

- **`bg` is the surface under the shadow.** A shadow on another surface needs its own color.
- **`fg` is the object that casts it.** Set it for a solid button: its dark edge hides a plain shadow.
- **Buttons use small fixed pixels** with a negative spread, so the shadow is a line under the button. It is the same in every state, disabled too. Text fields and text buttons have none.
- **Joined buttons share one shadow**, under the whole row.
- **Dark high contrast has no shadows**, since its page is pure black. A strong `border` replaces them: `['-10', '-30']`.

To lighten instead, use `type: 'glow'` with the same fields. [Tint, HDR and other tuning](../reference/color-definitions.md#lightingtuning)
