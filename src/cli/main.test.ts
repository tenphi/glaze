/**
 * The `glaze` command line, run in-process on the source: each command's
 * text and `--json` output, and its exit codes (0 clean, 1 found something,
 * 2 bad input).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { glaze } from '../index';
import { main } from './main';

interface Run {
  code: number;
  out: string;
  err: string;
}

/** Runs `glaze <argv>` and collects what it prints. */
async function run(...argv: string[]): Promise<Run> {
  const out: string[] = [];
  const err: string[] = [];
  const line =
    (into: string[]) =>
    (...args: unknown[]) => {
      into.push(args.join(' '));
    };
  const log = vi.spyOn(console, 'log').mockImplementation(line(out));
  const error = vi.spyOn(console, 'error').mockImplementation(line(err));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const code = await main(argv);
    return { code, out: out.join('\n'), err: err.join('\n') };
  } finally {
    log.mockRestore();
    error.mockRestore();
    warn.mockRestore();
  }
}

const THEME = JSON.stringify({
  hue: 250,
  saturation: 60,
  colors: {
    surface: { tone: 97 },
    text: { base: 'surface', tone: 20, contrast: 'AAA' },
  },
});

// A fixed color can't move, so its floor stays missed.
const MISSED = JSON.stringify({
  hue: 250,
  saturation: 60,
  colors: {
    surface: { tone: 50 },
    text: { base: 'surface', tone: 52, contrast: 21, mode: 'fixed' },
  },
});

describe('glaze', () => {
  it('lists the commands', async () => {
    const help = await run('--help');
    expect(help.code).toBe(0);
    for (const name of ['inspect', 'color', 'contrast', 'audit']) {
      expect(help.out).toMatch(new RegExp(`^  ${name} `, 'm'));
    }
    expect(help.out).toContain('npx @tenphi/glaze <command>');
    expect((await run()).code).toBe(2);
  });

  it('exits with 2 on an unknown command or option', async () => {
    const unknown = await run('nope');
    expect(unknown.code).toBe(2);
    expect(unknown.err).toContain('unknown command "nope"');
    const option = await run('contrast', '#333', '#fff', '--bogus');
    expect(option.code).toBe(2);
    expect(option.err).toBe('glaze: unknown option --bogus');
  });
});

describe('glaze inspect', () => {
  it('prints every scheme and exits with 0 when every floor is met', async () => {
    const result = await run('inspect', THEME);
    expect(result.code).toBe(0);
    expect(result.out).toContain('theme (hue 250, saturation 60)');
    expect(result.out).toMatch(/^color\s+light\s+dark\s+light HC\s+dark HC$/m);
    expect(result.out).toMatch(/^ {2}vs surface {2}WCAG ≥ 7 /m);
  });

  it('prints JSON', async () => {
    const result = await run('inspect', THEME, '--json', '--format', 'oklch');
    expect(result.code).toBe(0);
    const { themes } = JSON.parse(result.out);
    expect(themes[0].colors.map((c: { name: string }) => c.name)).toEqual([
      'surface',
      'text',
    ]);
    expect(themes[0].colors[1].contrast.base).toBe('surface');
    expect(themes[0].colors[0].values.light).toMatch(/^oklch\(/);
  });

  it('exits with 1 on a missed floor', async () => {
    const result = await run('inspect', MISSED);
    expect(result.code).toBe(1);
    expect(result.out).toContain('4 of 4 contrast floors are missed');
  });

  it('reads a snapshot file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'glaze-cli-'));
    try {
      const theme = glaze(250, 60);
      theme.colors({ surface: { tone: 97 } });
      const file = join(dir, 'theme.json');
      writeFileSync(file, JSON.stringify(theme.export()));
      const result = await run('inspect', file);
      expect(result.code).toBe(0);
      expect(result.out).toMatch(/^surface\s+#/m);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exits with 2 on bad input', async () => {
    expect((await run('inspect')).code).toBe(2);
    expect((await run('inspect', '{bad')).code).toBe(2);
    expect((await run('inspect', THEME, '--format', 'cmyk')).err).toBe(
      'glaze: --format must be one of hex, okhsl, okhst, rgb, hsl, oklch',
    );
    expect((await run('inspect', THEME, '--theme', 'nope')).code).toBe(2);
  });
});

describe('glaze color', () => {
  it('measures a color on a base', async () => {
    const result = await run(
      'color',
      '#2563eb',
      '--base',
      '#ffffff',
      '--contrast',
      'AA',
    );
    expect(result.code).toBe(0);
    expect(result.out).toContain('role text, floor WCAG ≥ 4.5, 7 in HC');
    expect(result.out).toContain('The floor is met in all four schemes.');
  });

  it('prints JSON', async () => {
    const result = await run(
      'color',
      '{"from":"#2563eb","tone":40}',
      '--base',
      '#ffffff',
      '--contrast',
      'apca:content',
      '--json',
    );
    expect(result.code).toBe(0);
    const { role, metric, schemes } = JSON.parse(result.out);
    expect([role, metric]).toEqual(['text', 'apca']);
    expect(schemes.light.base).toBe('#ffffff');
    expect(schemes.light.pass).toBe(true);
  });

  it('exits with 1 on a missed floor and 2 on bad input', async () => {
    expect(
      (await run('color', '#777777', '--base', '#787878', '--contrast', '21'))
        .code,
    ).toBe(1);
    expect((await run('color', 'nope')).code).toBe(2);
    expect((await run('color')).code).toBe(2);
  });
});

describe('glaze contrast', () => {
  it('measures a pair with WCAG and APCA', async () => {
    const result = await run('contrast', '#333', '#fff');
    expect(result.code).toBe(0);
    expect(result.out).toContain('#333 on #fff');
    expect(result.out).toContain('WCAG 12.63:1  ✓ AA (4.5)');
    const json = JSON.parse(
      (await run('contrast', '#333', '#fff', '--json')).out,
    );
    expect(json.wcag).toBeCloseTo(12.63, 2);
    expect(json.passes.wcag.AAA).toBe(true);
  });

  it('exits with 2 on bad input', async () => {
    expect((await run('contrast', '#333')).code).toBe(2);
    expect((await run('contrast', 'nope', '#fff')).code).toBe(2);
  });
});

describe('glaze audit', () => {
  it('finds color math, and exits with 1', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'glaze-cli-'));
    try {
      mkdirSync(join(dir, 'src'));
      writeFileSync(
        join(dir, 'src/a.ts'),
        'const y = 0.2126 * r + 0.7152 * g;\n',
      );
      writeFileSync(join(dir, 'src/b.ts'), 'export const b = 1;\n');
      const result = await run('audit', dir);
      expect(result.code).toBe(1);
      expect(result.out).toContain('2 findings in 1 file.');
      expect(result.out).toContain('glaze.contrast(text, background)');
      const json = JSON.parse((await run('audit', dir, '--json')).out);
      expect(
        json.map((f: { line: number; column: number; rule: string }) => [
          f.line,
          f.column,
          f.rule,
        ]),
      ).toEqual([
        [1, 11, 'wcag-luminance'],
        [1, 24, 'wcag-luminance'],
      ]);
      expect((await run('audit', join(dir, 'src/b.ts'))).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exits with 2 on a missing path', async () => {
    const result = await run('audit', join(tmpdir(), 'glaze-cli-missing'));
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/^glaze: cannot find /);
  });
});
