# Save and restore a theme

`export()` saves the definitions as JSON, for a theme editor, a database or a config file:

```ts
const saved = JSON.stringify(theme.export());

const data = JSON.parse(saved);
const restored = glaze.isThemeExport(data) ? glaze.themeFrom(data) : theme;
restored.css();
```

| Save | Check | Restore |
| --- | --- | --- |
| `theme.export()` | `glaze.isThemeExport()` | `glaze.themeFrom()` |
| `palette.export()` | `glaze.isPaletteExport()` | `glaze.paletteFrom()` |
| `token.export()` | `glaze.isColorTokenExport()` | `glaze.colorFrom()` |

- **`css()`, `tokens()` and `json()` cannot be restored.** They are resolved colors.
- **The config is frozen**: a restored theme looks the same after a later `glaze.configure()`. `modes`, `states` and a global `contrastLevel` are not saved.
- **User data can be broken**: restoring or resolving it throws a `GlazeError`.
- **`glaze inspect file.json`** checks a snapshot.

[Versions](../reference/index.md#authoring-snapshots-and-versioning)
