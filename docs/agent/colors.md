# Color rules

To build a whole palette, read [Build a palette](palette.md) instead.

Find the theme first: `rg 'glaze\(|glaze\.palette\(|\.extend\('`. Change definitions there, never the CSS or tokens exported from it.

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze(280, 80); // brand hue, strongest saturation
theme.colors({
  surface: { tone: 100, saturation: 0.1 },
  'surface-text': { base: 'surface', tone: '-98', saturation: 0.2, contrast: 'AA' },
  border: { base: 'surface', tone: ['-10', '-30'], saturation: 0.175 },
  'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
  'accent-surface': { base: 'accent-surface-text', tone: '-49', contrast: 'AA', mode: 'fixed' },
});
```

- **Write the light color only.** Glaze makes dark and high contrast from it.
- **Step from a `base`.** Only the page surface gets an absolute `tone` (0–100, `100` is white in light). `'-10'` is 10 tones darker in light and lighter in dark.
- **`base` is what the color lies on.** Add `contrast` when people read it: `'AA'` for text, `3` for icons and focus rings. Borders, hovers and disabled colors get none.
- **Keep the tone you want.** A floor moves only a color that misses it.
- **`mode: 'fixed'`** for brand fills and the label on them, so they do not invert in dark. Leave it out elsewhere.
- **`saturation`** is a share of the seed, 0–1.
- **`[normal, high contrast]`** when a step should grow in high contrast. `'AA'` rises to `'AAA'` by itself, steps and numbers do not.
- **End names with the kind of color**: `-text`, `-surface`, `-border`.

Then run `npx @tenphi/glaze inspect <file>` and [fix every ✗](fix.md). [All fields](../reference/color-definitions.md#regularcolordef)
