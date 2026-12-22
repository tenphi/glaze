# High contrast

Glaze always solves `lightContrast` and `darkContrast`. **Most exporters leave them out until you ask**:

```ts
glaze.configure({ modes: { highContrast: true } });
```

What changes by itself:

- `'AA'` becomes `'AAA'`, `'AA-large'` becomes `'AAA-large'`. APCA floors gain 15 Lc.
- The page becomes pure white or pure black.

What you write as `[normal, high contrast]`:

```ts
theme.colors({
  border: { base: 'surface', tone: ['-10', '-30'] },
  icon: { base: 'surface', tone: '-40', contrast: [3, 4.5] },
});
```

- **Borders need a pair**: in dark high contrast they replace the shadows.
- **Tones, numbers, `intensity` and `value` do not grow** without a pair.
- **Connect it** to `prefers-contrast: more` in [CSS](css.md), `highContrastSelector` in [Tailwind](tailwind.md) or `states.highContrast` in [Tasty](tasty.md).

## A contrast slider

`contrastLevel` moves `light` and `dark` from normal (`0`) to high contrast (`100`). Export again after a change:

```ts
glaze.configure({ contrastLevel: 60 });
const { light, dark } = theme.css();
glaze.configure({ contrastLevel: 'auto' }); // off
```

[Presets, WCAG and APCA](../reference/contrast.md), [level rules](../reference/contrast.md#manual-contrast-level)
