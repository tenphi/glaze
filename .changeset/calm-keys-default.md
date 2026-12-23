---
'@tenphi/glaze': minor
---

`tasty()` and `token()` write the default state as `_` instead of `''`, as Tasty 4 does. Tokens passed to Tasty's `configure()` keep their colors. Code that reads `['']` needs `._`, and in Tasty 3 a Glaze color that overrides a base style needs the `''` key: see the 3.6 notes in the migration guide.
