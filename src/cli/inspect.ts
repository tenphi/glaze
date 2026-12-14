/**
 * `glaze inspect` (the `glaze:inspect` agent tool): resolves a Glaze theme or
 * palette in all four schemes and measures every color that has a `base`
 * against it. Exits with 1 when a `contrast` floor is missed, so it also
 * works as a check.
 */
import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { GlazePalette, GlazeTheme } from '../index';
import {
  FORMATS,
  SCHEMES,
  filterThemes,
  inspectTheme,
  kindOf,
  missesOf,
  themesFromObject,
  themesFromSnapshot,
} from '../measure';
import type {
  ContrastPair,
  GlazeModule,
  InspectedTheme,
  MeasureFormat,
  Miss,
  SchemeResult,
} from '../measure';
import type { Command } from './shared';
import {
  collectWarnings,
  fail,
  helpOf,
  listOf,
  messageOf,
  parseArgs,
  resolveModule,
  table,
} from './shared';

export const inspect: Command = {
  name: 'inspect',
  summary:
    'Resolve a theme or palette in light, dark and high contrast, and check every contrast floor',
  usage: `<theme file, module or inline JSON> [--color <part>[,...]] [--theme <name>[,...]] [--format ${FORMATS.join('|')}] [--json]`,
  details: `The theme is one of:
  a JSON file with a theme.export() or palette.export() snapshot
  inline JSON, such as '{"hue":250,"saturation":20,"colors":{...}}'
  a JS or TS module, optionally with #exportName. Without a name: its default
  export, else every palette it exports, else every theme. TS needs Node 22.18+.
A file or module is a path from the current folder, or a path inside an
installed package, such as @acme/ui/harness/theme.mjs#theme.

--color   show only colors whose name contains this part, plus the base each
          is measured against. A comma list matches any part: text,border
--theme   show only these themes of a palette, by name: danger,success
--format  how to print colors: ${FORMATS.join(', ')} (default hex)
--json    print the result as JSON

Exits with 1 when a contrast floor is missed in any scheme, among the colors
shown.`,
  run,
};

async function run(argv: string[], g: GlazeModule): Promise<number> {
  const { options, positional } = parseArgs(
    argv,
    ['color', 'theme', 'format'],
    ['json', 'help'],
  );
  if (options.help || positional.length !== 1) {
    console.log(helpOf(inspect));
    return options.help ? 0 : 2;
  }
  const format = (options.format ?? 'hex') as MeasureFormat;
  if (!FORMATS.includes(format))
    fail(`--format must be one of ${FORMATS.join(', ')}`);

  // Glaze reports unmet floors and drift with console.warn, also while a
  // module is imported, so collect them from the start.
  let themes: InspectedTheme[] = [];
  let total = 0;
  let warnings: string[];
  try {
    ({ warnings } = await collectWarnings(async () => {
      const subjects = await load(g, positional[0]);
      const all = subjects.map(([name, theme]) =>
        inspectTheme(g, theme, name, format),
      );
      total = all.reduce((sum, theme) => sum + theme.colors.length, 0);
      themes = filterThemes(all, {
        themes: listOf(options.theme),
        colors: listOf(options.color),
      });
    }));
  } catch (error) {
    fail(messageOf(error));
  }

  const misses = missesOf(themes);
  const shownNames = new Set(
    themes.flatMap((t) => t.colors.map((c) => c.name)),
  );
  const filtered = options.color !== undefined || options.theme !== undefined;
  // A filtered run keeps the warnings that name a color it shows.
  const unique = [...new Set(warnings)].filter(
    (w) =>
      !filtered ||
      [...w.matchAll(/"([^"]+)"/g)].some((m) => shownNames.has(m[1])),
  );
  const hidden = new Set(warnings).size - unique.length;
  if (options.json) {
    console.log(JSON.stringify({ themes, misses, warnings: unique }, null, 2));
  } else {
    console.log(render(themes, misses, unique, total, hidden));
  }
  return misses.length > 0 ? 1 : 0;
}

async function load(
  g: GlazeModule,
  arg: string,
): Promise<[string, GlazeTheme][]> {
  if (arg.trim().startsWith('{')) return themesFromSnapshot(g, JSON.parse(arg));
  const hash = arg.lastIndexOf('#');
  const file = hash > 0 ? arg.slice(0, hash) : arg;
  const exportName = hash > 0 ? arg.slice(hash + 1) : undefined;
  // From the caller's folder first, then from the project harnesspm's `-C`
  // names.
  const folders = [process.cwd(), process.env.HARNESSPM_PROJECT_DIR].filter(
    (folder): folder is string => !!folder,
  );
  const path = resolveModule(file, folders);
  if (extname(path) === '.json') {
    const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return themesFromSnapshot(g, data, basename(path, '.json'));
  }
  const mod = (await import(pathToFileURL(path).href)) as Record<
    string,
    unknown
  >;
  const themeOrPalette = (value: unknown) => value as GlazeTheme | GlazePalette;
  if (exportName !== undefined) {
    if (!kindOf(mod[exportName])) {
      fail(`${file} has no theme or palette export "${exportName}"`);
    }
    return themesFromObject(themeOrPalette(mod[exportName]), exportName);
  }
  if (kindOf(mod.default))
    return themesFromObject(themeOrPalette(mod.default), 'default');
  const found = Object.entries(mod).filter(([, value]) => kindOf(value));
  const palettes = found.filter(([, value]) => kindOf(value) === 'palette');
  const chosen = palettes.length > 0 ? palettes : found;
  if (chosen.length === 0) {
    fail(
      `${file} exports no Glaze theme or palette. Name one with ${file}#name.`,
    );
  }
  return chosen.flatMap(([name, value]) =>
    themesFromObject(themeOrPalette(value), name),
  );
}

/** A seed to one decimal: a hue taken from a color is not a round number. */
function round(value: number): number {
  return Number(value.toFixed(1));
}

function number(metric: 'wcag' | 'apca', value: number): string {
  return metric === 'apca' ? value.toFixed(1) : value.toFixed(2);
}

function floorLabel(pair: ContrastPair): string {
  const normal = pair.schemes.light.target;
  const high = pair.schemes.lightContrast.target;
  const metric = pair.metric.toUpperCase();
  if (normal === undefined && high === undefined) return `${metric}, no floor`;
  const short = (target: number | undefined) =>
    String(Number(target?.toFixed(2)));
  const targets =
    normal === high ? short(normal) : `${short(normal)}/${short(high)}`;
  return `${metric} ≥ ${targets}`;
}

function cell(pair: ContrastPair, result: SchemeResult): string {
  if (result.translucent) return 'translucent';
  const value = number(pair.metric, result.value as number);
  if (result.pass === undefined) return value;
  return `${result.pass ? '✓' : '✗'} ${value}`;
}

function render(
  themes: InspectedTheme[],
  misses: Miss[],
  warnings: string[],
  total: number,
  hidden: number,
): string {
  const out: string[] = [];
  let floors = 0;
  const shown = themes.reduce((sum, theme) => sum + theme.colors.length, 0);
  if (shown < total) {
    out.push(`Showing ${shown} of ${total} colors.`, '');
  }
  for (const theme of themes) {
    if (theme.colors.length === 0) continue;
    out.push(
      `${theme.name} (hue ${round(theme.hue)}, saturation ${round(theme.saturation)})`,
      '',
    );
    const rows = [['color', '', ...SCHEMES.map((s) => s.label)]];
    for (const color of theme.colors) {
      rows.push([color.name, '', ...SCHEMES.map((s) => color.values[s.key])]);
      const pair = color.contrast;
      if (!pair) continue;
      floors += SCHEMES.filter(
        (s) => pair.schemes[s.key].pass !== undefined,
      ).length;
      rows.push([
        `  vs ${pair.base}`,
        floorLabel(pair),
        ...SCHEMES.map((s) => cell(pair, pair.schemes[s.key])),
      ]);
    }
    out.push(table(rows), '');
  }
  if (floors === 0) {
    out.push('No contrast floors among these colors.');
  } else if (misses.length === 0) {
    out.push(`All ${floors} contrast floors are met.`);
  } else {
    out.push(`${misses.length} of ${floors} contrast floors are missed:`);
    for (const m of misses) {
      out.push(
        `- ${m.theme} ${m.color}, ${m.scheme}: ${m.metric.toUpperCase()} ${number(m.metric, m.value)} < ${number(m.metric, m.target)}`,
      );
    }
  }
  if (warnings.length > 0) {
    out.push('', 'Glaze warnings:', ...warnings.map((w) => `- ${w}`));
  }
  if (hidden > 0) {
    out.push('', `${hidden} more Glaze warnings are about colors not shown.`);
  }
  return out.join('\n');
}
