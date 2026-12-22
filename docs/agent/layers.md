# Hover, selected and tinted layers

A mix blends two colors of the theme.

```ts
theme.colors({
  // Translucent: works on every surface close to `surface`
  hover: { type: 'mix', base: 'surface', target: 'surface-text', value: 4, blend: 'transparent' },
  selected: { type: 'mix', base: 'surface', target: 'accent-surface', value: [12, 20], blend: 'transparent' },
  // Opaque: a solid color of its own
  'tag-surface': { type: 'mix', base: 'surface', target: 'accent-surface', value: 10 },
  'tag-text': { base: 'tag-surface', tone: '-60', contrast: 'AA' },
});
```

- **Hover and pressed**: mix the surface with its text. The layer goes darker in light and lighter in dark.
- **Selected**: mix with the brand. Its hue tells it from hover. Give it a pair, or it fades in dark high contrast.
- **`value`** is the share of the target, 0–100. A pair raises it in high contrast.
- **Text on a tint** uses the tint as its `base`, as `tag-text` does.
- **`contrast`** on a mix raises the value until it stands out from its `base`.
- **An exact step** on one known surface: use a glow or a shadow, as in `{ type: 'glow', bg: 'accent-surface', intensity: 6 }`.

In CSS, lay a translucent color over the fill: `background: linear-gradient(var(--hover-color) 0 0) var(--surface-color)`. [Mix fields](../reference/color-definitions.md#mixcolordef)
