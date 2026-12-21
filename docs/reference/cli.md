---
title: Command line
description: The glaze command — inspect, color, contrast and audit — with every option and exit code, for people, CI and coding agents.
next: { link: "/getting-started/#working-with-ai-agents", label: Set up your AI agent }
---

The package has a `glaze` command. It checks themes and colors without writing code: it resolves a theme in all four schemes and checks every contrast floor, resolves one color on a base, measures two colors, and finds color math written by hand.

```bash
npx @tenphi/glaze inspect src/theme.ts
npx @tenphi/glaze color '#2563eb' --base '#ffffff' --contrast AA
npx @tenphi/glaze contrast '#333' '#fff'
npx @tenphi/glaze audit src
```

- **Run it by the full package name.** Outside a project with Glaze installed, `npx glaze` installs the unrelated [`glaze`](https://www.npmjs.com/package/glaze) package. In a project with Glaze installed, package scripts can call `glaze` directly.
- **Help.** `glaze --help` lists the commands. `glaze <command> --help` prints a command's options.
- **Coding agents** run the same commands as the harness tools `glaze:inspect`, `glaze:color`, `glaze:contrast` and `glaze:audit`, through [harnesspm](https://www.npmjs.com/package/@harnesspm/cli) 0.24.0 or later. The output and exit codes are the same.
- **To build your own tool**, use the [measuring module](./utilities.md#measuring-module) the commands measure with.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Clean: every floor is met, or nothing was found. |
| `1` | Found something: a missed contrast floor (`inspect`, `color`) or color math written by hand (`audit`). `contrast` never exits with 1. |
| `2` | Bad input or usage: an unknown command or option, a missing argument, a color or theme Glaze can't read. |

So a CI step fails when a floor is missed:

```yaml
- run: npx @tenphi/glaze inspect src/theme.ts
```

## Colors and floors

Every command reads colors the way `glaze.color()` does: hex, `rgb()`, `hsl()`, `okhsl()`, `okhst()` or `oklch()`.

A `--contrast` floor is one of:

- a WCAG preset or ratio: `AA`, `AAA`, `AA-large`, `AAA-large`, `4.5`;
- an APCA preset or Lc: `apca:content`, `apca:75`;
- inline JSON, such as `'{"apca":["content","body"]}'`.

`--format` prints colors as `hex` (the default), `okhsl`, `okhst`, `rgb`, `hsl` or `oklch`. `--json` prints the result as JSON instead of text.

## `glaze inspect`

```
glaze inspect <theme file, module or inline JSON> [--color <part>[,...]] [--theme <name>[,...]] [--format hex|okhsl|okhst|rgb|hsl|oklch] [--json]
```

Resolves a theme or palette in light, dark and high contrast, and measures every color that has a `base` against it, with each floor's verdict and Glaze's warnings.

The theme is one of:

- a JSON file with a `theme.export()` or `palette.export()` snapshot;
- inline JSON, such as `'{"hue":250,"saturation":20,"colors":{...}}'`;
- a JS or TS module, optionally with `#exportName`. Without a name, it takes the default export, else every palette the module exports, else every theme. A TS module needs Node 22.18 or later.

A file or module is a path from the current folder, or a path inside an installed package, such as `@acme/ui/harness/theme.mjs#theme`. Run through harnesspm, it is also looked up from the project's folder.

| Option | Description |
| --- | --- |
| `--color <part>[,...]` | Show only colors whose name contains a part, plus the base each is measured against. A comma list matches any part: `text,border`. |
| `--theme <name>[,...]` | Show only these themes of a palette: `danger,success`. |
| `--format <format>` | How to print colors. |
| `--json` | Print the result as JSON. |

Exits with 1 when a floor is missed in any scheme, among the colors shown. A filtered run prints only the warnings that name a shown color.

## `glaze color`

```
glaze color <color or inline JSON> [--base <color>] [--backdrop <color>] [--contrast <floor, such as AA, 4.5 or apca:content>] [--format hex|okhsl|okhst|rgb|hsl|oklch] [--json]
```

Resolves one color without a theme, as `glaze.color()` resolves it: its value, hue, saturation and tone in each scheme, and its contrast on a base.

The color is a value, or inline JSON: a value with overrides, such as `'{"from":"#2563eb","tone":40}'`, or a structured color, such as `'{"hue":250,"saturation":80,"tone":45}'`.

| Option | Description |
| --- | --- |
| `--base <color>` | The color it sits on. It adapts like `glaze.color(<base>)`, and the color is measured against it in each scheme, with WCAG and APCA. For a translucent base, keep its alpha as in code, `'{"from":"rgb(220 38 38 / 0.3)","keepAlpha":true}'`, and add `--backdrop`. |
| `--backdrop <color>` | The surface under a translucent base, such as the page. The base is painted over it in each scheme, as the browser paints it, and the color is measured against that. |
| `--contrast <floor>` | A floor. Glaze moves the color's tone until the floor is met, and raises the floor in high contrast by itself. |
| `--format <format>` | How to print colors. |
| `--json` | Print the result as JSON. |

APCA polarity comes from the color's role: `text`, unless the JSON sets `"role"`. Exits with 1 when a floor is missed in any scheme.

## `glaze contrast`

```
glaze contrast <text color> <background color> [--json]
```

Measures the WCAG ratio and APCA Lc of a text color on a background, and lists the presets the pair passes. APCA is not symmetric, so the text color comes first. It is [`glaze.contrast()`](./utilities.md#glazecontrasttext-background) on the command line.

## `glaze audit`

```
glaze audit [<file or folder>...] [--json]
```

Finds color math written by hand that Glaze already does, and names the Glaze API to use instead:

- WCAG relative luminance and contrast ratios, sRGB gamma constants, Rec. 601 brightness weights → `glaze.contrast()`, or `base` + `contrast`;
- alpha compositing → `glaze.composite()`, or `base` + `backdrop`;
- hex written byte by byte, or a variant converted to sRGB by hand → `glaze.format(variant, 'hex')`;
- regular expressions for color strings → `glaze.isColor()`, `keepAlpha`.

With no path, it reads the current folder. Folders are walked for script and component files, skipping `node_modules`, builds and dot-folders. A file named on the command line is read whatever its extension.

Each finding is a lead, not a verdict: read the code, and replace it when it is color math Glaze does. Exits with 1 when it finds anything.
