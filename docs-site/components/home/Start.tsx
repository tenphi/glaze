import { tasty } from '@tenphi/cookbook/styling';
import { Button } from './Elements';
import { Icon } from './Icons';

export const rainbow = {
  image:
    'linear-gradient(104deg, #glaze-berry 3%, #glaze-pink 29%, #glaze-grape 63%, #glaze-blue 96%)',
  backgroundClip: 'text',
  color: { '': '#clear', '@media(forced-colors: active)': 'CanvasText' },
};

const Actions = tasty({
  styles: {
    display: 'flex',
    flow: 'row wrap',
    alignItems: 'center',
    gap: { '': '1.5x', '!@sm': '1x' },
    margin: { '': '4x top', '!@md': '2.5x top' },
    justifyContent: { '': 'flex-start', closing: 'center' },
  },
});

const Action = tasty({
  as: 'a',
  styles: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: { '': '1.5x', '@media(w <= 57rem)': '0.5x' },
    height: { '': '3.25rem', '@media(w <= 57rem)': '2.8rem' },
    inlinePadding: { '': '2.75x', '@media(w <= 57rem)': '1.5x' },
    preset: 'body',
    fontWeight: 660,
    fontSize: { '': '1rem', '@media(w <= 57rem)': '0.88rem' },
    letterSpacing: '-0.02em',
    textDecoration: 'none',
    fill: { '': '#text', ':hover': '#accent-surface' },
    color: { '': '#surface', ':hover': '#accent-surface-text' },
    radius: 'round',
    whiteSpace: 'nowrap',
  },
});

const Install = tasty({
  as: Button,
  styles: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: { '': '2x', '@media(w <= 57rem)': '1x' },
    height: { '': '3.25rem', '@media(w <= 57rem)': '2.8rem' },
    padding: { '': '0 2.5x', '@media(w <= 57rem)': '0 1.5x' },
    border: '1bw solid #border',
    fill: { '': '#surface', ':hover': '#surface-2' },
    color: '#text',
    radius: 'round',
    preset: 'code',
    fontSize: { '': '0.94rem', '@media(w <= 57rem)': '0.78rem' },
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  },
});

export function Start({ closing = false }: { closing?: boolean }) {
  const command = 'npm i @tenphi/glaze';
  return (
    <Actions data-element="Actions" mods={{ closing }}>
      <Action href="/getting-started/">
        {closing ? 'Build a theme' : 'Get started'} <Icon name="arrow" />
      </Action>
      <Install type="button" aria-label={`Copy ${command}`} data-copy={command}>
        {command} <Icon name="copy" size={18} />
      </Install>
    </Actions>
  );
}

const Invitation = tasty({
  as: 'section',
  'data-not-content': '',
  styles: {
    position: 'relative',
    color: '#text',
    textAlign: 'center',
    blockPadding: 'clamp(6x, 7vw, 12x)',
    border: '1bw solid #text bottom',
    Heading: {
      margin: 0,
      fontSize: { '': 'min(5.5vw, 4.5rem)', '!@sm': '10.5vw' },
      fontWeight: 790,
      lineHeight: '1.04',
      letterSpacing: '-0.045em',
      textWrap: 'balance',
    },
    Color: {
      ...rainbow,
      padding: '0.04em',
      whiteSpace: 'nowrap',
    },
    Sprinkles: {
      position: 'absolute',
      inset: { '': '0 auto 0 0', '@own(:last-child)': '0 0 0 auto' },
      transform: { '@own(:last-child)': 'rotate(180deg)' },
      margin: { '': 'auto 0', '!@sm': '6x 0 0' },
      width: { '': '16%', '!@sm': '18%' },
      pointerEvents: 'none',
    },
  },
  elements: { Heading: 'h2', Color: 'span', Sprinkles: 'svg' },
});

function Sprinkles() {
  return (
    <Invitation.Sprinkles
      viewBox="0 0 170 200"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <path
        d="M92 57Q95 82 114 84Q95 87 92 111Q88 87 70 84Q88 81 92 57Z"
        fill="#ffce3c"
      />
      <path
        d="M28 115Q30 131 42 133Q30 135 28 151Q25 135 14 133Q25 131 28 115Z"
        fill="currentColor"
      />
      <rect
        x="17"
        y="34"
        width="32"
        height="11"
        rx="5.5"
        fill="#ff6196"
        transform="rotate(32 33 39)"
      />
      <rect
        x="92"
        y="148"
        width="30"
        height="11"
        rx="5.5"
        fill="#26d9d3"
        transform="rotate(-35 107 154)"
      />
      <circle cx="142" cy="31" r="4" fill="currentColor" stroke="none" />
      <circle cx="51" cy="86" r="3" fill="currentColor" stroke="none" />
    </Invitation.Sprinkles>
  );
}

export function Closing() {
  return (
    <Invitation aria-label="Start using Glaze">
      <Sprinkles />
      <Invitation.Heading>
        Bring your <Invitation.Color>own color.</Invitation.Color>
      </Invitation.Heading>
      <Start closing />
      <Sprinkles />
    </Invitation>
  );
}
