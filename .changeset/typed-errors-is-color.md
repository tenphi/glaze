---
'@tenphi/glaze': minor
---

Every error the library throws is now a `GlazeError` (a new named export that extends `Error`; the agent tools' measuring module, `@tenphi/glaze/harness/measure`, keeps plain `Error`s), so a `catch` can tell bad input from a bug with `instanceof` instead of matching the message. Input of the wrong JavaScript type at a public entry point (`glaze.color(null)`, `glaze.configure(null)`, an unknown `format` name) now throws a `GlazeError` instead of a `TypeError`. New `glaze.isColor(value)` checks whether a value is a color `glaze.color()` accepts, without throwing or warning.
