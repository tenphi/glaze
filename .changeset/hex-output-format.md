---
'@tenphi/glaze': minor
---

New `'hex'` color format: `glaze.format(variant, 'hex')` returns `#rrggbb`, or `#rrggbbaa` when the color is translucent, and `tokens()`, `tasty()`, `json()`, `css()` and `tailwind()` accept `format: 'hex'` on themes, palettes and color tokens. Use it for consumers that parse only hex, such as d3-color, mapbox-gl or canvas.
