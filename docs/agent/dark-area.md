# An area that is always dark

A sidebar or a footer that is dark in light too. It is a theme of its own, with the same names. Everything in it is `fixed` and steps **up** from its surface.

```ts
const sidebar = theme.extend({
  colors: {
    surface: { tone: 8, saturation: 0.3, mode: 'fixed' }, // 5–15, lower is darker
    'surface-2': { base: 'surface', tone: ['+2', '+4'], saturation: 0.3, mode: 'fixed' },
    'surface-3': { base: 'surface', tone: ['+4', '+8'], saturation: 0.3, mode: 'fixed' },
    'surface-text': { base: 'surface', tone: '+84', saturation: 0.1, contrast: 'AA', mode: 'fixed' },
    'surface-text-soft': { base: 'surface-3', tone: '+64', saturation: 0.1, contrast: 'AA', mode: 'fixed' },
    'surface-text-soft-2': { base: 'surface-3', tone: '+52', saturation: 0.1, contrast: 'AA', mode: 'fixed' },
    border: { base: 'surface', tone: ['+10', '+30'], saturation: 0.175, mode: 'fixed' },
    'accent-text': { base: 'surface-3', tone: '+49', contrast: 'AA', mode: 'fixed' },
    'accent-icon': { base: 'surface-3', tone: '+40', contrast: 3, mode: 'fixed' },
    focus: { base: 'surface-3', tone: '+40', contrast: 3, mode: 'fixed' },
    'disabled-text': { base: 'surface', tone: ['+23', '+28'], saturation: 0.3, mode: 'fixed' },
    'disabled-surface': { base: 'surface', tone: '+3.5', saturation: 0.3, mode: 'fixed' },
    'disabled-fill': { base: 'surface', tone: ['+9', '+13'], saturation: 0.3, mode: 'fixed' },
    hover: { type: 'mix', base: 'surface', target: 'surface-text', value: 6, blend: 'transparent' },
    pressed: { type: 'mix', base: 'surface', target: 'surface-text', value: 12, blend: 'transparent' },
    'shadow-sm': { type: 'shadow', bg: 'surface', intensity: 6 },
    'shadow-accent': { type: 'shadow', bg: 'surface', fg: 'accent-surface', intensity: 6, tuning: { objectInfluence: 1 } },
  },
});

// The same variables, set again inside the area: buttons, fields and links in it need no other CSS
const css = sidebar.css();
export const sidebarCss = `
.sidebar { color-scheme: dark; ${css.light} }
@media (prefers-contrast: more) { .sidebar { ${css.lightContrast} } }
@media (prefers-color-scheme: dark) { .sidebar { ${css.dark} } }
@media (prefers-color-scheme: dark) and (prefers-contrast: more) { .sidebar { ${css.darkContrast} } }`;
```

- **Never put a page color on it**: `accent-text` of the page is unreadable there.
- **Add it to `glaze.palette()`** as `sidebar`, so `inspect` checks it. Exported from there, its colors are `sidebar-surface` and so on, for Tasty and Tailwind.
- **Status colors on it** come from `sidebar.extend({ hue: 23 })`.
