/** The homepage hero. The rainbow ring doubles as a shuffle button. */
import { tasty } from '@tenphi/cookbook/styling';
import { Start, rainbow } from './Start';
import { Button } from './Elements';
import { Icon } from './Icons';

const Hero = tasty({
  as: 'section',
  styles: {
    position: 'relative',
    display: 'grid',
    gridColumns: { '': '55fr 45fr', '!@md': '1fr' },
    alignItems: 'center',
    blockPadding: { '': 'clamp(2x, 2vw, 3x) 1.5x', '!@md': '2x 0' },
    Title: {
      margin: 0,
      preset: 'hero-title',
      color: '#text',
      fontSize: {
        '': 'min(7.85vw, 6.35rem)',
        '!@md': 'min(11vw, 5rem)',
        '!@sm': '14vw',
      },
      fontWeight: 795,
      lineHeight: '0.98',
      letterSpacing: '-0.044em',
    },
    Color: {
      display: 'block',
      width: 'max-content',
      padding: '0.04em 0.06em 0.06em 0',
      ...rainbow,
    },
    Copy: {
      margin: 'clamp(2x, 1.8vw, 3x) top',
      width: { '': 'max 29em', '!@md': 'max 32em' },
      preset: 'body',
      color: '#text-soft',
      fontSize: { '': 'clamp(1.05rem, 1.52vw, 1.3rem)', '!@md': '1.1rem' },
      lineHeight: '1.48',
      letterSpacing: '-0.022em',
      textWrap: 'pretty',
    },
    Intro: { fontWeight: 640, color: '#text' },
  },
  elements: {
    Title: 'h1',
    Color: 'span',
    Intro: 'strong',
    Copy: 'p',
  },
});

const Artwork = tasty({
  as: Button,
  styles: {
    display: 'block',
    position: { '': 'relative', '!@md': 'absolute', '!@sm': 'relative' },
    inset: { '': 'auto', '!@md': '0 top right', '!@sm': 'auto' },
    width: { '': '100%', '!@md': '32%', '!@sm': 'min(77vw, 20rem)' },
    margin: { '': '0', '!@sm': '2x auto 0' },
    border: 'none',
    fill: '#clear',
    color: '#text',
    cursor: 'pointer',
    padding: 0,
    radius: 'round',
    Art: {
      width: '100%',
      display: 'block',
      height: 'auto',
      transition: {
        '': 'transform 400ms cubic-bezier(.15,.9,.3,1.4)',
        '@reduced-motion': 'none',
      },
      transform: {
        '': 'none',
        ':hover & !@reduced-motion': 'rotate(6deg) translateY(-2%)',
        'pressed & !@reduced-motion': 'rotate(-8deg) scale(0.94)',
      },
    },
    Doodles: {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      transition: { '': 'transform 350ms ease-out', '@reduced-motion': 'none' },
      transform: {
        '': 'none',
        ':hover & !@reduced-motion': 'scale(1.06) rotate(-3deg)',
      },
    },
  },
  elements: { Art: 'img', Doodles: 'svg' },
});

export default function Billboard() {
  return (
    <Hero>
      <div>
        <Hero.Title id="_top" data-page-title="">
          One theme. <Hero.Color>Four modes.</Hero.Color>
        </Hero.Title>
        <Hero.Copy>
          <Hero.Intro>
            Glaze is a declarative color library for TypeScript.
          </Hero.Intro>{' '}
          Set tone steps and contrast targets once. Get light and dark themes,
          each with a high-contrast mode.
        </Hero.Copy>
        <Start />
      </div>
      <Artwork
        type="button"
        aria-label="Shuffle the theme color"
        title="Shuffle the theme color"
        data-shuffle=""
      >
        <Artwork.Art
          src="/assets/rainbow-glaze.svg"
          width={540}
          height={440}
          alt=""
          fetchPriority="high"
        />
        <Artwork.Doodles viewBox="0 0 540 440" aria-hidden="true" fill="none">
          <g
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M92 57Q97 89 119 92Q96 95 92 126Q88 96 65 93Q87 88 92 57Z"
              fill="#ffce3c"
            />
            <path
              d="M470 278Q475 310 501 317Q475 322 470 356Q464 322 438 317Q464 310 470 278Z"
              fill="#ff6196"
            />
            <path d="M430 48L442 26M449 61L473 44M464 78L484 75" />
            <path d="M62 304L43 313M76 326L56 345M95 343L85 363" />
          </g>
          <path
            d="M56 126Q58 142 72 145Q58 147 56 164Q53 148 40 145Q53 142 56 126ZM417 347Q420 365 435 368Q420 371 417 390Q414 371 399 368Q414 365 417 347Z"
            fill="currentColor"
          />
        </Artwork.Doodles>
      </Artwork>
    </Hero>
  );
}
