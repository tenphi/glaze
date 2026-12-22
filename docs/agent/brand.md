# Exact brand color

Seed the theme from the brand color, and use `from` where the exact value must appear:

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze.fromHex('#2f5bff'); // takes its hue and saturation
theme.colors({
  surface: { tone: 100, saturation: 0.1 },
  logo: { from: '#2f5bff', mode: 'static' }, // the same in every scheme
  'brand-text': { base: 'surface', from: '#2f5bff', contrast: 'AA' },
  'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
  'accent-surface': { base: 'accent-surface-text', from: '#2f5bff', contrast: 'AA', mode: 'fixed' },
});
```

- **In light, `from` is exact.** Dark and high contrast adapt it. `mode: 'static'` keeps it everywhere.
- **A floor still wins.** A brand color too light for its white label or for text gets darker there. The logo does not move.
- **To keep a light fill exact** (yellow, lime), solve the label instead:

```ts
theme.colors({
  'accent-surface': { from: '#ffd400', mode: 'fixed' },
  'accent-surface-text': { base: 'accent-surface', tone: 'max', mode: 'fixed', contrast: ['AA', 'AA'] },
});
```

- **Try it before editing**: `npx @tenphi/glaze color '#2f5bff' --base '#fff' --contrast AA`.

If the exact value is not required, use the palette's [`accent-surface`](palette.md#3-the-palette) with the brand's hue: it always fits a white label. [`from` rules](../reference/color-definitions.md#from)
