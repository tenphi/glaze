# Glaze colors

## Where colors come from

- Colors that adapt to light, dark and high contrast come from a Glaze theme or palette (`glaze(...)`, `glaze.palette(...)`). Change the theme, not the CSS or tokens exported from it.
- Do not write dark or high-contrast values by hand. Glaze derives them from the light definition.
- To create or change a theme, use the `glaze-theme` skill.

## Checking a theme

- After you change a theme, run `glaze:inspect` on the file that defines it, and fix every ✗ and every Glaze warning it prints. In a large palette, add `--color <part>`.
- To try one color, such as a brand color, before you add it, run `glaze:color <color> --base <surface> --contrast AA`.
- To check two literal colors, run `glaze:contrast <text> <background>`.

## Colors at runtime

- To keep a color known only at runtime (one a user picks, or one from data) readable on another, pair them with `glaze.color({ from, base, contrast })`. For a translucent base, pass it as `glaze.color({ from: fill, keepAlpha: true })` and add `backdrop`. Glaze solves the pair in every scheme.
- Never write luminance, WCAG ratios, sRGB gamma, alpha compositing or hex conversion by hand. Use `glaze.contrast()`, `glaze.composite()`, `glaze.format(variant, 'hex')` and `glaze.isColor()`. `glaze:audit <folder>` finds math written by hand.
