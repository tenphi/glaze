# Commands

```sh
npx @tenphi/glaze inspect src/theme.ts --color accent
npx @tenphi/glaze color '#2563eb' --base '#ffffff' --contrast AA
npx @tenphi/glaze contrast '#333333' '#ffffff'
npx @tenphi/glaze audit src
```

| Command | Answers | Exits with 1 |
| --- | --- | --- |
| `inspect <file>` | What every color is in the four schemes, and which floors are missed | A floor is missed |
| `color <color>` | Where Glaze puts one color, before you edit a file | The floor is missed |
| `contrast <text> <background>` | WCAG and APCA of two colors | Never |
| `audit <folder>` | Color math written by hand, and what replaces it | It finds some |

- **`inspect` reads** a JS or TS module that exports a theme or palette (`theme.ts#name` picks one), a snapshot file, or inline JSON. TypeScript needs Node 22.18+. In a big palette add `--color <part>` or `--theme <name>`.
- **With harnesspm** they are `glaze:inspect`, `glaze:color`, `glaze:contrast` and `glaze:audit`: `npx -y @harnesspm/cli run glaze:inspect <file>`.
- **Never `npx glaze`**: it installs an unrelated package.
- **In CI**: `inspect` fails the step on a missed floor. `--json` gives data.

[All options](../reference/cli.md)
