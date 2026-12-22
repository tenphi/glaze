# Colors users pick

A color known only at runtime, readable in every scheme:

```ts
import { glaze } from '@tenphi/glaze';

function badge(input) {
  if (!glaze.isColor(input)) return undefined;
  const fill = glaze.color({ from: input, mode: 'fixed' });
  const text = glaze.color({ from: '#ffffff', base: fill, mode: 'fixed', contrast: ['AA', 'AA'] });
  return { fill: fill.json(), text: text.json() }; // { light, dark } each
}

badge('#ffd400').text.light; // dark text, since white cannot be read on yellow
```

- **`['AA', 'AA']`**: every color can carry text at 4.5:1. Not every color reaches the 7:1 that `'AA'` asks for in high contrast.
- **`base` is what it lies on**: another token or a color value. The floor holds in light, dark and high contrast.
- **As text on your page**: `glaze.color({ from: input, base: '#ffffff', contrast: 'AA' })`.
- **A translucent fill** needs the surface under it:

```ts
const cell = glaze.color({ from: 'rgb(220 38 38 / 0.3)', keepAlpha: true });
const cellText = glaze.color({ from: '#111111', base: cell, backdrop: '#ffffff', contrast: 'AA' });
```

- **Pass the real page color** as `base` or `backdrop`. A plain value adapts to dark like any token.
- **A whole theme from one color**: `glaze.fromHex(input)`, then `colors()`.
- **Output**: `token.css({ name: 'badge' })`, `token.json({ format: 'hex' })`, `token.tasty()`.

Never compute luminance or pick black or white by hand. `npx @tenphi/glaze audit src` finds such code. [Token options](../reference/color-tokens.md#glazecoloroverrides)
