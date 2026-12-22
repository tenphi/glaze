# Glaze colors

## Where colors come from

- Before you add or change a color, read `agent/colors.md`. For a palette or a design system, read all of `agent/palette.md`. Change the Glaze theme, not the CSS or tokens exported from it.
- Never write dark or high-contrast values by hand.

## Checking a theme

- After a change, run `glaze:inspect <file>` and fix every ✗ and warning. `glaze:color` tries one color.

## Colors at runtime

- Pair colors users pick with `glaze.color({ from, base, contrast })`: `agent/runtime.md`.
- Never write luminance, contrast, blending or hex math by hand: `agent/measure.md`. `glaze:audit` finds it.
