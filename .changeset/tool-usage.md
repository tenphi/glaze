---
'@tenphi/glaze': patch
---

The harness tools declare their usage, so `harnesspm help glaze:<tool>` shows their arguments and options without running them. `glaze:inspect`, `glaze:color` and `glaze:audit` declare exit 1 as an answer (a missed floor, or color math found), not a failure. Each tool's `--help` now names its accepted formats and inputs on the first line.
