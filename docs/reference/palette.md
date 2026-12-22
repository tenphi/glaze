---
title: Palettes
description: glaze.palette() exports several themes as one set of tokens. Prefixes, the primary theme, collisions and snapshots.
---

A palette exports several [themes](./theme.md) in one call, each under its own prefix:

```ts
import { glaze } from '@tenphi/glaze';

const brand = glaze(280, 80);
brand.colors({
  surface: { tone: 97 },
  'surface-text': { base: 'surface', tone: '-52', contrast: 'AA' },
});

const palette = glaze.palette(
  { brand, danger: brand.extend({ hue: 23 }) },
  { primary: 'brand' },
);

palette.css().light;
// --brand-surface-color, --brand-surface-text-color,
// --surface-color, --surface-text-color,             ← the primary, unprefixed
// --danger-surface-color, --danger-surface-text-color
```

## `glaze.palette(themes, options?)`

| Parameter | Type | Description |
| --- | --- | --- |
| `themes` | `Record<string, GlazeTheme>` | Themes by name. The name is the default prefix, and the order is the output order. |
| `options.primary` | `string` | A theme whose tokens are also written without a prefix. |

The palette keeps the theme instances, so a later change to a theme shows in the next export.

## Palette members

| Member | Description |
| --- | --- |
| `palette.list()` | Theme names |
| `palette.theme(name)` | One theme, or `undefined` |
| `palette.themes()` | A copy of the theme map |
| `palette.primary` | The primary theme's name |
| `palette.export(override?)` | A [snapshot](#paletteexportoverride--glazepalettefromdata) |
| `palette.css()`, `tailwind()`, `tasty()`, `tokens()`, `json()`, `dtcg()`, `dtcgResolver()` | The [theme exporters](./output.md), for all themes at once |

## `GlazePaletteExportOptions`

Every exporter but `json()` takes these next to its own options:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `prefix` | `boolean \| Record<string, string>` | `true` | `true` is `<theme>-`. A map renames some prefixes, and the others keep `<theme>-`. `false` writes none. |
| `primary` | `string \| false` | The palette's | Another primary for this call, or none. |

```ts
palette.tokens({ prefix: { brand: 'b-' } }); // 'b-surface', 'surface', 'danger-surface'
palette.tokens({ primary: false }); // 'brand-surface', 'danger-surface'
```

- **`json()`** groups by theme name, so it has no prefix and no primary.
- **`css()` and `tasty()`** have no `name` option: each theme's hue variable is named after the theme.

### Collisions

When two themes write the same key, the **first one wins** and Glaze warns about each skipped token. A theme's prefixed tokens come first, then its unprefixed copies when it is the primary, then the next theme.

With `prefix: false`, also pass `primary: false`, or the primary collides with itself.

## `splitHue` in palettes

[`splitHue`](./output.md#hue-channel-splitting-splithue) gives every theme its own hue variable (`--brand-hue`, `--danger-hue`), and colors with their own hue get a prefixed one (`--brand-accent-hue`). The unprefixed copies of the primary use the same variables. Two variables with one name throw: rename the color or the theme, or change the prefix.

## HDR in palettes

[HDR values](./output.md#hdr-output) follow the same prefixes, primary and collision rules.

## `palette.export(override?)` / `glaze.paletteFrom(data)`

```ts
const data = palette.export();
// { kind: 'palette', version: 2, primary: 'brand', themes: { brand: {…}, danger: {…} } }

const restored = glaze.paletteFrom(JSON.parse(JSON.stringify(data)));
restored.theme('brand');
```

Each theme is stored as its [`theme.export()`](./theme.md#themeexportoverride), and `override` is passed on to every one. `paletteFrom()` throws on data of [another kind or a newer version](./index.md#kind-and-version), and names the theme an error comes from.
