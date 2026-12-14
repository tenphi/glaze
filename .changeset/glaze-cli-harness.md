---
'@tenphi/glaze': minor
---

For coding agents (through harnesspm): `glaze:inspect`, `glaze:color`, `glaze:contrast` and `glaze:audit` now run the `glaze` command, with the same options, output and exit codes. They need harnesspm 0.24.0 or later, which runs a package's own bin: with an older harnesspm the tools don't run, so update `@harnesspm/cli`. `@tenphi/glaze/harness/measure` keeps its exports and signatures, now built with generated types, and throws `GlazeError` (still an `Error`) on bad input.
