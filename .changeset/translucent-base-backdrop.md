---
'@tenphi/glaze': minor
---

Contrast against a translucent base: a `glaze.color()` token's new `backdrop` option (next to `base`) paints a translucent base over the surface under it in each scheme, as the browser composites it, and solves `contrast` and relative `tone` against that painted color. Pass the base as a token that keeps its alpha, such as `glaze.color({ from: fill, keepAlpha: true })`. New `glaze.composite(top, bottom)` returns the opaque color one variant paints over another. The measuring module's `inspectColor` (`@tenphi/glaze/harness/measure`) takes `backdrop` and reports the painted base as `painted`, and the `glaze:color` tool takes `--backdrop`.
