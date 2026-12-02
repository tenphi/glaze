---
'@tenphi/glaze': minor
---

New `keepAlpha` option on `glaze.color({ from, … })`: it keeps a color string's alpha (`'#7a4dbf80'`, `'rgb(… / 0.5)'`) as the token's `opacity`, with no "alpha dropped" warning, so a translucent color adapts to dark mode and stays translucent. An explicit `opacity` still wins, and the option survives `export()` / `glaze.colorFrom()`.
