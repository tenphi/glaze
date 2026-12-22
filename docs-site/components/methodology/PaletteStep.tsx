/**
 * One step of "Designing a palette": the tokens that step adds, each drawn in
 * the context it is used in (text on its base, a label on its fill, a layer
 * over its surface, a box casting its shadow), followed by the product UI
 * built from the whole palette so far.
 *
 * Value lines are measured from the resolved theme: tone, opacity, the WCAG
 * ratio a color has against what it sits on, and the tone step a shadow lands
 * once composited.
 */

import type { ReactNode } from 'react';
import { tasty } from '@tenphi/cookbook/styling';
import { Chip, ChipBlock, Eyebrow, Figure, Layer } from '../primitives';
import SchemeValue from '../SchemeValue';
import {
  SCHEMES,
  SCHEME_LABELS,
  borderIn,
  fmt,
  paint,
  resolveDemo,
  toneOf,
  variantOf,
  wcagContrast,
} from '../glaze-docs';
import type {
  ResolvedDemo,
  Scheme,
  SchemeChoice,
  SchemeColors,
} from '../glaze-docs';
import {
  LIGHTING_EPS,
  okhslToLinearSrgb,
  relativeLuminanceFromLinearRgb,
  toneFromY,
  variantToOkhsl,
} from '../../../src/index.ts';
import {
  compositeOverGamma,
  toDisplayGamma,
} from '../../../src/okhsl-color-math.ts';
import type { ColorDef, ResolvedColorVariant } from '../../../src/index.ts';
import { PreviewUi } from './PalettePreview';
import {
  BRAND_HUE,
  KIND,
  LABEL,
  SEED_SATURATION,
  STEPS,
  colorsUpTo,
} from './palette';
import type { Kind, StepId } from './palette';

const Glyph = tasty({
  as: 'span',
  styles: { position: 'relative', preset: 'h5', margin: '0' },
});

const Dot = tasty({
  styles: { width: '3x', height: '3x', radius: 'round' },
});

const Frame = tasty({
  styles: { width: '70%', height: '4x', radius: '1r' },
});

/**
 * A swatch. Across the content column it stacks the color over its label.
 * On a phone, and in a side-by-side scheme column (`row`), it sets the
 * color beside the label instead, so a long name and its value line each keep
 * one line and neighboring swatches stay aligned.
 */
const SwatchChip = tasty(Chip, {
  modProps: { row: Boolean },
  styles: {
    gridRows: { '': 'minmax(4.5rem, auto)', '@sm & !row': '4.5rem auto' },
    gridColumns: {
      '': '5rem minmax(0, 1fr)',
      '@sm & !row': 'minmax(0, 1fr)',
    },
    Label: { alignContent: { '': 'center', '@sm & !row': 'start' } },
  },
});

/**
 * The swatches of one step: up to three across, one per line on a phone. A
 * step with fewer tokens spreads them over the row, so a long name still fits.
 */
const Swatches = tasty({
  styles: {
    display: 'grid',
    gap: '1.5x',
    gridColumns: {
      '': 'minmax(0, 1fr)',
      '@sm': 'repeat(auto-fit, minmax(11rem, 1fr))',
    },
  },
});

/** The swatches inside one of several side-by-side scheme columns. */
const CellSwatches = tasty({
  styles: { display: 'grid', gap: '1x' },
});

const Columns = tasty({
  styles: {
    display: 'grid',
    gap: '2x',
    gridColumns: 'repeat(auto-fit, minmax(17rem, 1fr))',
  },
});

const Cell = tasty({
  styles: { display: 'grid', gap: '1.5x', alignContent: 'start' },
});

/** The color a token is measured against: what it sits on, or its label. */
function groundOf(def: ColorDef, kind: Kind): string | undefined {
  if (kind === 'label') return LABEL;
  if ('type' in def && (def.type === 'shadow' || def.type === 'glow')) {
    return def.bg;
  }
  if ('type' in def && def.type === 'mix') return def.base;
  return 'base' in def ? def.base : undefined;
}

function linearOf(v: ResolvedColorVariant) {
  const { h, s, l } = variantToOkhsl(v);
  return okhslToLinearSrgb(h, s, l, v.pastel ?? false);
}

/**
 * Lighting tone of a color's measured luminance: tone at `LIGHTING_EPS` (a 0.02
 * flare), the scale shadow and glow steps are measured on.
 */
function luminanceTone(v: ResolvedColorVariant): number {
  return toneFromY(relativeLuminanceFromLinearRgb(linearOf(v)), LIGHTING_EPS);
}

/** Lighting tone of `over` composited onto `under`, as the browser paints it. */
function compositeTone(
  over: ResolvedColorVariant,
  under: ResolvedColorVariant,
): number {
  return toneFromY(
    relativeLuminanceFromLinearRgb(
      compositeOverGamma(
        toDisplayGamma(linearOf(under)),
        toDisplayGamma(linearOf(over)),
        over.alpha,
      ),
    ),
    LIGHTING_EPS,
  );
}

function signed(n: number): string {
  const v = fmt(n, 1);
  return n > 0 ? `+${v}` : v.replace('-', '−');
}

/** Keeps a label and its number on one line. */
const NBSP = '\u00a0';

/**
 * Joins measurements into one value line. Each label stays with its number,
 * and a line that runs out of room breaks only after a separator.
 */
function line(...parts: string[]): string {
  return parts.join(`${NBSP}· `);
}

/** The measured value line of one token in one scheme. */
function valueLine(
  demo: ResolvedDemo,
  name: string,
  def: ColorDef,
  kind: Kind,
  scheme: Scheme,
): string {
  const v = variantOf(demo.resolved, name, scheme);
  const groundName = groundOf(def, kind);
  const ground = groundName
    ? variantOf(demo.resolved, groundName, scheme)
    : undefined;
  const tone = `tone${NBSP}${fmt(toneOf(v), 1)}`;
  const ratio = ground ? `${fmt(wcagContrast(v, ground), 2)}:1` : '';
  switch (kind) {
    case 'text':
    case 'icon':
    case 'border':
    case 'ring':
    case 'label':
      return ground ? line(tone, ratio) : tone;
    case 'cast':
    case 'layer': {
      const alpha = `α${NBSP}${fmt(v.alpha, 3)}`;
      const isLighting =
        'type' in def && (def.type === 'shadow' || def.type === 'glow');
      if (isLighting && ground) {
        const step = compositeTone(v, ground) - luminanceTone(ground);
        return line(alpha, `${signed(step)}${NBSP}tones`);
      }
      return 'type' in def ? alpha : line(tone, alpha);
    }
    default:
      return ground ? line(tone, ratio) : tone;
  }
}

function Swatch(props: {
  demo: ResolvedDemo;
  name: string;
  def: ColorDef;
  scheme: SchemeChoice;
  /** Color beside the label at every width (a side-by-side column). */
  row: boolean;
}) {
  const { demo, name, def, scheme } = props;
  const kind = KIND[name] ?? 'fill';
  const c = (n: string) => paint(demo.colors[n], scheme);
  const ground = groundOf(def, kind) ?? 'surface';

  let block: ReactNode;
  switch (kind) {
    case 'text':
      block = (
        <ChipBlock styles={{ fill: c(ground) }}>
          <Glyph styles={{ color: c(name) }}>Aa</Glyph>
        </ChipBlock>
      );
      break;
    case 'label':
      block = (
        <ChipBlock styles={{ fill: c(name) }}>
          <Glyph styles={{ color: c(ground) }}>Aa</Glyph>
        </ChipBlock>
      );
      break;
    case 'icon':
      block = (
        <ChipBlock styles={{ fill: c(ground), placeItems: 'center' }}>
          <Dot styles={{ fill: c(name) }} />
        </ChipBlock>
      );
      break;
    case 'border':
      block = (
        <ChipBlock styles={{ fill: c(ground), placeItems: 'center' }}>
          <Frame styles={{ border: borderIn(demo.colors[name], scheme) }} />
        </ChipBlock>
      );
      break;
    case 'ring': {
      const ring = {} as SchemeColors;
      for (const s of SCHEMES) ring[s] = `0 0 0 2px ${demo.colors[name][s]}`;
      block = (
        <ChipBlock styles={{ fill: c(ground), placeItems: 'center' }}>
          <Frame styles={{ fill: c(ground), shadow: paint(ring, scheme) }} />
        </ChipBlock>
      );
      break;
    }
    case 'cast': {
      const fg = 'fg' in def && def.fg ? def.fg : ground;
      const drop = {} as SchemeColors;
      for (const s of SCHEMES) {
        drop[s] = `0 0.5rem 1rem -0.125rem ${demo.colors[name][s]}`;
      }
      block = (
        <ChipBlock styles={{ fill: c(ground), placeItems: 'center' }}>
          <Frame styles={{ fill: c(fg), shadow: paint(drop, scheme) }} />
        </ChipBlock>
      );
      break;
    }
    case 'layer':
      block = (
        <ChipBlock styles={{ fill: c(ground) }}>
          <Layer styles={{ fill: c(name) }} />
        </ChipBlock>
      );
      break;
    default:
      block = <ChipBlock styles={{ fill: c(name) }} />;
  }

  const values = {} as Record<Scheme, string>;
  for (const s of SCHEMES) values[s] = valueLine(demo, name, def, kind, s);

  return (
    <SwatchChip row={props.row}>
      {block}
      <SwatchChip.Label>
        <SwatchChip.Name>{name}</SwatchChip.Name>
        <SwatchChip.Value>
          <SchemeValue values={values} scheme={scheme} />
        </SwatchChip.Value>
      </SwatchChip.Label>
    </SwatchChip>
  );
}

export interface PaletteStepProps {
  /** The walkthrough step to show. */
  step: StepId;
  /** Compare pinned schemes side by side instead of following the reader. */
  schemes?: Scheme[];
  /** Also render the product UI built so far. Default `true`. */
  preview?: boolean;
  caption?: ReactNode;
}

export default function PaletteStep(props: PaletteStepProps) {
  const demo = resolveDemo({
    hue: BRAND_HUE,
    saturation: SEED_SATURATION,
    colors: colorsUpTo(props.step),
  });
  const preview = props.preview ?? true;

  const body = (scheme: SchemeChoice) => {
    const row = scheme !== 'auto';
    const SwatchGrid = row ? CellSwatches : Swatches;
    return (
      <>
        <SwatchGrid>
          {Object.entries(STEPS[props.step]).map(([name, def]) => (
            <Swatch
              key={name}
              demo={demo}
              name={name}
              def={def}
              scheme={scheme}
              row={row}
            />
          ))}
        </SwatchGrid>
        {preview ? <PreviewUi demo={demo} scheme={scheme} /> : null}
      </>
    );
  };

  return (
    <Figure caption={props.caption}>
      {props.schemes ? (
        <Columns>
          {props.schemes.map((s) => (
            <Cell key={s}>
              <Eyebrow>{SCHEME_LABELS[s]}</Eyebrow>
              {body(s)}
            </Cell>
          ))}
        </Columns>
      ) : (
        body('auto')
      )}
    </Figure>
  );
}
