---
'@tenphi/glaze': minor
---

Contrast against a translucent base: a `glaze.color()` token's new `backdrop` option (next to `base`) paints a translucent base over the surface under it in each scheme, as the browser composites it, and solves `contrast` and relative `tone` against that painted color. New `glaze.composite(top, bottom)` returns the opaque color one variant paints over another. The `glaze:color` tool takes `--backdrop`, keeps the alpha of `--base`, and reports the painted base.
