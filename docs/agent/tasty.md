# Tasty

Register the colors as tokens in the module that configures Tasty:

```ts
import { configure } from '@tenphi/tasty';

glaze.configure({
  states: { dark: '@dark', highContrast: '@hc' },
  modes: { highContrast: true },
});

configure({
  states: {
    '@dark': '@root(scheme=dark) | (!@root(scheme) & @media(prefers-color-scheme: dark))',
    '@hc': '@root(contrast=more) | (!@root(contrast) & @media(prefers-contrast: more))',
  },
  tokens: theme.tasty(), // or palette.tasty({ prefix: { default: '' } })
});
```

Then `fill: '#surface'`, `color: '#surface-text'`, `border: '#border'`, and `#accent-surface.5` for half opacity.

- **System settings only**: leave out both `states`. The defaults are media queries.
- **With `@dark`**, `data-scheme="dark"` on `<html>` selects a scheme by hand. The names in `glaze.configure()` and `configure()` must match.
- **Do not write `@dark` in component styles** to change these colors.
- **Do not sort the keys** of a token: a later state wins.

[All options](../reference/output.md#tastyoptions)
