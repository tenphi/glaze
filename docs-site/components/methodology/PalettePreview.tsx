/**
 * The product UI that "Designing a palette" grows step by step. Every part is
 * painted with the tokens of `palette.ts` and appears only once the
 * walkthrough has defined them, so each step shows exactly the palette so far.
 *
 * Follows the reader's appearance by default; `schemes` renders pinned,
 * labeled variants side by side.
 */

import type { ReactNode } from 'react';
import { tasty } from '@tenphi/cookbook/styling';
import { Eyebrow, Figure } from '../primitives';
import {
  SCHEMES,
  SCHEME_LABELS,
  borderIn,
  paint,
  resolveDemo,
} from '../glaze-docs';
import type {
  ResolvedDemo,
  Scheme,
  SchemeChoice,
  SchemeColors,
} from '../glaze-docs';
import { BRAND_HUE, LAST_STEP, SEED_SATURATION, colorsUpTo } from './palette';
import type { StepId } from './palette';

// Each part is a top-level Tasty component, so it takes render-time colors.

const Page = tasty({
  styles: {
    display: 'grid',
    gap: '2x',
    padding: '2x',
    radius: '$card-radius',
    border: '1bw solid #border',
    gridColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
    alignItems: 'start',
  },
});

const Card = tasty({
  styles: {
    display: 'grid',
    gap: '1.25x',
    padding: '2x',
    radius: '1r',
    alignContent: 'start',
  },
});

const Stack = tasty({ styles: { display: 'grid', gap: '0.5x' } });

const Row = tasty({
  styles: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1x',
    alignItems: 'center',
  },
});

const Meta = tasty({ as: 'span', styles: { preset: 'small' } });
const Title = tasty({ as: 'span', styles: { preset: 'h5', margin: '0' } });
const Body = tasty({ as: 'span', styles: { preset: 'body' } });
const Link = tasty({
  as: 'span',
  styles: { preset: 'small', fontWeight: 600, textDecoration: 'underline' },
});

/** Wireframe bar, shown in place of text before text tokens exist. */
const Bar = tasty({ styles: { height: '1x', radius: 'round' } });

const Dot = tasty({
  as: 'span',
  styles: {
    display: 'inline-block',
    width: '1.75x',
    height: '1.75x',
    radius: 'round',
  },
});

/** Every button has the same box, bordered or not. */
const Button = tasty({
  as: 'span',
  styles: {
    position: 'relative',
    display: 'inline-grid',
    placeItems: 'center',
    padding: '0.5x 1.25x',
    radius: '1r',
    preset: 'small',
    fontWeight: 600,
  },
});

/** A translucent color composited over its parent. */
const Layer = tasty({
  as: 'span',
  styles: { position: 'absolute', inset: '0', radius: '1r' },
});

/** Content above a `Layer`. */
const Above = tasty({ as: 'span', styles: { position: 'relative' } });

const Field = tasty({
  styles: { display: 'flex', padding: '0.75x 1.25x', radius: '1r' },
});

const ListRow = tasty({
  styles: {
    position: 'relative',
    display: 'grid',
    padding: '0.75x 1.25x',
    radius: '1r',
  },
});

/** The four states of one kind of button, in a line where they fit. */
const States = tasty({
  styles: {
    display: 'grid',
    gap: '1x',
    gridColumns: 'repeat(auto-fit, minmax(5.5rem, 1fr))',
  },
});

/** Labeled previews side by side. */
const Columns = tasty({
  styles: {
    display: 'grid',
    gap: '2x',
    gridColumns: 'repeat(auto-fit, minmax(17rem, 1fr))',
  },
});

const Cell = tasty({
  styles: { display: 'grid', gap: '1x', alignContent: 'start' },
});

/** A raised button hugs its bottom edge: negative spread, device pixels. */
const LINE = '0 1px 2px -0.5px';
const TAIL = '0 2px 4px -1px';

export type ButtonState = 'default' | 'hover' | 'pressed' | 'disabled';

const STATES: [ButtonState, string][] = [
  ['default', 'Default'],
  ['hover', 'Hover'],
  ['pressed', 'Pressed'],
  ['disabled', 'Disabled'],
];

interface PaintProps {
  colors: ResolvedDemo['colors'];
  scheme: SchemeChoice;
}

function boxShadow(
  { colors, scheme }: PaintProps,
  name: string,
  ...geometry: string[]
) {
  if (!(name in colors)) return {};
  const out = {} as SchemeColors;
  for (const s of SCHEMES) {
    out[s] = geometry.map((g) => `${g} ${colors[name][s]}`).join(', ');
  }
  return { shadow: paint(out, scheme) };
}

function borderOf({ colors, scheme }: PaintProps) {
  return colors.border ? { border: borderIn(colors.border, scheme) } : {};
}

/** A solid button: one opaque fill per state, and no border. */
export function PrimaryButton(
  props: PaintProps & { state?: ButtonState; children: ReactNode },
) {
  const { colors, scheme, state = 'default' } = props;
  const c = (name: string) => paint(colors[name], scheme);
  const fill = {
    default: 'accent-surface',
    hover: 'accent-surface-hover',
    pressed: 'accent-surface-pressed',
    disabled: 'disabled-fill',
  }[state];
  if (!(fill in colors)) return null;
  const disabled = state === 'disabled';
  return (
    <Button
      styles={{
        fill: c(fill),
        border: '1bw solid #clear',
        color: c(disabled ? 'disabled-text' : 'accent-surface-text'),
        ...(disabled ? {} : boxShadow(props, 'shadow-accent', LINE, TAIL)),
      }}
    >
      {props.children}
    </Button>
  );
}

/** A bordered button: a tint of its own text over the surface per state. */
export function OutlineButton(
  props: PaintProps & { state?: ButtonState; children: ReactNode },
) {
  const { colors, scheme, state = 'default' } = props;
  const c = (name: string) => paint(colors[name], scheme);
  const disabled = state === 'disabled';
  const layer = state === 'hover' || state === 'pressed' ? state : undefined;
  if (!((disabled ? 'disabled-surface' : 'hover') in colors)) return null;
  return (
    <Button
      styles={{
        fill: c(disabled ? 'disabled-surface' : 'surface'),
        color: c(disabled ? 'disabled-text' : 'surface-text'),
        ...borderOf(props),
        ...(disabled ? {} : boxShadow(props, 'shadow-sm', LINE)),
      }}
    >
      {layer ? <Layer styles={{ fill: c(layer) }} /> : null}
      <Above>{props.children}</Above>
    </Button>
  );
}

/** The UI itself, for a resolved palette. Parts without a token are left out. */
export function PreviewUi(props: { demo: ResolvedDemo; scheme: SchemeChoice }) {
  const { colors } = props.demo;
  const paintProps = { colors, scheme: props.scheme };
  const has = (name: string) => name in colors;
  const c = (name: string) => paint(colors[name], props.scheme);
  const border = borderOf(paintProps);

  const report = (
    <Card
      styles={{
        fill: c('surface'),
        ...border,
        ...boxShadow(paintProps, 'shadow-md', '0 0.25rem 1rem'),
      }}
    >
      {has('surface-text') ? (
        <Stack>
          <Meta styles={{ color: c('surface-text-soft-2') }}>
            Quarterly report
          </Meta>
          <Title styles={{ color: c('surface-text') }}>Revenue is up 12%</Title>
          <Body styles={{ color: c('surface-text-soft') }}>
            Every color here was resolved by Glaze for the scheme you are
            viewing.
          </Body>
        </Stack>
      ) : (
        <Stack>
          <Bar styles={{ width: '40%', fill: c('surface-3') }} />
          <Bar styles={{ width: '75%', fill: c('surface-3') }} />
          <Bar styles={{ width: '90%', fill: c('surface-3') }} />
        </Stack>
      )}
      {has('accent-text') ? (
        <Row>
          <Dot styles={{ fill: c('accent-icon') }} />
          <Link styles={{ color: c('accent-text') }}>View details</Link>
        </Row>
      ) : null}
      {has('accent-surface') ? (
        <Row>
          <PrimaryButton {...paintProps}>Publish</PrimaryButton>
          <OutlineButton {...paintProps}>Schedule</OutlineButton>
        </Row>
      ) : null}
    </Card>
  );

  const states = has('accent-surface') ? (
    <Card styles={{ fill: c('surface'), gridColumn: '1 / -1', ...border }}>
      {[PrimaryButton, OutlineButton].map((Part, i) => (
        <States key={i}>
          {STATES.map(([state, label]) => (
            <Part key={state} {...paintProps} state={state}>
              {label}
            </Part>
          ))}
        </States>
      ))}
    </Card>
  ) : null;

  const list = has('selected') ? (
    <Card
      styles={{
        fill: c('surface'),
        ...border,
        ...boxShadow(paintProps, 'shadow-lg', '0 0.5rem 2rem'),
      }}
    >
      <Field
        styles={{
          fill: c('surface'),
          ...border,
          ...boxShadow(paintProps, 'focus', '0 0 0 2px'),
        }}
      >
        <Body styles={{ color: c('surface-text-soft-2') }}>
          Search reports…
        </Body>
      </Field>
      <Stack>
        {[
          ['Revenue', undefined],
          ['Expenses · hover', 'hover'],
          ['Payroll · selected', 'selected'],
        ].map(([label, layer]) => (
          <ListRow key={label} styles={{ fill: c('surface') }}>
            {layer ? <Layer styles={{ fill: c(layer) }} /> : null}
            <Above>
              <Body styles={{ color: c('surface-text') }}>{label}</Body>
            </Above>
          </ListRow>
        ))}
      </Stack>
    </Card>
  ) : null;

  return (
    <Page styles={{ fill: c('surface-2') }} data-not-content="">
      {report}
      {list}
      {states}
    </Page>
  );
}

export interface PalettePreviewProps {
  /** Show the palette as it stands after this step. Default: all of it. */
  step?: StepId;
  /** Pinned schemes side by side, labeled with the scheme name. */
  schemes?: Scheme[];
  caption?: ReactNode;
}

export default function PalettePreview(props: PalettePreviewProps) {
  const demo = resolveDemo({
    hue: BRAND_HUE,
    saturation: SEED_SATURATION,
    colors: colorsUpTo(props.step ?? LAST_STEP),
  });
  return (
    <Figure caption={props.caption}>
      {props.schemes ? (
        <Columns>
          {props.schemes.map((s) => (
            <Cell key={s}>
              <Eyebrow>{SCHEME_LABELS[s]}</Eyebrow>
              <PreviewUi demo={demo} scheme={s} />
            </Cell>
          ))}
        </Columns>
      ) : (
        <PreviewUi demo={demo} scheme="auto" />
      )}
    </Figure>
  );
}
