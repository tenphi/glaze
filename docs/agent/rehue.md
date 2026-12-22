# Change the hue in CSS

For a product where each customer picks a hue, without running Glaze again:

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze(240, 60, { pastel: true });
theme.colors({
  surface: { tone: 97, saturation: 0.2 },
  accent: { base: 'surface', tone: '-45', contrast: 'AA' },
});

theme.css({ splitHue: true, name: 'brand' }).light;
// --brand-hue: 240; --surface-color: oklch(0.97 0.0017 var(--brand-hue)); …
```

Then set `--brand-hue` on `:root`, where the colors are declared.

- **Needs `pastel: true` and `format: 'oklch'`**, or it throws. Pastel colors are softer: every hue can show them.
- **Contrast holds closely, not exactly.** When a floor must hold, run Glaze with the new hue.
- **Colors with `from` or a fixed `hue`** keep their hue, and so do shadows and mixes.
- **`splitHue … twice`** means two names collide: rename the color or change `name`.

[Rules](../reference/output.md#hue-channel-splitting-splithue)
