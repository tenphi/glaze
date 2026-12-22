---
name: glaze-theme
description: Build a color palette for a design system, or create or change a Glaze theme, and check it in light, dark and high contrast. Use when building a palette, adding or changing colors, tokens, a dark mode, a high-contrast mode, a status theme or a brand color with @tenphi/glaze, or when fixing a contrast problem or a Glaze warning.
---

# Creating or changing a Glaze theme

The pages below are in the Glaze docs folder that the harnesspm block of `AGENTS.md` names.

1. **Read.** For a new palette, a design system or a rewrite of one: all of `agent/palette.md`, and follow its steps, from what to collect to the final check. For less: `agent/colors.md`, then the one page for the task: `buttons.md`, `shadows.md`, `layers.md` (hover, selected, tints), `brand.md`, `status.md`, `more-colors.md` (charts, code, a second brand), `dark-area.md`, `dark.md`, `contrast.md`. The rest are in `llms.txt`.
2. **Find the theme**: `rg 'glaze\(|glaze\.palette\(|\.extend\('`. Reuse a color that already has the meaning you need.
3. **Change the definition.** Write the light color as a step from its `base`, with a `contrast` floor if people read it. Keep the exporter the app uses.
4. **Check it**: `npx -y @harnesspm/cli run glaze:inspect <file> --color <part>`. Fix each ✗ and each warning with `agent/fix.md`, and run it again until it exits with 0. High contrast counts.
5. **Look at it** in light, dark and high contrast when the app can run.
6. **Report** what changed, and any color that moved without being asked for.

To try a color before you edit: `npx -y @harnesspm/cli run glaze:color '#2563eb' --base '#ffffff' --contrast AA`.
