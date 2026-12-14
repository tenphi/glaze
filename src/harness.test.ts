/**
 * The agent tools in harness/, which run the `glaze` command line: their
 * measurements must agree with the solver, so a ✗ from `glaze:inspect` means
 * what a Glaze warning means.
 */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '../package.json';
import * as g from './index';
import * as measure from './measure';
import {
  filterThemes,
  inspectColor,
  inspectTheme,
  measurePair,
  missesOf,
  roleOf,
  themesFromSnapshot,
} from './measure';
import {
  AUDIT_RULES,
  auditPaths,
  auditText,
  filesUnder,
} from './cli/audit-rules';
import { main } from './cli/main';
import {
  listOf,
  parseColorArg,
  parseContrast,
  resolveModule,
} from './cli/shared';

const { glaze } = g;

function harnessTheme(hue: number) {
  const theme = glaze({ hue, saturation: 20 });
  theme.colors({
    surface: { tone: 97 },
    'surface-text': {
      base: 'surface',
      tone: 12,
      contrast: { apca: 'content' },
    },
    hint: { base: 'surface', tone: 40, contrast: 'AA' },
    'accent-fill': { tone: 52, mode: 'fixed' },
    'accent-fill-text': {
      base: 'accent-fill',
      tone: 100,
      mode: 'fixed',
      contrast: 'AA',
    },
  });
  return theme;
}

describe('harness tools', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('measures a literal pair with WCAG and APCA', () => {
    const pair = measurePair(g, '#777777', '#ffffff');
    expect(pair.wcag).toBeCloseTo(4.48, 2);
    expect(pair.passes.wcag).toMatchObject({ AA: false, 'AA-large': true });
    expect(pair.apca).toBeGreaterThan(60);
    expect(pair.passes.apca.content).toBe(true);
    // APCA is not symmetric: light text on a dark background is negative.
    expect(measurePair(g, '#ffffff', '#000000').apca).toBeLessThan(0);
  });

  it('marks a floor as missed exactly where the solver warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const result = inspectTheme(g, harnessTheme(251), 'default');

    const text = result.colors.find((c) => c.name === 'surface-text')!;
    expect(text.contrast).toMatchObject({ base: 'surface', metric: 'apca' });
    expect(text.contrast!.schemes.light).toMatchObject({
      target: 60,
      pass: true,
    });
    expect(text.contrast!.schemes.lightContrast).toMatchObject({
      target: 75,
      pass: true,
    });

    const misses = missesOf([result]);
    expect(misses.map((m) => `${m.color} ${m.scheme}`)).toEqual([
      'accent-fill-text light HC',
      'accent-fill-text dark HC',
    ]);
    const warned = warn.mock.calls.map((call) => String(call[0]));
    expect(warned).toEqual([
      expect.stringContaining(
        '"accent-fill-text" cannot meet WCAG 7.00 in lightContrast',
      ),
      expect.stringContaining(
        '"accent-fill-text" cannot meet WCAG 7.00 in darkContrast',
      ),
    ]);
  });

  it('measures APCA with the polarity of the role, like the solver', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const theme = glaze({ hue: 200, saturation: 10 });
    theme.colors({
      label: { tone: 20 },
      'chip-surface': { base: 'label', tone: 25, contrast: { apca: 75 } },
    });
    const chip = inspectTheme(g, theme, 'x').colors.find(
      (c) => c.name === 'chip-surface',
    )!;
    expect(chip.contrast!.role).toBe('surface');
    // The solver lands just past the floor (+0.5 Lc) when it can reach it…
    expect(chip.contrast!.schemes.light.value).toBeCloseTo(75.5, 1);
    // …and reports the same measurement as the tool when it cannot.
    const got = /got ([\d.]+)/.exec(String(warn.mock.calls[0]![0]))![1];
    expect(chip.contrast!.schemes.dark.value!.toFixed(2)).toBe(got);
    expect(chip.contrast!.schemes.dark.pass).toBe(false);
  });

  it('gives colors the roles the resolver gives them', () => {
    const defs = {
      canvas: { tone: 97 },
      'accent-surface-hover': { base: 'canvas', tone: '-4' },
      note: { base: 'canvas', tone: 20 },
      chip: { base: 'note', tone: 90 },
    } as const;
    // By name, else the opposite of the base's role, else text.
    expect(roleOf(g, 'canvas', defs, true)).toBe('surface');
    expect(roleOf(g, 'accent-surface-hover', defs, true)).toBe('surface');
    expect(roleOf(g, 'note', defs, true)).toBe('text');
    expect(roleOf(g, 'chip', defs, true)).toBe('surface');
    expect(roleOf(g, 'canvas', defs, false)).toBe('text');
    expect(roleOf(g, 'note', defs, false)).toBe('surface');
  });

  it('reads theme and palette snapshots', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const theme = harnessTheme(252);
    expect(themesFromSnapshot(g, theme.export(), 'mine')).toEqual([
      ['mine', expect.anything()],
    ]);
    const palette = glaze.palette({
      default: theme,
      danger: theme.extend({ hue: 20 }),
    });
    const themes = themesFromSnapshot(g, palette.export());
    expect(themes.map(([name]) => name)).toEqual(['default', 'danger']);
    expect(() => themesFromSnapshot(g, [])).toThrow(/snapshot/);
  });

  it('resolves one color in every scheme, keeping a value exact in light', () => {
    const color = inspectColor(g, '#2563eb');
    expect(color.role).toBe('text');
    expect(color.metric).toBeUndefined();
    expect(color.schemes.light).toMatchObject({ value: '#2563eb', alpha: 1 });
    expect(color.schemes.light.tone).toBeCloseTo(47.6, 1);
    expect(color.schemes.light.hue).toBeCloseTo(262.9, 1);
    // Dark is lighter; without a base, nothing is measured.
    expect(color.schemes.dark.tone).toBeGreaterThan(color.schemes.light.tone);
    expect(color.schemes.dark.wcag).toBeUndefined();
  });

  it('measures a color against its base in every scheme, like the solver', () => {
    const color = inspectColor(g, '#2563eb', {
      base: '#ffffff',
      contrast: 'AA',
    });
    expect(color.metric).toBe('wcag');
    expect(color.schemes.light).toMatchObject({
      base: '#ffffff',
      target: 4.5,
      pass: true,
    });
    expect(color.schemes.lightContrast.target).toBe(7);
    // In light the pair is the literal pair glaze:contrast measures.
    expect(color.schemes.light.wcag).toBeCloseTo(
      measurePair(g, '#2563eb', '#ffffff').wcag,
      6,
    );
    // The base adapts: it is dark in the dark schemes.
    expect(color.schemes.dark.base).not.toBe('#ffffff');
    for (const scheme of measure.SCHEMES) {
      expect(color.schemes[scheme.key].pass).toBe(true);
    }

    // APCA: the solver lands 0.5 Lc past the floor, and the tool sees it.
    const apca = inspectColor(
      g,
      { from: '#aaaaaa', contrast: { apca: 'content' } },
      { base: '#ffffff' },
    );
    expect(apca.metric).toBe('apca');
    expect(apca.schemes.light.apca).toBeCloseTo(60.5, 1);
    expect(apca.schemes.lightContrast.target).toBe(75);
  });

  it('measures a translucent base as painted over its backdrop', () => {
    const color = inspectColor(
      g,
      { from: '#ffffff', contrast: 'AA' },
      {
        base: { from: 'rgb(220 38 38 / 0.3)', keepAlpha: true },
        backdrop: '#ffffff',
      },
    );
    // The base keeps its alpha; the pair is measured on the painted pink.
    expect(color.schemes.light.base).toBe('#dc26264d');
    expect(color.schemes.light.painted).toBe('#f5bebe');
    for (const scheme of measure.SCHEMES) {
      const entry = color.schemes[scheme.key];
      expect(entry.translucent).toBeUndefined();
      expect(entry.pass).toBe(true);
    }
    expect(color.schemes.light.wcag).toBeCloseTo(
      measurePair(g, color.schemes.light.value, '#f5bebe').wcag,
      1,
    );

    // A backdrop the input brings along counts too.
    const fill = glaze.color({ from: 'rgb(220 38 38 / 0.3)', keepAlpha: true });
    const own = inspectColor(g, {
      from: '#ffffff',
      base: fill,
      backdrop: '#ffffff',
      contrast: 'AA',
    });
    expect(own.schemes.dark.painted).toBe(color.schemes.dark.painted);

    // Without a backdrop, a translucent base is not measured.
    const blind = inspectColor(g, '#ffffff', {
      base: { from: 'rgb(220 38 38 / 0.3)', keepAlpha: true },
    });
    expect(blind.schemes.light).toMatchObject({ translucent: true });
    expect(blind.schemes.light.painted).toBeUndefined();

    // A raw string base drops its alpha, as glaze.color() does: measured
    // opaque, and the backdrop has nothing to paint.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const raw = inspectColor(g, '#000000', {
        base: '#ffffff80',
        backdrop: '#000000',
      });
      expect(raw.schemes.light.translucent).toBeUndefined();
      expect(raw.schemes.light.painted).toBeUndefined();
      expect(raw.schemes.light.wcag).toBeCloseTo(21, 3);
    } finally {
      warn.mockRestore();
    }
  });

  it('marks a floor the solver cannot meet, and takes tokens', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    // No tone reaches 7:1 on a mid gray.
    const base = glaze.color('#777777');
    const color = inspectColor(
      g,
      glaze.color({ from: '#336699', base, contrast: 'AAA' }),
    );
    expect(color.schemes.light.base).toBe('#777777');
    expect(color.schemes.light.pass).toBe(false);
    expect(color.schemes.light.wcag).toBeLessThan(7);
    expect(warn).toHaveBeenCalled();
  });

  it('filters themes and colors, keeping the base of each color', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const theme = harnessTheme(253);
    const all = [
      inspectTheme(g, theme, 'default'),
      inspectTheme(g, theme.extend({ hue: 20 }), 'danger'),
    ];
    const names = (themes: measure.InspectedTheme[]) =>
      themes.map((t) => `${t.name}: ${t.colors.map((c) => c.name).join(' ')}`);

    expect(names(filterThemes(all, { colors: ['hint'] }))).toEqual([
      'default: surface hint',
      'danger: surface hint',
    ]);
    expect(
      names(
        filterThemes(all, {
          themes: ['danger'],
          colors: ['#accent-fill-text', 'hint'],
        }),
      ),
    ).toEqual(['danger: surface hint accent-fill accent-fill-text']);
    expect(filterThemes(all, {})).toBe(all);
    expect(() => filterThemes(all, { themes: ['nope'] })).toThrow(
      /no theme named "nope". Themes: default, danger/,
    );
    expect(() => filterThemes(all, { colors: ['zzz'] })).toThrow(
      /no color name contains "zzz"/,
    );
  });

  it('reads command-line colors, floors and lists', () => {
    expect(parseContrast('AA')).toBe('AA');
    expect(parseContrast('4.5')).toBe(4.5);
    expect(parseContrast('apca:content')).toEqual({ apca: 'content' });
    expect(parseContrast('APCA:75')).toEqual({ apca: 75 });
    expect(parseContrast('wcag:AAA')).toEqual({ wcag: 'AAA' });
    expect(parseContrast('{"apca":["content","body"]}')).toEqual({
      apca: ['content', 'body'],
    });
    expect(parseColorArg('#2563eb')).toBe('#2563eb');
    expect(parseColorArg('{"from":"#2563eb","tone":40}')).toEqual({
      from: '#2563eb',
      tone: 40,
    });
    expect(() => parseColorArg('{bad')).toThrow(/invalid JSON/);
    expect(listOf('text, border,,')).toEqual(['text', 'border']);
    expect(listOf(undefined)).toEqual([]);
  });

  it('resolves a module argument as a file or a path inside a package', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'glaze-resolve-')));
    const write = (path: string, text: string) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    try {
      write('app/theme.mjs', '');
      write('app/src/theme.json', '{}');
      // Hoisted above the app, as in a monorepo.
      write(
        'node_modules/@acme/ui/package.json',
        JSON.stringify({
          name: '@acme/ui',
          exports: { './theme': './dist/theme.mjs' },
        }),
      );
      write('node_modules/@acme/ui/dist/theme.mjs', '');
      write('node_modules/@acme/ui/harness/theme.mjs', '');
      const app = join(root, 'app');

      expect(resolveModule('theme.mjs', [app])).toBe(join(app, 'theme.mjs'));
      expect(resolveModule('./src/theme.json', [app])).toBe(
        join(app, 'src/theme.json'),
      );
      expect(resolveModule(join(app, 'theme.mjs'), [app])).toBe(
        join(app, 'theme.mjs'),
      );
      // Listed in the package's exports.
      expect(resolveModule('@acme/ui/theme', [app])).toBe(
        join(root, 'node_modules/@acme/ui/dist/theme.mjs'),
      );
      // Not listed: found in the node_modules folders above.
      expect(resolveModule('@acme/ui/harness/theme.mjs', [app])).toBe(
        join(root, 'node_modules/@acme/ui/harness/theme.mjs'),
      );
      // From the next folder when the first has no such package.
      expect(resolveModule('@acme/ui/harness/theme.mjs', [tmpdir(), app])).toBe(
        join(root, 'node_modules/@acme/ui/harness/theme.mjs'),
      );

      expect(() => resolveModule('./missing.mjs', [app])).toThrow(
        `cannot find ./missing.mjs in ${app}`,
      );
      expect(() => resolveModule('@acme/ui/missing.mjs', [app])).toThrow(
        `cannot find @acme/ui/missing.mjs: it is not a file in ${app}, nor a module of a package installed in ${app}`,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('exports the measuring module, with its types, and the glaze bin', () => {
    // tsdown builds both from src/ (tsdown.config.ts), with generated types.
    expect(pkg.exports['./harness/measure']).toEqual({
      types: './dist/measure.d.mts',
      default: './dist/measure.mjs',
    });
    // The package's only bin, so `npx @tenphi/glaze` runs it.
    expect(pkg.bin).toEqual({ glaze: './dist/cli.mjs' });
    expect(Object.keys(measure).sort()).toEqual([
      'FORMATS',
      'SCHEMES',
      'WCAG_PRESETS',
      'filterThemes',
      'formatVariant',
      'inspectColor',
      'inspectTheme',
      'kindOf',
      'measurePair',
      'missesOf',
      'parseColor',
      'roleOf',
      'themesFromObject',
      'themesFromSnapshot',
    ]);
  });
});

describe('glaze:audit', () => {
  const rulesIn = (text: string): string[] => [
    ...new Set(auditText(text).map((f) => f.rule)),
  ];

  it.each<[string, string]>([
    ['wcag-luminance', 'const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;'],
    [
      'wcag-luminance',
      'const ys = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;',
    ],
    [
      'srgb-gamma',
      'const lin = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;',
    ],
    ['wcag-ratio', 'return (hi + 0.05) / (lo + 0.05);'],
    ['wcag-ratio', 'return (0.05 + hi) / (0.05 + lo);'],
    ['rec601-luma', 'const yiq = 0.299 * r + 0.587 * g + 0.114 * b;'],
    ['rec601-luma', 'const yiq = (r * 299 + g * 587 + b * 114) / 1000;'],
    ['alpha-composite', 'const c = fg * alpha + bg * (1 - alpha);'],
    ['alpha-composite', 'const c = top * a + under * (1 - a);'],
    ['hex-format', "const hex = n.toString(16).padStart(2, '0');"],
    ['hex-format', "const hex = ('0' + c.toString(16)).slice(-2);"],
    ['hex-format', "const hex = ('00' + c.toString(16)).substr(-2);"],
    ['hex-format', 'const css = `#${r.toString(16)}${g.toString(16)}`;'],
    [
      'hex-format',
      "const hex = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);",
    ],
    [
      'variant-srgb',
      'const hex = srgbToHex(okhslToSrgb(h, s, variantToOkhsl(v).l));',
    ],
    ['color-parse', 'const RE = /^rgba?\\(\\s*(\\d+)/;'],
    ['color-parse', 'const HEX = /^#?([0-9a-f]{6})$/i;'],
    ['color-parse', 'const HEX = /^#([A-Fa-f0-9]{6})$/;'],
    ['color-parse', 'const HEX = /^#([a-fA-F0-9]{3}){1,2}$/;'],
    ['color-parse', 'new RegExp("^hsla?\\\\(");'],
  ])('finds %s in %s', (rule, line) => {
    expect(rulesIn(line)).toEqual([rule]);
  });

  it.each([
    'el.style.opacity = String(1 - opacity);',
    'const fade = 0.1 - alpha;',
    'const ratio = (a + 0.05) * 2;',
    'export const timeout = 0.114;',
    'const k = 12.92;',
    'const id = digest.toString(16);',
    'const id = Math.random().toString(16).slice(2);',
    'const id = Math.random().toString(16).substr(2, 8);',
    'const short = hash.toString(16).substring(0, 7);',
    "const accent = '#a587bf', hover = '#f114ab';",
    'const icon = \'<path d="M114 2L299 40Z"/>\';',
    'const gap = spacing299 + color114;',
  ])('finds nothing in %s', (line) => {
    expect(auditText(line)).toEqual([]);
  });

  it('gives every rule what it finds and the API to use', () => {
    for (const rule of AUDIT_RULES) {
      expect(rule.finds.length).toBeGreaterThan(0);
      expect(rule.use).toMatch(/glaze\./);
    }
  });

  it('needs two constants of a formula before it flags one', () => {
    expect(auditText('export const timeout = 0.114;')).toEqual([]);
    expect(auditText('const k = 12.92;')).toEqual([]);
    expect(auditText('const a = 0.299;\nconst b = 0.587;')).toHaveLength(2);
    // Longer numbers that contain a constant are not it.
    expect(auditText('const x = 10.2126, y = 0.71523;')).toEqual([]);
  });

  it('reports a 1-based line and column, in reading order', () => {
    const findings = auditText(
      "const hex = n.toString(16).padStart(2, '0');\nconst w = bg * (1 - opacity);",
    );
    expect(findings).toEqual([
      {
        line: 1,
        column: 14,
        match: '.toString(16).padStart(2',
        rule: 'hex-format',
      },
      {
        line: 2,
        column: 14,
        match: '* (1 - opacity)',
        rule: 'alpha-composite',
      },
    ]);
  });

  it('walks folders for source files, skipping dependencies and builds', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'glaze-audit-')));
    try {
      const write = (path: string, text: string) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
      };
      const math = 'const y = 0.2126 * r + 0.7152 * g;';
      write('src/a.ts', math);
      write('src/b.vue', 'const w = bg * (1 - alpha);');
      write('src/c.css', math);
      write('src/d.min.js', math);
      write('node_modules/x/index.js', math);
      write('dist/index.js', math);
      write('.cache/x.js', math);
      expect(filesUnder([root]).map((f) => f.slice(root.length + 1))).toEqual([
        'src/a.ts',
        'src/b.vue',
      ]);
      // A file named on the command line is read whatever its extension.
      expect(filesUnder([join(root, 'src/c.css')])).toHaveLength(1);
      expect(
        auditPaths([root]).map((f) => [f.file.slice(root.length + 1), f.rule]),
      ).toEqual([
        ['src/a.ts', 'wcag-luminance'],
        ['src/a.ts', 'wcag-luminance'],
        ['src/b.vue', 'alpha-composite'],
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('harness manifest', () => {
  const HARNESS = fileURLToPath(new URL('../harness/', import.meta.url));
  const plugin = JSON.parse(
    readFileSync(join(HARNESS, 'plugin.json'), 'utf8'),
  ) as {
    name: string;
    extensions: {
      'dev.harnesspm': {
        scripts: Record<
          string,
          {
            bin: string;
            args: string[];
            description?: string;
            usage?: string;
          }
        >;
      };
    };
  };

  it('runs every tool as a glaze command, with the usage its --help prints', async () => {
    // `harnesspm help <tool>` prints the manifest's usage without running the
    // command, so it must say what the command's own --help says.
    const scripts = Object.entries(plugin.extensions['dev.harnesspm'].scripts);
    expect(scripts.map(([name]) => name)).toEqual([
      'inspect',
      'color',
      'contrast',
      'audit',
    ]);
    for (const [name, script] of scripts) {
      expect(script.bin).toBe('glaze');
      expect(script.args).toEqual([name]);
      const lines: string[] = [];
      const log = vi
        .spyOn(console, 'log')
        .mockImplementation((...args: unknown[]) => {
          lines.push(args.join(' '));
        });
      try {
        expect(await main([name, '--help'])).toBe(0);
      } finally {
        log.mockRestore();
      }
      expect(lines.join('\n').split('\n')[0]).toBe(
        `Usage: glaze ${name} ${script.usage}`,
      );
    }
  });
});
