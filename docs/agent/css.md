# CSS variables

Write this to a file at build time and import it. `surface` becomes `--surface-color`.

```ts
const css = theme.css(); // or palette.css({ prefix: { default: '' } })

export const stylesheet = `
:root { color-scheme: light; ${css.light} }
@media (prefers-contrast: more) { :root { ${css.lightContrast} } }
@media (prefers-color-scheme: dark) { :root { color-scheme: dark; ${css.dark} } }
@media (prefers-color-scheme: dark) and (prefers-contrast: more) {
  :root { ${css.darkContrast} }
}`;
```

- **Keep the order.** Dark high contrast is last.
- **A manual toggle**: use `:root[data-theme='dark']` instead of the media query, and set the attribute before the first paint.
- **`css()` always returns all four schemes** and ignores `modes`.
- **Names**: `suffix: ''` gives `--surface`.
- **`format`**: `'oklch'` by default, `'rgb'`, `'hsl'` or `'hex'`.

Never edit the generated file. [All options](../reference/output.md#cssoptions)
