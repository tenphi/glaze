# Status themes

Extend the default theme with another hue. Do not define `danger-*` colors by hand.

```ts
const tinted = { surface: { tone: 96, saturation: 0.8 } };

const palette = glaze.palette({
  default: theme,
  success: theme.extend({ hue: 157, colors: tinted }),
  danger: theme.extend({ hue: 23, colors: tinted }),
  warning: theme.extend({ hue: 84, colors: tinted }),
});

palette.css({ prefix: { default: '' } }).light; // --surface-color, --danger-surface-color, …
```

- **Every color of the default theme comes along** with the new hue, and every floor is solved again: `danger-accent-surface` is the danger button, `danger-surface` with `danger-surface-text` a notice.
- **`inherit: false`** in the default theme keeps out what only it needs: surface ladder, border, shadows, scrim. A color that is inherited needs its `base` inherited too.
- **Override per theme** with `colors`, as `tinted` does.
- **A `darkHue` on the default theme is inherited.** Set another one in each `extend()`.

Use the disabled colors and the button shadows of the default theme for every status. [`extend()`](../reference/theme.md#themeextendoptions), [names and prefixes](names.md)
