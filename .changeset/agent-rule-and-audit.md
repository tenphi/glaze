---
'@tenphi/glaze': minor
---

For coding agents (through harnesspm): the always-on rule now says to pair runtime colors with `base` + `contrast` (and `backdrop` on a translucent base) and never to write luminance, WCAG ratios, compositing or hex conversion by hand, naming the Glaze APIs to use. New `glaze:audit` tool finds that hand-written color math in files or folders and names the Glaze API that replaces each finding.
