import {
  copyResolvedConfig,
  defaultConfig,
  getConfigVersion,
  mergeConfig,
  normalizeToneWindowInput,
} from './config';
import { glaze } from './glaze';
import { normalizeToneWindow, REF_EPS } from './okhst';
import type {
  GlazeConfig,
  GlazeConfigOverride,
  GlazeConfigResolved,
  ToneWindow,
} from './types';

afterEach(() => {
  glaze.resetConfig();
});

function sampleTheme(config?: Parameters<typeof glaze>[2]) {
  const theme = glaze(280, 80, config);
  theme.colors({
    surface: { tone: 97 },
    text: { base: 'surface', tone: '-52', contrast: 'AA' },
    shade: { type: 'shadow', bg: 'surface', intensity: 8 },
  });
  return theme;
}

describe('glaze.getConfig() snapshot', () => {
  it('is a deep copy: mutating nested fields leaves the live config alone', () => {
    glaze.configure({
      lightTone: { lo: 12, hi: 98, eps: 0.05 },
      shadowTuning: { reach: 0.9 },
      glowTuning: { tint: 0.2 },
    });
    const before = structuredClone(glaze.getConfig());
    const version = getConfigVersion();

    const snap = glaze.getConfig();
    snap.modes.highContrast = true;
    snap.modes.dark = false;
    snap.states.dark = '@dark';
    (snap.lightTone as { lo: number }).lo = 50;
    (snap.darkTone as { hi: number }).hi = 20;
    snap.shadowTuning!.reach = 0.1;
    snap.glowTuning!.tint = 1;

    expect(glaze.getConfig()).toEqual(before);
    expect(getConfigVersion()).toBe(version);
  });

  it("doesn't change theme output when a snapshot is mutated", () => {
    const theme = sampleTheme();
    const tasty = theme.tasty();
    const resolved = structuredClone([...theme.resolve()]);

    const snap = glaze.getConfig();
    snap.modes.highContrast = true;
    snap.states.dark = '@dark';
    (snap.lightTone as { lo: number }).lo = 60;

    expect(theme.tasty()).toEqual(tasty);
    expect([...theme.resolve()]).toEqual(resolved);
  });

  it('detaches the values passed to configure()', () => {
    const lightTone: [number, number] = [12, 98];
    const shadowTuning = { reach: 0.9 };
    glaze.configure({ lightTone, shadowTuning });

    lightTone[0] = 60;
    shadowTuning.reach = 0.1;

    expect(glaze.getConfig().lightTone).toEqual([12, 98]);
    expect(glaze.getConfig().shadowTuning).toEqual({ reach: 0.9 });
  });

  it("theme.getConfig() doesn't alias the live global config", () => {
    for (const theme of [glaze(0, 0), glaze(0, 0, { autoFlip: false })]) {
      const cfg = theme.getConfig();
      cfg.modes.highContrast = true;
      cfg.states.highContrast = '@hc';
      expect(glaze.getConfig().modes.highContrast).toBe(false);
      expect(glaze.getConfig().states.highContrast).toBe(
        '@media(prefers-contrast: more)',
      );
    }
  });

  it("mutating theme.getConfig() doesn't reach the theme's own resolve", () => {
    const untouched = sampleTheme();
    const reference = [...untouched.resolve()];
    const referenceConfig = untouched.getConfig();

    const theme = sampleTheme();
    const mutate = () => {
      const cfg = theme.getConfig();
      // Out of range on purpose: a value written here would skip the 0–1 clamp.
      cfg.darkDesaturation = 5;
      (cfg.lightTone as { lo: number }).lo = 60;
      cfg.pastel = true;
    };

    // Before the first resolve, the mutated object would be the one it uses.
    mutate();
    expect([...theme.resolve()]).toEqual(reference);
    expect(theme.getConfig()).toEqual(referenceConfig);

    // And after an unrelated edit drops the cache.
    mutate();
    theme.colors({});
    expect([...theme.resolve()]).toEqual(reference);
    expect(theme.getConfig()).toEqual(referenceConfig);
    expect(theme.getConfig().darkDesaturation).toBe(0.1);
  });

  it('theme.getConfig() copies every nested field', () => {
    const make = () => {
      const theme = sampleTheme({
        darkTone: [15, 95],
        shadowTuning: { reach: 0.9 },
        glowTuning: { tint: 0.2 },
      });
      theme.colors({ halo: { type: 'glow', bg: 'text', intensity: 8 } });
      return theme;
    };
    const untouched = make();
    const reference = [...untouched.resolve()];
    const referenceConfig = untouched.getConfig();

    const theme = make();
    const mutate = () => {
      const cfg = theme.getConfig();
      (cfg.lightTone as { lo: number }).lo = 60;
      (cfg.darkTone as [number, number])[0] = 60;
      cfg.states.dark = '@dark';
      cfg.states.highContrast = '@hc';
      cfg.modes.dark = false;
      cfg.modes.highContrast = true;
      cfg.shadowTuning!.reach = 0.1;
      cfg.glowTuning!.tint = 1;
    };
    mutate();
    expect([...theme.resolve()]).toEqual(reference);
    expect(theme.tasty()).toEqual(untouched.tasty());
    expect(theme.getConfig()).toEqual(referenceConfig);

    // Two calls share no nested object either.
    const a = theme.getConfig();
    const b = theme.getConfig();
    for (const key of Object.keys(a) as (keyof GlazeConfigResolved)[]) {
      if (typeof a[key] === 'object') expect(b[key]).not.toBe(a[key]);
    }
  });

  it.each<[string, () => GlazeConfigResolved]>([
    ['the defaults', defaultConfig],
    [
      'a merged config with tunings and every window form',
      () =>
        mergeConfig(defaultConfig(), {
          lightTone: [12, 98],
          darkTone: false,
          shadowTuning: { reach: 0.9 },
          glowTuning: { tint: 0.2 },
          pastel: true,
        }),
    ],
    [
      'an object window',
      () =>
        mergeConfig(defaultConfig(), {
          darkTone: { lo: 20, hi: 90, eps: 0.2 },
        }),
    ],
  ])('copyResolvedConfig() matches structuredClone for %s', (_label, make) => {
    const config = make();
    const copy = copyResolvedConfig(config);
    expect(copy).toStrictEqual(structuredClone(config));
    expect(Object.keys(copy)).toEqual(Object.keys(config));
    for (const key of Object.keys(config) as (keyof GlazeConfigResolved)[]) {
      if (typeof config[key] === 'object') {
        expect(copy[key]).not.toBe(config[key]);
      }
    }
  });
});

describe('per-instance overrides are copied where they are stored', () => {
  function makeOverride(): GlazeConfigOverride {
    return {
      lightTone: [10, 100],
      darkTone: { lo: 15, hi: 95, eps: 0.05 },
      shadowTuning: { reach: 0.9 },
      glowTuning: { tint: 0.2 },
    };
  }

  /** Mutate every nested field and replace a top-level one. */
  function mutate(override: GlazeConfigOverride): void {
    (override.lightTone as [number, number])[0] = 60;
    (override.darkTone as { hi: number }).hi = 30;
    override.shadowTuning!.reach = 0.1;
    override.glowTuning!.tint = 1;
    override.darkDesaturation = 0.9;
  }

  /** An unrelated global bump that drops every instance cache. */
  function invalidate(): void {
    glaze.configure({});
  }

  it('glaze(seed, config): resolve(), getConfig(), export() and extend()', () => {
    const override = makeOverride();
    const theme = sampleTheme(override);
    theme.colors({ low: { tone: 0 } });
    const resolved = [...theme.resolve()];
    const config = theme.getConfig();
    const exported = theme.export();
    const child = theme.extend({});
    const childResolved = [...child.resolve()];

    mutate(override);
    invalidate();
    theme.colors({});

    expect([...theme.resolve()]).toEqual(resolved);
    expect(theme.getConfig()).toEqual(config);
    expect(theme.export()).toEqual(exported);
    expect(theme.export().config?.lightTone).toEqual([10, 100]);
    expect([...child.resolve()]).toEqual(childResolved);
  });

  it('extend({ config }) copies the per-extend override', () => {
    const override = makeOverride();
    const child = glaze(0, 80).extend({ config: override });
    child.colors({ a: { tone: 0 }, b: { tone: 100 } });
    const resolved = [...child.resolve()];
    const exported = child.export();

    mutate(override);
    invalidate();

    expect([...child.resolve()]).toEqual(resolved);
    expect(child.export()).toEqual(exported);
  });

  it('glaze.color() structured form: resolve() and export()', () => {
    const override = makeOverride();
    const token = glaze.color({ hue: 0, saturation: 80, tone: 0 }, override);
    const resolved = token.resolve();
    const exported = token.export();

    mutate(override);
    invalidate();

    expect(token.resolve()).toEqual(resolved);
    expect(token.export()).toEqual(exported);
    expect(token.export().config?.lightTone).toEqual([10, 100]);
  });

  it('glaze.color() value form: resolve() and export()', () => {
    const override = makeOverride();
    const token = glaze.color('#336699', override);
    const resolved = token.resolve();
    const exported = token.export();

    mutate(override);
    invalidate();

    expect(token.resolve()).toEqual(resolved);
    expect(token.export()).toEqual(exported);
    expect(token.export().config?.lightTone).toEqual([10, 100]);
  });

  describe('reads fields by property access, like mergeConfig()', () => {
    const plain = (): GlazeConfigOverride => ({
      lightTone: [0, 50],
      darkTone: { lo: 20, hi: 80, eps: 0.1 },
      pastel: true,
      glowTuning: { tint: 0.4 },
    });
    // Getter-backed: none of these fields is an own enumerable property, so a
    // spread would drop every one of them.
    class GetterWindow {
      readonly #win = { lo: 20, hi: 80, eps: 0.1 };
      get lo() {
        return this.#win.lo;
      }
      get hi() {
        return this.#win.hi;
      }
      get eps() {
        return this.#win.eps;
      }
    }
    class Settings {
      readonly #own = plain();
      get lightTone() {
        return this.#own.lightTone;
      }
      get darkTone(): ToneWindow {
        return new GetterWindow();
      }
      get pastel() {
        return this.#own.pastel;
      }
      get glowTuning() {
        return this.#own.glowTuning;
      }
    }
    const colors = {
      a: { tone: 100 },
      b: { tone: 30 },
      g: { type: 'glow', bg: 'b', intensity: 10 },
    } as const;
    const theme = (config?: GlazeConfigOverride) => {
      const t = glaze(0, 80, config);
      t.colors(colors);
      return t;
    };
    const getterOverrides: [string, () => GlazeConfigOverride][] = [
      ['class getters', () => new Settings() as GlazeConfigOverride],
      [
        'inherited fields',
        () => Object.create(plain() as object) as GlazeConfigOverride,
      ],
      [
        'a proxy',
        () =>
          new Proxy({} as GlazeConfigOverride, {
            has: (_t, key) => key in plain(),
            get: (_t, key) => plain()[key as keyof GlazeConfigOverride],
          }),
      ],
    ];

    it.each(getterOverrides)(
      'glaze(seed, %s): resolve(), getConfig(), export()',
      (_label, make) => {
        const ref = theme(plain());
        const t = theme(make());
        expect([...t.resolve()]).toEqual([...ref.resolve()]);
        expect(t.getConfig()).toEqual(ref.getConfig());
        expect(t.export()).toEqual(ref.export());
        expect(t.resolve().get('a')!.light.t).toBeCloseTo(0.507, 3);
      },
    );

    it.each(getterOverrides)(
      'glaze.color(input, %s): resolve() and export()',
      (_label, make) => {
        const input = { hue: 0, saturation: 0, tone: 100 };
        const ref = glaze.color(input, plain());
        const token = glaze.color(input, make());
        expect(token.resolve()).toEqual(ref.resolve());
        expect(token.export()).toEqual(ref.export());

        const value = glaze.color('#336699', make());
        expect(value.resolve()).toEqual(
          glaze.color('#336699', plain()).resolve(),
        );
      },
    );

    it.each(getterOverrides)(
      'extend({ config }) and export(override) with %s',
      (_label, make) => {
        const parent = theme();
        const ref = parent.extend({ config: plain() });
        const child = parent.extend({ config: make() });
        expect([...child.resolve()]).toEqual([...ref.resolve()]);
        expect(child.export()).toEqual(ref.export());
        expect(parent.export(make())).toEqual(parent.export(plain()));
      },
    );
  });

  it("still validates the override at resolve, not when it's copied", () => {
    const theme = glaze(0, 0, { lightTone: [90, 20] });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(
      'glaze: lightTone lo (90) is above hi (20).',
    );
  });
});

describe('darkDesaturation validation', () => {
  it('clamps configure() values into 0–1', () => {
    glaze.configure({ darkDesaturation: 2 });
    expect(glaze.getConfig().darkDesaturation).toBe(1);
    glaze.configure({ darkDesaturation: -0.5 });
    expect(glaze.getConfig().darkDesaturation).toBe(0);
    glaze.configure({ darkDesaturation: 0.3 });
    expect(glaze.getConfig().darkDesaturation).toBe(0.3);
  });

  it('a clamped value can no longer raise dark saturation', () => {
    glaze.configure({ darkDesaturation: -0.5 });
    const theme = glaze(0, 80);
    theme.colors({ a: { tone: 50 } });
    const a = theme.resolve().get('a')!;
    expect(a.dark.s).toBeCloseTo(a.light.s, 10);
  });

  it.each([Number.NaN, Infinity, -Infinity, '0.2'])(
    'configure() throws for %s and leaves the config untouched',
    (value) => {
      glaze.configure({ darkDesaturation: 0.25 });
      const version = getConfigVersion();
      expect(() =>
        glaze.configure({ darkDesaturation: value as number }),
      ).toThrow(/^glaze: darkDesaturation must be a finite number 0–1/);
      expect(glaze.getConfig().darkDesaturation).toBe(0.25);
      expect(getConfigVersion()).toBe(version);
    },
  );

  it('names the bad value in the message', () => {
    expect(() =>
      glaze.configure({ darkDesaturation: '0.2' as unknown as number }),
    ).toThrow(
      'glaze: darkDesaturation must be a finite number 0–1 (got "0.2").',
    );
    expect(() => glaze.configure({ darkDesaturation: Number.NaN })).toThrow(
      'glaze: darkDesaturation must be a finite number 0–1 (got NaN).',
    );
  });

  it('shows a rejected value the way the other validators do', () => {
    const cases: [unknown, string][] = [
      [[1], '[1]'],
      ['50', '"50"'],
      [{}, '{}'],
      [1n, '1n'],
    ];
    for (const [value, shown] of cases) {
      expect(() =>
        glaze.configure({ darkDesaturation: value as number }),
      ).toThrow(
        `glaze: darkDesaturation must be a finite number 0–1 (got ${shown}).`,
      );
      expect(() => glaze.configure({ contrastLevel: value as number })).toThrow(
        `glaze: contrastLevel must be a finite number 0–100 or 'auto' (got ${shown}).`,
      );
    }
  });

  it('clamps a per-instance override', () => {
    const theme = glaze(0, 80, { darkDesaturation: 5 });
    theme.colors({ a: { tone: 50 } });
    expect(theme.getConfig().darkDesaturation).toBe(1);
    expect(theme.resolve().get('a')!.dark.s).toBe(0);

    const token = glaze.color('#3366cc', { darkDesaturation: -1 });
    const resolved = token.resolve();
    expect(resolved.dark.s).toBeCloseTo(resolved.light.s, 10);
  });

  it('throws for null, globally and per instance, like any non-number', () => {
    // Only `undefined` means "keep"; `??` used to read `null` as unset.
    glaze.configure({ darkDesaturation: 0.25, contrastLevel: 40 });
    expect(() =>
      glaze.configure({ darkDesaturation: null as unknown as number }),
    ).toThrow(
      'glaze: darkDesaturation must be a finite number 0–1 (got null).',
    );
    expect(() =>
      glaze.configure({ contrastLevel: null as unknown as number }),
    ).toThrow(
      "glaze: contrastLevel must be a finite number 0–100 or 'auto' (got null).",
    );
    expect(glaze.getConfig().darkDesaturation).toBe(0.25);
    expect(glaze.getConfig().contrastLevel).toBe(40);

    const theme = glaze(0, 80, {
      contrastLevel: null as unknown as number,
    });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(/contrastLevel .* \(got null\)/);
    expect(() =>
      glaze
        .color('#3366cc', { darkDesaturation: null as unknown as number })
        .resolve(),
    ).toThrow(/darkDesaturation .* \(got null\)/);
  });

  it('keeps the current value for undefined', () => {
    glaze.configure({ darkDesaturation: 0.25, contrastLevel: 40 });
    glaze.configure({ darkDesaturation: undefined, contrastLevel: undefined });
    expect(glaze.getConfig().darkDesaturation).toBe(0.25);
    expect(glaze.getConfig().contrastLevel).toBe(40);
  });

  it('throws for a non-finite per-instance override when it resolves', () => {
    const theme = glaze(0, 80, { darkDesaturation: Number.NaN });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(
      'glaze: darkDesaturation must be a finite number 0–1 (got NaN).',
    );
    expect(() =>
      glaze.color('#3366cc', { darkDesaturation: Infinity }).resolve(),
    ).toThrow('glaze: darkDesaturation must be a finite number 0–1');
  });
});

describe('tone window validation', () => {
  it('keeps every valid form as written', () => {
    glaze.configure({ lightTone: [12, 98], darkTone: false });
    expect(glaze.getConfig().lightTone).toEqual([12, 98]);
    expect(glaze.getConfig().darkTone).toBe(false);

    glaze.configure({ lightTone: { lo: 10, hi: 100, eps: 0.2 } });
    expect(glaze.getConfig().lightTone).toEqual({ lo: 10, hi: 100, eps: 0.2 });

    glaze.resetConfig();
    expect(glaze.getConfig().lightTone).toEqual({
      lo: 10,
      hi: 100,
      eps: 0.05,
    });
  });

  it('clamps endpoints into 0–100, keeping the form and eps', () => {
    glaze.configure({ lightTone: [-10, 120] });
    expect(glaze.getConfig().lightTone).toEqual([0, 100]);

    glaze.configure({ darkTone: { lo: -5, hi: 140, eps: 0.1 } });
    expect(glaze.getConfig().darkTone).toEqual({ lo: 0, hi: 100, eps: 0.1 });
  });

  it('a clamped window resolves like the full range', () => {
    const resolveWith = (lightTone: ToneWindow) => {
      glaze.resetConfig();
      glaze.configure({ lightTone });
      const theme = glaze(0, 0);
      theme.colors({ a: { tone: 30 }, b: { tone: 100 } });
      return [...theme.resolve()];
    };
    expect(resolveWith([-20, 150])).toEqual(resolveWith([0, 100]));
  });

  it('allows a zero-width window', () => {
    glaze.configure({ lightTone: [40, 40] });
    const theme = glaze(0, 0);
    theme.colors({ a: { tone: 0 }, b: { tone: 100 } });
    const r = theme.resolve();
    expect(r.get('a')!.light.t).toBeCloseTo(r.get('b')!.light.t, 10);
  });

  it.each<[string, unknown, string]>([
    [
      'lo > hi',
      [90, 20],
      'glaze: lightTone lo (90) is above hi (20). A window runs from its dark end to its light end: [lo, hi] with lo ≤ hi, e.g. [20, 90].',
    ],
    [
      'lo > hi (object form)',
      { lo: 60, hi: 50, eps: 0.05 },
      'glaze: lightTone lo (60) is above hi (50).',
    ],
    [
      'lo > hi, both out of range',
      [120, 110],
      'glaze: lightTone lo (120) is above hi (110).',
    ],
    [
      'NaN endpoint',
      [Number.NaN, 100],
      'glaze: lightTone lo must be a finite number (got NaN).',
    ],
    [
      'infinite endpoint',
      [0, Infinity],
      'glaze: lightTone hi must be a finite number (got Infinity).',
    ],
    [
      'string endpoint',
      ['10', 90],
      'glaze: lightTone lo must be a finite number (got "10").',
    ],
    [
      'eps of 0',
      { lo: 10, hi: 100, eps: 0 },
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got 0).',
    ],
    [
      'negative eps',
      { lo: 10, hi: 100, eps: -0.05 },
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got -0.05).',
    ],
    [
      'eps above 1e6',
      { lo: 10, hi: 100, eps: 1e15 },
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got 1000000000000000).',
    ],
    [
      'infinite eps',
      { lo: 10, hi: 100, eps: Infinity },
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got Infinity).',
    ],
    [
      'null',
      null,
      'glaze: lightTone must be [lo, hi], { lo, hi, eps }, or false (got null).',
    ],
    [
      'one-element array',
      [10],
      'glaze: lightTone must be [lo, hi], { lo, hi, eps }, or false (got [10]).',
    ],
    [
      'three-element array',
      [10, 90, 0.2],
      'glaze: lightTone must be [lo, hi], { lo, hi, eps }, or false (got [10,90,0.2]).',
    ],
    [
      'true',
      true,
      'glaze: lightTone must be [lo, hi], { lo, hi, eps }, or false (got true).',
    ],
  ])('configure() throws for %s', (_label, lightTone, message) => {
    const version = getConfigVersion();
    expect(() =>
      glaze.configure({ lightTone: lightTone as ToneWindow }),
    ).toThrow(message);
    expect(glaze.getConfig().lightTone).toEqual({
      lo: 10,
      hi: 100,
      eps: 0.05,
    });
    expect(getConfigVersion()).toBe(version);
  });

  it.each<[string, GlazeConfig]>([
    [
      'an invalid darkDesaturation',
      {
        lightTone: [20, 90],
        states: { dark: '@x' },
        darkDesaturation: Number.NaN,
      },
    ],
    [
      'an inverted darkTone',
      {
        lightTone: [20, 90],
        modes: { highContrast: true },
        darkTone: [95, 15],
      },
    ],
    [
      'a non-finite contrastLevel',
      { lightTone: [20, 90], autoFlip: false, contrastLevel: Number.NaN },
    ],
    [
      'a null darkTone',
      {
        lightTone: [20, 90],
        shadowTuning: { reach: 0.5 },
        darkTone: null as unknown as ToneWindow,
      },
    ],
  ])('configure() with valid fields plus %s changes nothing', (_label, cfg) => {
    const before = structuredClone(glaze.getConfig());
    const version = getConfigVersion();
    expect(() => glaze.configure(cfg)).toThrow(/^glaze: /);
    expect(glaze.getConfig()).toEqual(before);
    expect(getConfigVersion()).toBe(version);
  });

  it('treats a null window the same in configure() and in an override', () => {
    const message =
      'glaze: darkTone must be [lo, hi], { lo, hi, eps }, or false (got null).';
    const version = getConfigVersion();
    expect(() =>
      glaze.configure({ darkTone: null as unknown as ToneWindow }),
    ).toThrow(message);
    expect(glaze.getConfig().darkTone).toEqual({ lo: 15, hi: 95, eps: 0.05 });
    expect(getConfigVersion()).toBe(version);

    const theme = glaze(0, 0, { darkTone: null as unknown as ToneWindow });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(message);
  });

  it('accepts an eps of exactly 1e6 and resolves to finite tones', () => {
    glaze.configure({ lightTone: { lo: 10, hi: 100, eps: 1e6 } });
    expect(glaze.getConfig().lightTone).toEqual({ lo: 10, hi: 100, eps: 1e6 });
    const theme = glaze(0, 0);
    theme.colors({ a: { tone: 50 } });
    const a = theme.resolve().get('a')!;
    expect(Number.isFinite(a.light.t)).toBe(true);
    expect(Number.isFinite(a.lightContrast.t)).toBe(true);
  });

  it('caps eps in a per-instance override when it resolves', () => {
    const token = glaze.color(
      { hue: 0, saturation: 0, tone: 50 },
      { lightTone: { lo: 10, hi: 100, eps: 1e15 } },
    );
    expect(() => token.resolve()).toThrow(
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got 1000000000000000).',
    );

    const theme = glaze(0, 0, { darkTone: { lo: 15, hi: 95, eps: 1e7 } });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(
      'glaze: darkTone eps must be a finite number above 0 and at most 1e6 (got 10000000).',
    );
  });

  it('names darkTone in its errors', () => {
    expect(() => glaze.configure({ darkTone: [95, 15] })).toThrow(
      'glaze: darkTone lo (95) is above hi (15).',
    );
  });

  it('validates a per-instance override when it resolves', () => {
    const theme = glaze(0, 0, { darkTone: [95, 15] });
    theme.colors({ a: { tone: 50 } });
    expect(() => theme.resolve()).toThrow(
      'glaze: darkTone lo (95) is above hi (15).',
    );

    const token = glaze.color('#808080', {
      lightTone: { lo: 0, hi: 100, eps: 0 },
    });
    expect(() => token.resolve()).toThrow(
      'glaze: lightTone eps must be a finite number above 0 and at most 1e6 (got 0).',
    );

    const clamped = glaze(0, 0, { lightTone: [-10, 110] });
    expect(clamped.getConfig().lightTone).toEqual([0, 100]);
  });

  it('freezes the clamped window into an export', () => {
    const theme = glaze(0, 0, { lightTone: [-10, 110] });
    expect(theme.export().config?.lightTone).toEqual([0, 100]);
  });
});

describe('normalizeToneWindow', () => {
  it('normalizes the three forms', () => {
    expect(normalizeToneWindow(false)).toEqual({
      lo: 0,
      hi: 100,
      eps: REF_EPS,
    });
    expect(normalizeToneWindow([10, 90])).toEqual({
      lo: 10,
      hi: 90,
      eps: REF_EPS,
    });
    expect(normalizeToneWindow({ lo: 10, hi: 90, eps: 0.2 })).toEqual({
      lo: 10,
      hi: 90,
      eps: 0.2,
    });
  });

  it('clamps endpoints and names the field in errors', () => {
    expect(normalizeToneWindow([-1, 101])).toEqual({
      lo: 0,
      hi: 100,
      eps: REF_EPS,
    });
    expect(() => normalizeToneWindow([2, 1])).toThrow(
      'glaze: tone window lo (2) is above hi (1).',
    );
    expect(() => normalizeToneWindow([2, 1], 'darkTone')).toThrow(
      'glaze: darkTone lo (2) is above hi (1).',
    );
  });

  it('normalizeToneWindowInput returns a fresh value in the written form', () => {
    const arr: ToneWindow = [10, 90];
    const obj: ToneWindow = { lo: 10, hi: 90, eps: 0.1 };
    const outArr = normalizeToneWindowInput(arr, 'lightTone');
    const outObj = normalizeToneWindowInput(obj, 'lightTone');
    expect(outArr).toEqual(arr);
    expect(outArr).not.toBe(arr);
    expect(outObj).toEqual(obj);
    expect(outObj).not.toBe(obj);
    expect(normalizeToneWindowInput(false, 'darkTone')).toBe(false);
  });
});

describe('lighting tuning validation', () => {
  const FIELDS = ['objectInfluence', 'tint', 'reach', 'hueBleed'] as const;

  it.each(FIELDS)('configure() throws for a non-finite %s', (field) => {
    for (const key of ['shadowTuning', 'glowTuning'] as const) {
      for (const value of [Number.NaN, Infinity, '0.5', null]) {
        expect(() =>
          glaze.configure({ [key]: { [field]: value as number } }),
        ).toThrow(
          `glaze: ${key}.${field} must be a finite number (got ${
            typeof value === 'string' ? `"${value}"` : String(value)
          }).`,
        );
      }
    }
  });

  it('throws for a non-finite per-color field at resolve', () => {
    const theme = glaze(0, 0);
    theme.colors({
      surface: { tone: 97 },
      shade: {
        type: 'shadow',
        bg: 'surface',
        intensity: 8,
        tuning: { reach: Number.NaN },
      },
    });
    expect(() => theme.resolve()).toThrow(
      /tuning\.reach must be a finite number \(got NaN\)/,
    );
  });

  it('reads a field set to undefined as unset, at every level', () => {
    const shades = (config?: GlazeConfigOverride, tuning?: object) => {
      const theme = glaze(250, 40, config);
      theme.colors({
        surface: { tone: 97 },
        fill: { tone: 40 },
        shade: {
          type: 'shadow',
          bg: 'surface',
          fg: 'fill',
          intensity: 8,
          tuning,
        },
        halo: { type: 'glow', bg: 'fill', intensity: 8, tuning },
      });
      return theme.tokens({ format: 'rgb' });
    };
    const reference = shades();
    const unset = {
      objectInfluence: undefined,
      tint: undefined,
      reach: undefined,
      hueBleed: undefined,
    };
    expect(shades(undefined, unset)).toEqual(reference);
    glaze.configure({ shadowTuning: unset, glowTuning: unset });
    expect(shades()).toEqual(reference);
    expect(shades({ shadowTuning: unset, glowTuning: unset })).toEqual(
      reference,
    );
  });
});

describe('partial tone windows', () => {
  afterEach(() => {
    glaze.resetConfig();
  });

  const window = (lo: number, hi: number, eps = REF_EPS) => ({ lo, hi, eps });

  it('merges a partial window in configure() with the current one', () => {
    glaze.configure({ darkTone: { hi: 100 } });
    expect(glaze.getConfig().darkTone).toEqual(window(15, 100));
    glaze.configure({ darkTone: { eps: 0.1 } });
    expect(glaze.getConfig().darkTone).toEqual(window(15, 100, 0.1));
    // A whole object with no eps takes the current eps.
    glaze.configure({ lightTone: { lo: 5, hi: 95 } });
    expect(glaze.getConfig().lightTone).toEqual(window(5, 95));
  });

  it('keeps an instance override live for the fields it leaves out', () => {
    const theme = glaze(280, 60, { darkTone: { hi: 100 } });
    theme.colors({ ink: { tone: 0 } });
    expect(theme.getConfig().darkTone).toEqual(window(15, 100));
    glaze.configure({ darkTone: [20, 90] });
    expect(theme.getConfig().darkTone).toEqual(window(20, 100));
    glaze.configure({ darkTone: false });
    expect(theme.getConfig().darkTone).toEqual(window(0, 100));
  });

  it('lets user-picked black flip to white in dark and keeps the app lo', () => {
    const black = glaze.color('#000000', { darkTone: { hi: 100 } });
    expect(black.resolve().dark.t).toBeCloseTo(1, 9);
    const gray = glaze.color('#808080', { darkTone: { hi: 100 } });
    const before = gray.resolve().dark.t;
    glaze.configure({ darkTone: [40, 95] });
    expect(gray.resolve().dark.t).not.toBeCloseTo(before, 6);
    expect(black.resolve().dark.t).toBeCloseTo(1, 9);
  });

  it("merges a partial window in extend() with the parent's", () => {
    const parent = glaze(280, 60, { darkTone: [20, 90] });
    const child = parent.extend({ config: { darkTone: { hi: 100 } } });
    expect(child.getConfig().darkTone).toEqual(window(20, 100));

    // Two partial layers stay live for the field neither sets.
    const loose = glaze(280, 60, { darkTone: { lo: 25 } });
    const looseChild = loose.extend({ config: { darkTone: { hi: 100 } } });
    expect(looseChild.getConfig().darkTone).toEqual(window(25, 100));
    glaze.configure({ darkTone: { eps: 0.2 } });
    expect(looseChild.getConfig().darkTone).toEqual(window(25, 100, 0.2));
  });

  it("merges a partial export override with the instance's window", () => {
    const theme = glaze(280, 60, { darkTone: [20, 90] });
    theme.colors({ ink: { tone: 0 } });
    expect(theme.export({ darkTone: { hi: 100 } }).config?.darkTone).toEqual(
      window(20, 100),
    );
  });

  it("merges a value token's partial lightTone with its own default", () => {
    // A value token preserves its light tone (`lightTone: false`), so a
    // partial window fills in from [0, 100], not from the global [10, 100].
    const token = glaze.color('#0a0a0a', { lightTone: { hi: 90 } });
    expect(token.export().config?.lightTone).toEqual(window(0, 90));
  });

  it('validates the merged window', () => {
    expect(() => glaze.configure({ darkTone: { lo: 120 } })).toThrow(
      'glaze: darkTone lo (120) is above hi (95).',
    );
    expect(() =>
      glaze.configure({ darkTone: { hi: 'x' as unknown as number } }),
    ).toThrow('glaze: darkTone hi must be a finite number (got "x").');
    const theme = glaze(280, 60, { darkTone: { eps: 0 } });
    expect(() => theme.getConfig()).toThrow(/darkTone eps must be/);
  });

  it('reads a partial window by property access', () => {
    const partial = Object.create({ hi: 100 }) as { hi: number };
    const theme = glaze(280, 60, { darkTone: partial });
    expect(theme.getConfig().darkTone).toEqual(window(15, 100));
  });
});
