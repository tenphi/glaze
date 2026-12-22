# JavaScript values and design tokens

```ts
theme.tokens({ format: 'hex' }).dark.surface; // '#222226', grouped by scheme
theme.json({ format: 'hex' }).surface.dark; // the same, grouped by color
theme.resolve().get('surface').dark; // { h, s, t, alpha }, numbers

const { light, dark } = theme.dtcg(); // W3C design tokens, one document per scheme
theme.dtcgResolver(); // the same in one document
```

- **Charts, maps, canvas**: `tokens({ format: 'hex' })`, picked by the current scheme. Use `'rgb'` when a floor must hold exactly, since hex rounds.
- **Figma, Style Dictionary, Tokens Studio**: write each `dtcg()` document to its own `<scheme>.tokens.json`. A scheme that is turned off is `undefined`.
- **High contrast** needs `modes: { highContrast: true }`.
- **To save a theme and load it again**, use [`export()`](snapshots.md), not these.
- **One color** as a string: `glaze.format(variant, 'hex')`.

[Every exporter](../reference/output.md)
