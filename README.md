<p align="center">
  <img src="assets/glaze.svg" width="128" height="128" alt="Glaze logo">
</p>

<h1 align="center">Glaze</h1>

<p align="center">
  <a href="https://github.com/tenphi/okhst">OKHST</a>-based color theme generator with WCAG and APCA contrast solving
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tenphi/glaze"><img src="https://img.shields.io/npm/v/@tenphi/glaze.svg" alt="npm version"></a>
  <a href="https://github.com/tenphi/glaze/actions/workflows/ci.yml"><img src="https://github.com/tenphi/glaze/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/tenphi/glaze/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tenphi/glaze.svg" alt="license"></a>
</p>

---

Write each color once, as a distance from another color. Glaze works out **light**,
**dark** and **high contrast**, and keeps text readable in all of them.

📖 [glaze.tenphi.me](https://glaze.tenphi.me): guides with live examples, and the API
reference.

## Quick start

```bash
pnpm add @tenphi/glaze
```

```ts
import { glaze } from '@tenphi/glaze';

const theme = glaze(280, 80); // hue, saturation

theme.colors({
  surface: { tone: 100, saturation: 0.1 },
  'surface-text': { base: 'surface', tone: '-98', saturation: 0.2, contrast: 'AA' },
  border: { base: 'surface', tone: ['-10', '-30'], saturation: 0.175 },

  // A button: the white label is the base, and the fill gets darker until it reads
  'accent-surface-text': { tone: 100, saturation: 0, mode: 'fixed' },
  'accent-surface': {
    base: 'accent-surface-text',
    tone: '-49',
    contrast: 'AA',
    mode: 'fixed',
  },
});

const { light, dark, lightContrast, darkContrast } = theme.css();
// light: '--surface-color: oklch(1 0 0); --surface-text-color: oklch(...); ...'

const danger = theme.extend({ hue: 23 }); // the same rules in red
```

- **`tone`** goes from 0, black, to 100, white. A string such as `'-98'` is a step from
  the `base`. Equal steps look equally strong anywhere on the scale.
- **Dark mode turns the scale around.** `mode: 'fixed'` keeps a color, such as a brand
  fill, from turning.
- **`contrast` is a floor.** A color moves only where it misses the floor. In high
  contrast `'AA'` rises to `'AAA'`.
- **`[normal, high contrast]`** gives a value for each.

[Build a first theme](https://glaze.tenphi.me/getting-started/), or go straight to a
[complete palette](https://glaze.tenphi.me/methodology/) with button states, disabled
controls and shadows.

## What is in it

- 🌗 **Four schemes** from one definition, and a
  [contrast slider](https://glaze.tenphi.me/schemes/#manual-contrast-level) between
  normal and high contrast.
- 🔎 **[WCAG 2 and APCA](https://glaze.tenphi.me/contrast/)**, solved on the real color.
- 🌫️ **[Shadows and glows](https://glaze.tenphi.me/shadows-and-glows/)** that look the
  same on every surface, and [HDR glows](https://glaze.tenphi.me/hdr/) for native apps.
- 🎨 **[Mixes](https://glaze.tenphi.me/mixes/)**, opaque and transparent.
- 📦 **[Exports](https://glaze.tenphi.me/exporting/)**: CSS, Tailwind v4,
  [Tasty](https://tasty.style), JSON and W3C design tokens, in `oklch`, `rgb`, `hsl` or
  hex.
- 🪶 **No dependencies.** Node.js 20+, browsers and edge, ESM and CJS, typed.

It is built on [OKHST](https://glaze.tenphi.me/okhst/), a color space with a scale made
for contrast.

## Command line

```bash
npx @tenphi/glaze inspect src/theme.ts
npx @tenphi/glaze color '#2563eb' --base '#fff' --contrast AA
npx @tenphi/glaze contrast '#333' '#fff'
npx @tenphi/glaze audit src
```

- `inspect` prints every color in all four schemes and checks every floor.
- `color` tries one color without a theme.
- `contrast` measures a pair.
- `audit` finds color math written by hand.

They exit with 1 when they find a problem, so they work in CI. Use the full package name:
`npx glaze` is another package. [All options](https://glaze.tenphi.me/reference/cli/)

## Coding agents

The package ships documentation made for agents: a page for each task, all under 3 KB,
so an agent reads only what it needs. With
[harnesspm](https://www.npmjs.com/package/@harnesspm/cli) it finds them by itself,
together with a skill and the commands above as tools:

```bash
npm i -D @harnesspm/cli
```

```bash
npx -y @harnesspm/cli init
```

Add `"trust": { "@tenphi/glaze": true }` to `harnesspm.json` to let the agent run the
tools. Without harnesspm, point your agent to `node_modules/@tenphi/glaze/docs/llms.txt`.

## Contributing

[`AGENTS.md`](https://github.com/tenphi/glaze/blob/main/AGENTS.md) describes the source
tree and the checks to run.

## License

[MIT](https://github.com/tenphi/glaze/blob/main/LICENSE)
