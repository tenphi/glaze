---
'@tenphi/glaze': minor
---

New `glaze` command line, for people and CI: `npx @tenphi/glaze inspect src/theme.ts` resolves a theme or palette in light, dark and high contrast and checks every contrast floor, `glaze color` resolves one color and its contrast on a base, `glaze contrast` measures two colors, and `glaze audit` finds color math written by hand. They take the options, and print the text and `--json`, of the harness tools. Exit codes: 0 clean, 1 found something (a missed floor, color math), 2 bad input, so a CI step fails on a missed floor. Always run it as `npx @tenphi/glaze`: `npx glaze` outside a project with Glaze installs an unrelated package. See the new Command line reference page.
