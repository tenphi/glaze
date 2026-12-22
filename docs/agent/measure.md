# Measure and format

```ts
import { glaze } from '@tenphi/glaze';

glaze.contrast('#777777', '#ffffff'); // { wcag: 4.48, apca: 71.1 }, text first
glaze.isColor('red'); // false, no named colors

const fill = glaze.color({ from: '#ff000080', keepAlpha: true }).resolve();
const page = glaze.color('#ffffff').resolve();
const painted = glaze.composite(fill.light, page.light); // what you see
glaze.format(painted, 'hex'); // '#ff7f7f'
```

| By hand | Use |
| --- | --- |
| Luminance, WCAG ratio, APCA | `glaze.contrast(text, background)` |
| Black or white text on a color | A token with [`base` and `contrast`](runtime.md) |
| Alpha blending | `glaze.composite(top, bottom)` |
| Hex or `rgb()` strings | `glaze.format(variant, 'hex')` |
| A regular expression for colors | `glaze.isColor(value)` |

- A **variant** is one scheme of a resolved color: `token.resolve().dark`, `theme.resolve().get('text').dark`. Compare variants of the same scheme.
- `contrast()` reads both colors as opaque. Composite a translucent one first.
- To check a theme, run [`inspect`](tools.md) instead of writing a test for each pair.

[Color math and the solver](../reference/utilities.md)
