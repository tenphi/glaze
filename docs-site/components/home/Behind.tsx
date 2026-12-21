import type { ReactNode } from 'react';
import { tasty } from '@tenphi/cookbook/styling';
import { formatRgb, fromTone } from '../../../src/index.ts';
import { cardShadow } from './Elements';

const Profile = tasty({
  styles: {
    display: 'flex',
    alignItems: 'center',
    gap: '2x',
    margin: '3x 0',
    Portrait: {
      position: 'relative',
      width: 'clamp(4.5rem, 8vw, 7rem)',
      flexShrink: '0',
      radius: '48% 52% 43% 57%',
      border: '2px solid #text',
      fill: '#ffce3c',
      transform: 'rotate(-6deg)',
    },
    Face: { display: 'block', width: '100%', height: 'auto' },
    Spark: { position: 'absolute', inset: '-6% top, 0 right', width: '30%' },
    Byline: {
      $: 'p',
      margin: 0,
      preset: 'small',
      fontSize: '0.95rem',
      color: '#text-soft',
    },
    Name: {
      $: 'p a',
      display: 'block',
      width: 'fit-content',
      margin: '0.15em 0',
      color: { '': '#text', '@own(:hover)': '#accent-text' },
      fontSize: 'clamp(1.15rem, 2vw, 1.7rem)',
      lineHeight: '1.2',
      fontWeight: 720,
      letterSpacing: '-0.035em',
      textDecoration: 'none',
    },
  },
  elements: { Portrait: 'div', Face: 'img', Spark: 'svg' },
});

export function Creator({ children }: { children: ReactNode }) {
  return (
    <Profile>
      <Profile.Portrait aria-hidden="true">
        <Profile.Face
          src="/assets/andrey-yamanov.svg"
          alt=""
          width={300}
          height={300}
          loading="lazy"
        />
        <Profile.Spark viewBox="0 0 36 36">
          <path
            d="M18 2Q20 16 34 18Q20 20 18 34Q16 20 2 18Q16 16 18 2Z"
            fill="#ff6196"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </Profile.Spark>
      </Profile.Portrait>
      {children}
    </Profile>
  );
}

const Post = tasty({
  as: 'article',
  styles: {
    position: 'relative',
    border: '2px solid #text',
    radius: '2.5r',
    shadow: cardShadow,
    padding: 'clamp(2.5x, 2.5vw, 4x)',
    fill: { '': '#accent-text.05', '@hc': '#surface' },
    Meta: { preset: 'small', color: '#accent-text', fontWeight: 650 },
    Title: {
      $: 'h3',
      preset: 'h3',
      margin: '1x 0 0',
      fontWeight: 730,
      letterSpacing: '-0.035em',
      fontSize: 'clamp(1.4rem, 2.15vw, 2rem)',
      lineHeight: '1.12',
      textWrap: 'balance',
    },
    Link: {
      $: 'h3 a',
      color: { '': '#text', ':hover': '#accent-text' },
      textDecoration: 'none',
    },
    Target: {
      $: 'h3 a::after',
      content: '""',
      position: 'absolute',
      inset: 0,
      radius: '2.5r',
    },
    Summary: {
      $: 'p',
      clear: 'both',
      preset: 'body',
      margin: 0,
      padding: '2x top',
      fontSize: 'clamp(1rem, 1.3vw, 1.125rem)',
      lineHeight: '1.5',
      color: '#text-soft',
      textWrap: 'pretty',
    },
    Fan: {
      float: 'right',
      width: '32%',
      margin: '0 0 0 1x',
      transition: { '': 'transform 260ms ease-out', '@reduced-motion': 'none' },
      transform: {
        '': 'none',
        '(:hover | :focus-within) & !@reduced-motion':
          'rotate(6deg) scale(1.05)',
      },
    },
  },
  elements: { Fan: 'svg', Meta: 'div' },
});

/** Each leaf of the fan uses the same four OKHST tones. */
function SwatchFan() {
  const tones = [45, 60, 75, 90];
  return (
    <Post.Fan
      viewBox="0 0 218 178"
      aria-hidden="true"
      fill="none"
      stroke="#211d28"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <g transform="translate(78 136)">
        {[285, 238, 170, 83, 12].map((hue, i) => (
          <g key={hue} transform={`rotate(${82 - i * 26})`}>
            <rect
              x="-20"
              y="-117"
              width="40"
              height="138"
              rx="8"
              fill="#211d28"
            />
            <rect
              x="-20"
              y="-121"
              width="40"
              height="138"
              rx="8"
              fill="#fffdf7"
            />
            {tones.map((tone, j) => (
              <rect
                key={tone}
                x="-16"
                y={-117 + j * 25}
                width="32"
                height="25"
                rx="2"
                fill={formatRgb(hue, 1, fromTone(tone))}
                stroke="none"
              />
            ))}
            <path
              d="M-9-109h13"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        ))}
        <circle r="7" fill="#ffce3c" />
      </g>
      <path
        d="M175 8Q177 26 193 28Q177 30 175 48Q173 30 157 28Q173 26 175 8Z"
        fill="#ffce3c"
        stroke="currentColor"
      />
      <path
        d="M20 92l-11-3m18 16-17 5m27 6-7 11"
        stroke="currentColor"
        strokeLinecap="round"
      />
    </Post.Fan>
  );
}

export function Essay({ children }: { children: ReactNode }) {
  return (
    <Post>
      <SwatchFan />
      <Post.Meta>Article · 17 min read</Post.Meta>
      {children}
    </Post>
  );
}
