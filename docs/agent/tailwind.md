# Tailwind CSS v4

```ts
const css = theme.tailwind({
  modes: { highContrast: true },
  darkSelector: '@media (prefers-color-scheme: dark)',
  highContrastSelector: '@media (prefers-contrast: more)',
});
// Write it to theme.css, imported after `@import "tailwindcss";`
```

`surface` becomes `--color-surface`, so `bg-surface`, `text-surface-text` and `border-border` work.

- **Do not write `dark:` variants for these colors.** The variables change by themselves.
- **Classes instead of system settings**: leave the selectors out. The defaults are `.dark` and `.high-contrast`.
- **Shadows**: `shadow-[0_1px_2px_-0.5px_var(--color-shadow-sm)]`.
- **A palette**: `palette.tailwind({ prefix: { default: '' } })` gives `bg-danger-surface`. [Names](names.md)

[All options](../reference/output.md#tailwindoptions)
