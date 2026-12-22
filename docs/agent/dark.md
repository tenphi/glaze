# Dark mode

Dark is on by default and needs no definitions. Change how it comes out, never the exported values.

| Wrong in dark | Fix |
| --- | --- |
| A brand button turns pale or dark | `mode: 'fixed'` on the fill and on its label |
| A scrim or logo changes | `mode: 'static'` |
| The whole scheme is too dark or too harsh | `glaze.configure({ darkTone: [18, 92] })`, OKHSL lightness, default `[15, 95]` |
| Colors look too vivid or dull | `darkDesaturation`, default `0.1`, or `darkSaturation` on the seed |
| The hue looks off, such as yellow or blue | `darkHue` on the seed or on one color |
| A step is too small | A larger `tone`. A dark step is about 0.87 of the light one. |

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze({ hue: 280, saturation: 80, darkHue: 270, darkSaturation: 60 });
theme.colors({
  surface: { tone: 100, saturation: 0.1 },
  'chart-1': { base: 'surface', tone: '-45', hue: 84, darkHue: 78, contrast: 3 },
});
```

- **There is no way to write a separate dark tone.** If a color needs one, its `base` or `mode` is probably wrong.
- **Per theme**: `glaze(280, 80, { darkTone: [18, 92] })`.
- **Light only**: `modes: { dark: false }` in the exporter.
- **A manual toggle** is a selector around the exported dark block: see [CSS](css.md), [Tailwind](tailwind.md), [Tasty](tasty.md).

[Mapping formulas](../reference/configuration.md#scheme-mapping)
