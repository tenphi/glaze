/**
 * The status themes "Designing a palette" extends from its default theme,
 * each rendered as a small notice painted with that theme's own tokens. Only
 * the button shadow comes from the default theme.
 * The label line counts the tokens each theme carries, so the effect of
 * `inherit: false` is visible: siblings carry only the inherited subset.
 */

import type { ReactNode } from 'react';
import { tasty } from '@tenphi/cookbook/styling';
import { Eyebrow, Figure } from '../primitives';
import { SCHEME_LABELS, paint } from '../glaze-docs';
import type { Scheme, SchemeChoice, SchemeColors } from '../glaze-docs';
import { PrimaryButton } from './PalettePreview';
import { paletteThemes } from './palette';
import type { GlazeTheme } from '../../../src/index.ts';

const List = tasty({ styles: { display: 'grid', gap: '1.5x' } });

const Item = tasty({ styles: { display: 'grid', gap: '0.75x' } });

const Notice = tasty({
  styles: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1x 1.5x',
    alignItems: 'center',
    padding: '1.5x 2x',
    radius: '1r',
    border: '1bw solid #border',
  },
});

const Dot = tasty({
  as: 'span',
  styles: { width: '1.75x', height: '1.75x', radius: 'round' },
});
/** A token prefix in the uppercase label, kept in the case it is written in. */
const Prefix = tasty({
  as: 'span',
  styles: { preset: 'code', textTransform: 'none', letterSpacing: '0' },
});
const Strong = tasty({
  as: 'span',
  styles: { preset: 'body', fontWeight: 600 },
});
const Link = tasty({
  as: 'span',
  styles: { preset: 'small', fontWeight: 600, textDecoration: 'underline' },
});
/**
 * The notice's buttons. They wrap as one group, so a narrow notice moves both
 * to the next line together, still at the right edge.
 */
const Actions = tasty({
  as: 'span',
  styles: { display: 'flex', gap: '1x', marginLeft: 'auto' },
});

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

interface Entry {
  name: string;
  prefix: string;
  count: number;
  colors: Record<string, SchemeColors>;
}

function buildEntries(): Entry[] {
  const themes = paletteThemes();
  const colorsOf = (theme: GlazeTheme) =>
    theme.json({
      format: 'rgb',
      modes: { dark: true, highContrast: true },
    }) as Record<string, SchemeColors>;
  // A shadow falls on the page, so every theme casts the default theme's.
  const shadow = colorsOf(themes[0][1])['shadow-accent'];
  return themes.map(([name, theme]) => ({
    name,
    prefix: name === 'default' ? '' : `${name}-`,
    count: theme.list().length,
    colors: { ...colorsOf(theme), 'shadow-accent': shadow },
  }));
}

function Notices(props: { entries: Entry[]; scheme: SchemeChoice }) {
  return (
    <List>
      {props.entries.map((e) => {
        const c = (n: string) => paint(e.colors[n], props.scheme);
        return (
          <Item key={e.name}>
            <Eyebrow>
              {e.name} · {e.count} tokens ·{' '}
              {e.prefix ? <Prefix>{e.prefix}*</Prefix> : 'unprefixed'}
            </Eyebrow>
            <Notice styles={{ fill: c('surface') }}>
              <Dot styles={{ fill: c('accent-icon') }} />
              <Strong styles={{ color: c('surface-text') }}>
                Deploy finished
              </Strong>
              <Link styles={{ color: c('accent-text') }}>View logs</Link>
              <Actions>
                <PrimaryButton
                  colors={e.colors}
                  scheme={props.scheme}
                  state="disabled"
                >
                  Undo
                </PrimaryButton>
                <PrimaryButton colors={e.colors} scheme={props.scheme}>
                  Retry
                </PrimaryButton>
              </Actions>
            </Notice>
          </Item>
        );
      })}
    </List>
  );
}

export default function StatusThemes(props: {
  schemes?: Scheme[];
  caption?: ReactNode;
}) {
  const entries = buildEntries();
  return (
    <Figure caption={props.caption}>
      {props.schemes ? (
        <Columns>
          {props.schemes.map((s) => (
            <Cell key={s}>
              <Eyebrow>{SCHEME_LABELS[s]}</Eyebrow>
              <Notices entries={entries} scheme={s} />
            </Cell>
          ))}
        </Columns>
      ) : (
        <Notices entries={entries} scheme="auto" />
      )}
    </Figure>
  );
}
