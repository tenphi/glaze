import { glaze } from './glaze';
import { GlazeError } from './errors';
import { GlazeError as PublicGlazeError } from './index';
import type { ColorMap, GlazeTheme, GlazeThemeExport } from './types';

function themeWith(colors: ColorMap): GlazeTheme {
  const theme = glaze(0, 0);
  theme.colors(colors);
  return theme;
}

/** The error a call throws, or a failure when it throws none. */
function thrownBy(call: () => unknown): unknown {
  try {
    call();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
}

describe('GlazeError', () => {
  afterEach(() => {
    glaze.resetConfig();
  });

  it('is an Error named GlazeError, exported from the package entry', () => {
    const error = new GlazeError('glaze: test', { cause: 'x' });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('GlazeError');
    expect(error.message).toBe('glaze: test');
    expect(error.cause).toBe('x');
    expect(PublicGlazeError).toBe(GlazeError);
  });

  it.each<[string, () => unknown]>([
    ['an unparsable color', () => glaze.color('rgb(1 2)')],
    ['an unsupported color string', () => glaze.color('red')],
    ['a bad value object', () => glaze.color({ h: 10, s: 50, l: 50 })],
    ['a bad config field', () => glaze.configure({ darkTone: [80, 20] })],
    [
      'a missing reference in a theme',
      () => themeWith({ a: { base: 'nope', contrast: 'AA' } }).resolve(),
    ],
    [
      'a format an exporter does not emit',
      () => themeWith({ a: { tone: 50 } }).css({ format: 'okhsl' }),
    ],
    [
      'a snapshot of the wrong kind',
      () => glaze.themeFrom({ kind: 'palette' } as unknown as GlazeThemeExport),
    ],
    [
      'a shadow without a surface',
      () => glaze.shadow({ intensity: 5 } as never),
    ],
  ])('is what Glaze throws for %s', (_label, call) => {
    const error = thrownBy(call);
    expect(error).toBeInstanceOf(GlazeError);
    expect((error as Error).message).toMatch(/^glaze/);
  });

  it('keeps the parser error as the cause of a theme `from` error', () => {
    const theme = themeWith({ a: { from: 'rgb(1 2)' } });
    const error = thrownBy(() => theme.resolve()) as GlazeError;
    expect(error).toBeInstanceOf(GlazeError);
    expect(error.cause).toBeInstanceOf(GlazeError);
  });
});

describe('glaze.isColor', () => {
  it.each<unknown>([
    '#7a4dbf',
    '#7a4dbf80',
    '#fff',
    'rgb(10 20 30)',
    'rgba(10, 20, 30, 0.5)',
    'rgb(10 20 30 / 50%)',
    'hsl(120deg 50% 50% / none)',
    'okhsl(120 0.5 0.5)',
    'okhst(120 0.5 0.5)',
    'oklch(0.6 0.1 250 / 0.4)',
    // glaze.color() drops an alpha it can't read, with a warning.
    'rgb(10 20 30 / abc)',
    'rgb(10 20 30 / 0.5 0.6)',
    { r: 10, g: 20, b: 30 },
    { h: 120, s: 0.5, l: 0.5 },
    { h: 120, s: 0.5, t: 0.5 },
    { l: 0.6, c: 0.1, h: 250 },
  ])('accepts %j', (value) => {
    expect(glaze.isColor(value)).toBe(true);
  });

  it.each<unknown>([
    'rgb(1 2)',
    'red',
    '#12345',
    '#1z2z3z',
    ' #fff',
    'oklch(0.6 0.1 250deg 0.4 1)',
    '',
    { h: 120, s: 50, l: 50 },
    { r: 300, g: 0, b: 0 },
    { h: 120 },
    {},
    [10, 20, 30],
    null,
    undefined,
    42,
    true,
  ])('rejects %j', (value) => {
    expect(glaze.isColor(value)).toBe(false);
  });

  it('never warns, even for a color with alpha', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      expect(glaze.isColor('rgb(1 2 3 / 0.5)')).toBe(true);
      expect(glaze.isColor('#ff000080')).toBe(true);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('returns false when reading the value throws', () => {
    const getter = {
      get r(): number {
        throw new RangeError('boom');
      },
      g: 1,
      b: 1,
    };
    const trap = new Proxy(
      {},
      {
        has() {
          throw new TypeError('boom');
        },
      },
    );
    expect(glaze.isColor(getter)).toBe(false);
    expect(glaze.isColor(trap)).toBe(false);
  });

  it('agrees with glaze.color() on what it accepts', () => {
    for (const value of ['#7a4dbf', 'rgb(1 2)', 'rgb(1 2 3 / x)', 'hsl(1)']) {
      let accepted = true;
      const warn = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => undefined);
      try {
        glaze.color(value);
      } catch {
        accepted = false;
      } finally {
        warn.mockRestore();
      }
      expect(glaze.isColor(value)).toBe(accepted);
    }
  });

  it('narrows the type', () => {
    const value: unknown = '#7a4dbf';
    if (glaze.isColor(value)) {
      expect(glaze.color(value).resolve().light.alpha).toBe(1);
    }
  });
});

describe('GlazeError at the public entry points', () => {
  const v = glaze.color('#7a4dbf').resolve().light;

  it.each<[string, () => unknown]>([
    ['glaze.color(null)', () => glaze.color(null as never)],
    ['glaze.color(42)', () => glaze.color(42 as never)],
    ['glaze.contrast(null, …)', () => glaze.contrast(null as never, '#fff')],
    ['glaze.configure(null)', () => glaze.configure(null as never)],
    ["glaze.format(v, 'xyz')", () => glaze.format(v, 'xyz' as never)],
    ['glaze.format(null)', () => glaze.format(null as never, 'hex')],
    [
      "glaze.format(NaN alpha, 'hex')",
      () => glaze.format({ ...v, alpha: NaN }, 'hex'),
    ],
    [
      'glaze.composite(undefined, v)',
      () => glaze.composite(undefined as never, v),
    ],
    [
      'glaze.composite(no alpha, v)',
      () => glaze.composite({ h: 0, s: 0, t: 0 } as never, v),
    ],
    [
      'glaze.colorFrom() with a null input',
      () =>
        glaze.colorFrom({
          kind: 'color',
          version: 2,
          form: 'value',
          input: null,
        } as never),
    ],
  ])('%s throws a GlazeError', (_label, call) => {
    expect(thrownBy(call)).toBeInstanceOf(GlazeError);
  });
});
