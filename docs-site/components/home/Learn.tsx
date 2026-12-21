/** The guide, matching source and CLI commands for the selected sample. */
import type { ReactNode } from 'react';
import { tasty } from '@tenphi/cookbook/styling';
import { Button } from './Elements';
import { Icon } from './Icons';
import { initial } from './samples';

export const Section = tasty({
  as: 'section',
  'data-not-content': '',
  styles: {
    display: 'grid',
    gridColumns: {
      '': 'minmax(0, 0.85fr) minmax(0, 1.15fr)',
      '!@md': 'minmax(0, 1fr)',
    },
    alignItems: 'center',
    gap: { '': 'clamp(4x, 6vw, 11x)', '!@md': '4x' },
    blockPadding: 'clamp(5x, 6vw, 10x)',
    border: '1bw solid #text bottom',
    color: '#text',
    Title: {
      $: 'Prose h2',
      preset: 'h2',
      margin: 0,
      fontSize: 'clamp(2rem, 3.65vw, 3.25rem)',
      fontWeight: 770,
      lineHeight: '1.04',
      letterSpacing: '-0.045em',
      textWrap: 'balance',
    },
    Copy: {
      $: 'Prose > p',
      preset: 'body',
      fontSize: 'clamp(1rem, 1.38vw, 1.2rem)',
      lineHeight: '1.5',
      margin: '2x top',
      color: '#text-soft',
      letterSpacing: '-0.015em',
      textWrap: 'pretty',
    },
    Link: {
      $: 'Prose > p a',
      color: { '': '#text', '@own(:hover)': '#accent-text' },
      fontWeight: 650,
      textDecoration: 'underline',
      textUnderlineOffset: '0.25em',
    },
    Accent: { $: 'Prose h2 em', color: '#accent-text', fontStyle: 'normal' },
  },
});

const Example = tasty({
  styles: {
    border: '1bw solid #text',
    radius: '2r',
    overflow: 'clip',
    fill: '#syntax-bg',
    color: '#syntax-text',
    Header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      border: '1bw solid #border bottom',
      padding: '1x 2x 1x 2.5x',
      preset: 'code',
      fontWeight: 620,
      fill: '#surface',
    },
    Code: {
      display: 'block',
      margin: 0,
      padding: '2.5x',
      preset: 'code',
      fontSize: 'clamp(0.78rem, 1.1vw, 0.93rem)',
      lineHeight: '1.6',
      overflowX: 'auto',
    },
    Key: { color: '#syntax-keyword' },
    String: { color: '#syntax-string', fontWeight: 650 },
    Command: {
      padding: '1.75x 1.5x 1.75x 2.5x',
      alignItems: 'center',
      display: 'flex',
      gap: '1x',
      border: { '': '1bw solid #border top', '@own(:first-child)': 'none' },
    },
    Snippet: { flexGrow: '1', minWidth: '0', overflowWrap: 'anywhere' },
    Label: {
      display: 'block',
      preset: 'small',
      fontWeight: 650,
      color: '#text-soft',
      margin: '0.5x bottom',
    },
    Shell: { preset: 'code', fontSize: '0.88rem', color: '#syntax-text' },
    Button: {
      flexShrink: '0',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.75x',
      color: '#text',
      fill: { '': '#clear', '@own(:hover)': '#surface-3' },
      radius: '1r',
      padding: '0 1x',
      border: 'none',
      preset: 'small',
      fontWeight: 610,
    },
  },
  elements: {
    Header: 'div',
    Code: 'pre',
    Key: 'span',
    String: 'span',
    Command: 'div',
    Snippet: 'div',
    Label: 'span',
    Shell: 'code',
  },
});

export const Status = tasty({
  styles: {
    position: 'fixed',
    inset: 'auto 0 3x',
    margin: 'auto',
    width: 'max-content',
    maxWidth: '90vw',
    fill: '#text',
    color: '#surface',
    radius: 'round',
    zIndex: '5',
    preset: 'small',
    fontWeight: 600,
    pointerEvents: 'none',
    padding: { '': '1.25x 2.5x', ':empty': '0' },
  },
});

export function Source() {
  return (
    <Example>
      <Example.Header>
        theme.ts
        <Button
          data-element="Button"
          type="button"
          data-copy-source=""
          aria-label="Copy theme.ts"
        >
          <Icon name="copy" size={16} /> Copy
        </Button>
      </Example.Header>
      <Example.Code tabIndex={0} data-source="">
        <Example.Key>import</Example.Key>
        {' { glaze } from '}
        <Example.String>'@tenphi/glaze'</Example.String>
        {';\n\n'}
        <Example.Key>export const</Example.Key>
        {' theme = glaze.fromHex('}
        <Example.String data-seed-hex="">{`'${initial.hex}'`}</Example.String>
        {`);\ntheme.colors({
  surface: ${initial.surface},
  text: {
    base: 'surface', tone: '-1',
    contrast: `}
        <Example.String data-spec="">{initial.spec}</Example.String>
        {`,
  },
});

`}
        <Example.Key>for</Example.Key>
        {` (let n = 10; n <= 80; n += 10) {
  theme.color('step' + n, {
    base: 'surface', tone: \`-\${n}\`,
  });
}

`}
        <Example.Key>export const</Example.Key>
        {" css = theme.css({ format: 'hex' });"}
      </Example.Code>
    </Example>
  );
}

function Command({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Example.Command>
      <Example.Snippet>
        <Example.Label>{label}</Example.Label>
        <Example.Shell>npx @tenphi/glaze {children}</Example.Shell>
      </Example.Snippet>
      <Button
        data-element="Button"
        type="button"
        data-copy-command=""
        aria-label={`Copy command to ${label.toLowerCase()}`}
      >
        <Icon name="copy" size={18} />
      </Button>
    </Example.Command>
  );
}

const light = initial.panels[0].reading;

export function Commands() {
  return (
    <Example>
      <Command label="Check the theme">inspect theme.ts</Command>
      <Command label="Measure text contrast in light mode">
        contrast <span data-pair="">{`'${light.ink}' '${light.paper}'`}</span>
      </Command>
      <Command label="Try a seed on white">
        color <span data-seed-hex="">{`'${initial.hex}'`}</span>
        {" --base '#fff' --contrast AA"}
      </Command>
      <Command label="Find hand-written color math">audit src</Command>
    </Example>
  );
}
