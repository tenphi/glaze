---
'@tenphi/glaze': minor
---

Every error Glaze throws is now a `GlazeError` (a new named export that extends `Error`), so a `catch` can tell bad input from a bug with `instanceof` instead of matching the message. New `glaze.isColor(value)` checks whether `glaze.color()` accepts a value, without throwing or warning. A color string's alpha component is now read as strictly as its other components: one that isn't a number, a percentage or `none` throws instead of being dropped.
