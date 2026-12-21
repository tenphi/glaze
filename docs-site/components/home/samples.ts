/** Resolve each homepage example at build time, including the contrast
 * of the actual 8-bit colors visitors can copy from the samples. */
import { glaze, resolveContrastForMode } from '../../../src/index.ts';
import type {
  ContrastSpec,
  HexColor,
  RegularColorDef,
} from '../../../src/index.ts';
import { SCHEMES, literal } from '../glaze-docs.ts';

export const seeds = {
  strawberry: '#fa4462',
  orange: '#ff832c',
  lemon: '#ffcb26',
  lime: '#53ca5a',
  mint: '#0bc9b2',
  blueberry: '#3675ff',
  grape: '#7948f8',
  dragonfruit: '#f14bb1',
} as const;

export const metrics = {
  wcag: 'AA',
  apca: { apca: 'body' },
} as const;

function example(hex: HexColor, contrast: ContrastSpec) {
  const theme = glaze.fromHex(hex);
  const surface: RegularColorDef = { tone: [92, 100], saturation: 0.65 };
  const text = { base: 'surface', tone: '-1', contrast } as const;
  theme.colors({ surface, text });
  const steps = Array.from({ length: 8 }, (_, i) => (i + 1) * 10);
  for (const n of steps) {
    theme.color('step' + n, { base: 'surface', tone: `-${n}` });
  }

  const options = { modes: { highContrast: true } };
  const colors = theme.json({ ...options, format: 'rgb' });
  const values = theme.json({ ...options, format: 'hex' });
  const panels = SCHEMES.map((scheme) => {
    const ink = values.text[scheme] as HexColor;
    const paper = values.surface[scheme] as HexColor;
    const result = glaze.contrast(ink, paper);
    const { metric, target } = resolveContrastForMode(
      contrast,
      scheme.endsWith('Contrast'),
    );
    const score =
      metric === 'wcag'
        ? result.wcag.toFixed(2) + ':1'
        : 'Lc ' + result.apca.toFixed(1);
    const ramp = steps.map((n) => colors['step' + n][scheme]);
    const stops = ramp.map(
      (color, i) =>
        `${color} ${(100 * i) / ramp.length}% ${(100 * (i + 1)) / ramp.length}%`,
    );
    return {
      fill: colors.surface[scheme],
      color: colors.text[scheme],
      ramp: `linear-gradient(to right, ${stops.join(', ')})`,
      reading: {
        ink,
        paper,
        score,
        passed: Math.abs(result[metric]) >= target,
      },
    };
  });

  return { panels, hex, spec: literal(contrast), surface: literal(surface) };
}

export const samples = Object.entries(seeds).flatMap(([name, hex]) =>
  Object.entries(metrics).map(([metric, contrast]) => ({
    id: name + '-' + metric,
    ...example(hex, contrast),
  })),
);
export const initial = samples.find((s) => s.id === 'grape-wcag')!;
