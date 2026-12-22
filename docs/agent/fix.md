# Missed floors and warnings

Run `npx @tenphi/glaze inspect <file>`. A ✗ is a missed floor. The line shows the color, its base and the scheme.

| Problem | Fix |
| --- | --- |
| `cannot meet WCAG 4.50` | Even black or white is not enough: the **base** has a middle tone. Move the base, not the text. For a fill under a label, base the fill on the label, as in [buttons](buttons.md). |
| Missed only in high contrast | `'AA'` asks for 7 there. Move the base. If the base must keep its color, as with a brand fill, write `['AA', 'AA']`. |
| `mix … cannot meet` | Mix toward a color further from the base, or lower the floor. |
| The color lands on the other side of its base | The side you asked for has no room. Step the other way, or set `autoFlip: false`. |
| `cannot reach a …-tone step` | Nothing is lighter than white or darker than black. Lower the `intensity`. |
| `"contrast" without "base"` | Add the color it lies on. |
| `both "contrast" and "opacity"` | Use a transparent [mix](layers.md) with a floor. |
| `alpha component dropped` | `opacity` in a theme, `keepAlpha: true` on a token. |
| `collides with theme` | Set [prefixes](names.md). |

- **Do not delete a floor or raise the tone until it passes by luck.** Check that `base` is the color really behind it.
- **Do not silence the warning.** It names a pair people cannot read.
- Disabled colors, borders and decoration need no floor: remove one that was added there.

[Every error and warning](../reference/configuration.md#validation)
