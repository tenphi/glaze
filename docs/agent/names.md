# Names for several themes

```ts
const palette = glaze.palette({ default: theme, danger: theme.extend({ hue: 23 }) });

palette.tokens({ prefix: { default: '' } }); // surface, danger-surface
palette.tokens(); // default-surface, danger-surface
```

- **Use `prefix: { default: '' }`**: the main theme without a prefix, the others with `<name>-`. Pass it to every exporter.
- **An old name to keep**: put the same theme in the palette twice, `{ primary: brand, purple: brand }`.
- **`primary: 'brand'`** writes a theme twice, with and without its prefix. Do not combine it with an empty prefix.
- **`json()`** has no prefix. It groups by theme.
- **Two equal names**: the first theme wins and Glaze warns. Fix the prefix.

[Palette options](../reference/palette.md#glazepaletteexportoptions)
