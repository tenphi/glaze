---
'@tenphi/glaze': patch
---

The `bin` path in `package.json` is written as `dist/cli.mjs`, without `./`. npm 11 normalized it when publishing and logged `"bin[glaze]" script name dist/cli.mjs was invalid and removed`, although it kept the bin. The `glaze` command is the same.
