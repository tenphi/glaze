/**
 * `glaze color` (the `glaze:color` agent tool): resolves one color the way
 * `glaze.color()` does, without a theme file: its value, hue, saturation and
 * tone in light, dark and both high-contrast schemes, and, with a base, its
 * contrast in each scheme. With `--backdrop`, a translucent base is measured
 * as painted over it.
 */
import { FORMATS, SCHEMES, inspectColor } from '../measure';
import type {
  ColorScheme,
  GlazeModule,
  InspectedColorToken,
  MeasureFormat,
} from '../measure';
import type { Command } from './shared';
import {
  collectWarnings,
  fail,
  helpOf,
  messageOf,
  parseArgs,
  parseColorArg,
  parseContrast,
  table,
} from './shared';

export const color: Command = {
  name: 'color',
  summary:
    'Resolve one color without a theme, in light, dark and high contrast, and its contrast on a base',
  usage: `<color or inline JSON> [--base <color>] [--backdrop <color>] [--contrast <floor, such as AA, 4.5 or apca:content>] [--format ${FORMATS.join('|')}] [--json]`,
  details: `The color is anything glaze.color() takes:
  a value: hex, rgb(), hsl(), okhsl(), okhst() or oklch()
  inline JSON: a value with overrides, such as '{"from":"#2563eb","tone":40}',
  or a structured color, such as '{"hue":250,"saturation":80,"tone":45}'

--base      the color it sits on. It adapts like glaze.color(<base>), and the
            color is measured against it in each scheme (WCAG and APCA). For a
            translucent base, keep its alpha as in code:
            '{"from":"rgb(220 38 38 / 0.3)","keepAlpha":true}', and add
            --backdrop.
--backdrop  the surface under a translucent base, such as the page. The base
            is painted over it in each scheme, as the browser paints it, and
            the color is measured against that.
--contrast  a floor: AA, AAA, AA-large, AAA-large or a ratio such as 4.5
            (WCAG); apca:content or apca:75 (APCA); or inline JSON. Glaze moves
            the color's tone until the floor is met, and raises the floor in
            high contrast by itself.
--format    how to print colors: ${FORMATS.join(', ')} (default hex)
--json      print the result as JSON

APCA polarity comes from the color's role: text, unless the JSON sets "role".
Exits with 1 when a floor is missed in any scheme.`,
  run,
};

async function run(argv: string[], g: GlazeModule): Promise<number> {
  const { options, positional } = parseArgs(
    argv,
    ['base', 'backdrop', 'contrast', 'format'],
    ['json', 'help'],
  );
  if (options.help || positional.length !== 1) {
    console.log(helpOf(color));
    return options.help ? 0 : 2;
  }
  const format = (options.format ?? 'hex') as MeasureFormat;
  if (!FORMATS.includes(format))
    fail(`--format must be one of ${FORMATS.join(', ')}`);

  let result: InspectedColorToken;
  let warnings: string[];
  try {
    ({ result, warnings } = await collectWarnings(() =>
      inspectColor(g, parseColorArg(positional[0]), {
        base:
          options.base === undefined ? undefined : parseColorArg(options.base),
        backdrop:
          options.backdrop === undefined
            ? undefined
            : parseColorArg(options.backdrop),
        contrast:
          options.contrast === undefined
            ? undefined
            : parseContrast(options.contrast),
        format,
      }),
    ));
  } catch (error) {
    fail(messageOf(error));
  }

  const missed = SCHEMES.filter((s) => result.schemes[s.key].pass === false);
  const unique = [...new Set(warnings)];
  if (options.json) {
    console.log(JSON.stringify({ ...result, warnings: unique }, null, 2));
  } else {
    console.log(render(result, missed, unique));
  }
  return missed.length > 0 ? 1 : 0;
}

function render(
  result: InspectedColorToken,
  missed: typeof SCHEMES,
  warnings: string[],
): string {
  const at = (pick: (scheme: ColorScheme) => string) =>
    SCHEMES.map((s) => pick(result.schemes[s.key]));
  const fixed = (n: number, digits = 1) => Number(n.toFixed(digits)).toString();
  const hasBase = result.schemes.light.base !== undefined;
  const rows = [
    ['', ...SCHEMES.map((s) => s.label)],
    ['color', ...at((s) => s.value)],
    ['  hue', ...at((s) => fixed(s.hue))],
    ['  saturation', ...at((s) => fixed(s.saturation))],
    ['  tone', ...at((s) => fixed(s.tone))],
  ];
  if (hasBase) {
    const cell =
      (metric: 'wcag' | 'apca', digits: number) => (s: ColorScheme) => {
        if (s.translucent) return 'translucent';
        const value = (s[metric] as number).toFixed(digits);
        if (result.metric !== metric || s.pass === undefined) return value;
        return `${s.pass ? '✓' : '✗'} ${value}`;
      };
    rows.push(['base', ...at((s) => s.base as string)]);
    if (result.schemes.light.painted !== undefined) {
      rows.push(['  painted', ...at((s) => s.painted ?? (s.base as string))]);
    }
    rows.push(
      ['  WCAG', ...at(cell('wcag', 2))],
      ['  APCA Lc', ...at(cell('apca', 1))],
    );
  }
  const out = [`role ${result.role}${floorText(result)}`, '', table(rows), ''];
  if (!hasBase) {
    out.push('No base: pass --base <color> to measure contrast.');
  } else if (SCHEMES.some((s) => result.schemes[s.key].translucent)) {
    out.push(
      'A translucent color or base is not measured: pass --backdrop <color> for the surface under a translucent base.',
    );
  } else if (result.metric) {
    out.push(
      missed.length === 0
        ? 'The floor is met in all four schemes.'
        : `The floor is missed in ${missed.map((s) => s.label).join(', ')}.`,
    );
  }
  if (warnings.length > 0) {
    out.push('', 'Glaze warnings:', ...warnings.map((w) => `- ${w}`));
  }
  return out.join('\n').trimEnd();
}

function floorText(result: InspectedColorToken): string {
  if (!result.metric) return '';
  const normal = result.schemes.light.target;
  const high = result.schemes.lightContrast.target;
  const short = (target: number | undefined) =>
    String(Number(target?.toFixed(2)));
  const targets =
    normal === high ? short(normal) : `${short(normal)}, ${short(high)} in HC`;
  return `, floor ${result.metric.toUpperCase()} ≥ ${targets}`;
}
