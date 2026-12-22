# More colors

Add these to the [palette](palette.md) only when the product needs them.

## Text on several surfaces

A floor holds only on its `base`. When soft text, links or icons also lie on `surface-2` or `surface-3`, base them on the last surface they reach. They then pass on all of them.

```ts
theme.colors({
  'surface-3': { base: 'surface', tone: ['-4', '-8'], saturation: 0.1 }, // now inherited, as a base must be
  'surface-text-soft': { base: 'surface-3', tone: '-64', saturation: 0.2, contrast: 'AA', inherit: false },
  'surface-text-soft-2': { base: 'surface-3', tone: '-52', saturation: 0.2, contrast: 'AA', inherit: false },
  'accent-text': { base: 'surface-3', tone: '-49', contrast: 'AA' },
  'accent-icon': { base: 'surface-3', tone: '-40', contrast: 3 },
  focus: { base: 'surface-3', tone: '-40', contrast: 3, inherit: false },
});
```

## Charts, code, field borders

Same tone, another `hue`: no series looks more important than the next one.

```ts
theme.colors({
  'chart-1': { base: 'surface', hue: 280, tone: '-45', contrast: 3, inherit: false },
  'chart-2': { base: 'surface', hue: 200, tone: '-45', contrast: 3, inherit: false },
  'chart-3': { base: 'surface', hue: 75, tone: '-45', contrast: 3, inherit: false },
  'code-keyword': { base: 'surface-2', hue: 348, tone: '-49', contrast: 'AA', inherit: false },
  'code-string': { base: 'surface-2', hue: 157, tone: '-49', contrast: 'AA', inherit: false },
  'field-border': { base: 'surface', tone: '-40', saturation: 0.175, contrast: [3, 4.5], inherit: false },
});
```

Use `field-border` instead of `border` on text fields when the product must pass an accessibility audit: WCAG 1.4.11 asks for 3:1, and `border` is a quiet line of 1.3:1.

## A second brand

One more theme: `teal: theme.extend({ hue: 190 })` in `glaze.palette()`. It gives `teal-accent-surface`, `teal-accent-text` and the rest.
