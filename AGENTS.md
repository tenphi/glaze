# AGENTS.md — @tenphi/glaze

For people and agents who **change** Glaze. Those who use it read `docs/llms.txt`.

Glaze is a color theme generator without dependencies, built on OKHST: OKHSL with a **tone** axis on which equal steps have equal contrast. It solves WCAG and APCA contrast for light, dark and high contrast. It is pure math for Node 20+, browsers and edge. Only the `glaze` command line reads files, and the library never imports it.

## Map

| Path | What |
| --- | --- |
| `src/` | The library, one module per responsibility. **The comment at the top of a module is its documentation**: read it before a change, and update it with the change. |
| `src/measure.ts`, `src/cli/` | What the tools measure, and the `glaze` command |
| `docs/*.mdx`, `docs/migration.md`, `docs/reference/` | Docs for people: guides with live examples, upgrades, API |
| `docs/llms.txt`, `docs/agent/` | Docs for agents: an index and a page for each task |
| `docs-site/`, `docs.config.ts`, `astro.config.ts` | The site: home page, components of the live examples, navigation |
| `harness/` | What a project gets through [harnesspm](https://www.npmjs.com/package/@harnesspm/cli): a rule, a skill and four tools |
| `scripts/docs.test.mjs` | Keeps the docs true: see [Docs](#docs) |

### Modules

| Module | Owns |
| --- | --- |
| `index.ts` | Public exports |
| `types.ts` | All public types |
| `glaze.ts` | `glaze()` and its static methods: wiring only |
| `theme.ts`, `palette.ts`, `color-token.ts` | A theme, several themes, a single `glaze.color()` |
| `color-value.ts` | Reading color strings and objects |
| `config.ts` | Global config, overrides, copies, freezing for export |
| `validation.ts` | Checks of color definitions, and their order of resolving |
| `resolver.ts` | Colors in four passes: light, light HC, dark, dark HC |
| `okhst.ts` | Tone math, tone windows, inversion |
| `contrast-solver.ts` | The search for a tone or a mix value, `glaze.contrast()` |
| `lighting.ts` | Shadows, glows, HDR glows |
| `composite.ts` | One color painted over another |
| `roles.ts`, `hc-pair.ts` | Text or surface for APCA; `[normal, high contrast]` pairs |
| `formatters.ts`, `channels.ts`, `format-guard.ts` | Output formats, `splitHue`, their guards |
| `okhsl-color-math.ts` | Color conversions and writers: the only file with color science |
| `serialize.ts` | Snapshot version and checks |
| `warnings.ts`, `errors.ts` | Warnings, each printed once; `GlazeError` |

## Invariants

- **No runtime dependencies**, and no Node import outside `src/cli/`. CI checks the built files.
- **Every error is a `GlazeError`** that says what to write instead. A color that misses its floor or step warns and still resolves.
- **Tone is stored on one scale.** `variant.t` is 0–1 at `REF_EPS`. Steps of shadows and glows are measured at `LIGHTING_EPS`, and nothing else uses it.
- **A floor is measured on the color people see**: its real hue, its `pastel` flag, and for a transparent mix the painted result, as a browser composites it.
- **High contrast does not depend on `contrastLevel`**, and level 100 equals it.
- **No object is shared with a caller.** Config, definitions and snapshots are copied on the way in and out. Read fields by property access, so getters and proxies work.
- **Only `undefined` means unset** in a config field. `null` throws.
- **An HDR value never feeds another color**, and appears in an export only when asked for.
- **One owner for each custom property** under `splitHue`: a collision throws.
- **Raise `GLAZE_EXPORT_VERSION` when a field of a snapshot gets another meaning.** A new optional field needs no new version.

### Keep in step

- `roleOf` in `measure.ts` and `resolveRoleInMap` in `resolver.ts`.
- The `usage` of a tool in `harness/plugin.json` and the first line of `glaze <command> --help`.
- `measure.ts` is public as `@tenphi/glaze/harness/measure`. The text, `--json` and exit codes of the commands are public too. A change to either follows semver.
- `src/` links to `/okhst/#the-drift-check`, `/migration/#30--shadows-and-glows` and `/reference/contrast/#manual-contrast-level` on the site.

### Add a color type

`types.ts` (the `ColorDef` union) → `lighting.ts` (a predicate) → `validation.ts` (references and `topoSort`) → `resolver.ts` (a branch per scheme) → `glaze.test.ts` (pairs, dark, `extend()`) → `docs/reference/color-definitions.md`.

A new method on `glaze` goes into its own module, and `glaze.ts` only connects it.

## Docs

Each fact has one home:

| Where | Holds | Ships in the package |
| --- | --- | --- |
| Guides, `docs/*.mdx` | Why and when, shown on live examples | No, only on the site |
| `docs/reference/` | Exact rules, options and types | Yes |
| `docs/migration.md` | What changed between versions | Yes |
| `docs/agent/` | One task: code to copy, and the mistakes to avoid. `palette.md` is the whole method of building a palette | Yes |

- **Write simply and briefly.** Say it once and link to the rest.
- **A guide does not repeat the reference**, and neither tells the history of a feature.
- **An agent page has complete code that runs without warnings.** It stays under 3 KB, and is listed in `docs/llms.txt`. `palette.md` may take 12 KB: an agent that builds a design system needs all of it, and the site's guide is not in the package. When the method in `docs/methodology.mdx` changes, change it there too. The rule in `harness/` stays under 640 bytes, since every project that uses Glaze loads it. Keep its headings: other packages patch them.
- **The palette has one source**, `docs-site/components/methodology/palette.ts`. The code in `docs/methodology.mdx` and in the agent pages must match it.
- **A shipped page links to a guide by its full URL**, since the guide is not in the package.
- `scripts/docs.test.mjs` runs the agent examples, and checks sizes, links, headings and the palette.
- Before you add a component to the site, read [its README](docs-site/components/README.md).

## Commands

| Command | What |
| --- | --- |
| `pnpm build` | Library, measuring module and command line into `dist/` |
| `pnpm test` | All tests; `pnpm test <pattern>` for some, without `--`, which makes it run all of them |
| `pnpm typecheck` | Library, tests and command line, each with its own `tsconfig` |
| `pnpm lint`, `pnpm format` | ESLint and Prettier over `src/`; `lint:fix`, `format:check` |
| `pnpm check:harness` | Checks `harness/` and the docs it points to |
| `pnpm docs` | The site in development |
| `pnpm build:docs` | The site into `dist/`, over the library: run `pnpm build` again after it |
| `pnpm docs:doctor` | Checks the config and content of the site |

## Code

- TypeScript in strict mode, with `import type` for types. Prettier: single quotes, semicolons, trailing commas, 80 columns.
- Functions, not classes. `GlazeError` is the one exception.
- A test lives next to its module: `*.test.ts` in `src/`, `*.test.mjs` in `scripts/`. `src/hdr.test.ts` compiles real Tasty output, the only use of `@tenphi/tasty` here.
- An unused variable starts with `_`.

## Before you push

[`submit-changes.md`](.cursor/commands/submit-changes.md) has the whole process. At least:

1. `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm test`, and `pnpm check:harness` if you changed the docs or the harness. Fix what fails.
2. **Changeset**: a file in `.changeset/` for every change users can notice, the shipped docs included. `patch`, `minor` or `major`, and one or two sentences for users.
3. **Commit** in the [Conventional Commits](https://www.conventionalcommits.org/) format, with the changeset.
4. **Push** a branch, never `main`.

## Release

- A push to `main` opens a version PR through Changesets. Merging that PR publishes to npm.
- Every push to a PR publishes `0.0.0-snapshot.<sha>`, and a comment gives the install command.
- npm trusts the workflow through the `release` environment (OIDC).
- The repository must allow GitHub Actions to create pull requests. GitHub runs the checks of the version PR only after someone approves them.
- After a release, the workflow tells `tenphi/tasty` to move its website, tasty.style, to the new version. `DISPATCH_TOKEN` is a GitHub token with write access to the contents of `tenphi/tasty`: renew it before it expires. If it fails, a daily run there picks up the release.
