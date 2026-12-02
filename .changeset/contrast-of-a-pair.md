---
'@tenphi/glaze': minor
---

New `glaze.contrast(text, background)` measures two colors in one call and returns `{ wcag, apca }`: the WCAG 2 ratio and the signed APCA Lc, scored the way the contrast solver scores them. Each side is a color value or a resolved variant (read with its `pastel` flag). No more hand-written luminance math to check a pair.
