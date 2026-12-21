/** A single declaration shown in four schemes. The browser only switches
 * between precomputed Glaze results and copies the displayed values. */
import { tasty } from '@tenphi/cookbook/styling';
import { glaze, SCHEMES, SCHEME_LABELS } from '../glaze-docs';
import { initial, metrics, samples, seeds } from './samples';
import { Button, Radio, RadioGroup, cardShadow } from './Elements';
import { Icon } from './Icons';

const Card = tasty({
  as: 'section',
  styles: {
    border: '2px solid #text',
    radius: '2.5r',
    overflow: 'clip',
    shadow: cardShadow,
    color: '#text',
    preset: 'body',
    Toolbar: {
      display: 'flex',
      flow: 'row wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '1.75x',
      padding: {
        '': '2x 3x',
        '@media(w <= 62rem)': '1.75x',
        '@media(w <= 22rem)': '1.5x 1x',
      },
      border: '1bw solid #text bottom',
    },
    Group: {
      display: 'flex',
      alignItems: 'center',
      gap: {
        '': '2x',
        '@media(w <= 62rem)': '1x',
        '@media(w <= 22rem)': '0.5x',
      },
      fontWeight: 660,
      letterSpacing: '-0.02em',
    },
    Seeds: {
      Swatch: { display: 'grid' },
      display: 'flex',
      alignItems: 'center',
      gap: { '': '1.25x', '@media(w <= 62rem)': '1x' },
    },
    Prompt: {
      hide: {
        '': false,
        '@media(w <= 31rem) | @media(50rem <= w <= 54rem)': true,
      },
    },
    Right: {
      display: 'flex',
      alignItems: 'center',
      gap: { '': '2.5x', '!@md': '1x' },
      flexGrow: '1',
      justifyContent: { '': 'flex-end', '!@md': 'space-between' },
    },
    CodeLink: {
      color: { '': '#text', '@own(:hover)': '#accent-text' },
      border: { '': '1bw solid #border left', '!@md': 'none' },
      display: 'inline-flex',
      gap: '0.75x',
      alignItems: 'center',
      whiteSpace: 'nowrap',
      padding: { '': '2.5x left', '!@md': '0' },
      textDecoration: 'none',
      fontWeight: 630,
    },
    Grid: {
      display: 'grid',
      gridColumns: {
        '': 'repeat(4, minmax(0, 1fr))',
        '@media(w <= 61rem)': 'repeat(2, minmax(0, 1fr))',
      },
      gap: '1bw',
      fill: '#text',
    },
  },
  elements: {
    Toolbar: 'div',
    Group: 'div',
    Seeds: 'div',
    Swatch: 'label',
    Prompt: 'span',
    Right: 'div',
    Grid: 'div',
    CodeLink: 'a',
  },
});

const Seed = tasty({
  as: 'input',
  type: 'radio',
  styles: {
    appearance: 'none',
    cursor: 'pointer',
    margin: 0,
    width: {
      '': '1.85rem',
      '@media(w <= 62rem)': 'clamp(1.15rem, 6.2vw, 1.65rem)',
    },
    blockSize: 'min 0',
    aspectRatio: '1',
    radius: 'round',
    border: '1bw solid #text.15',
    outline: {
      '': 'none',
      ':checked': '2px solid #text',
      ':focus-visible': '3px solid #text',
    },
    outlineOffset: { '': '2px', ':focus-visible': '3px' },
    transform: { '': 'none', ':hover & !@reduced-motion': 'translateY(-3px)' },
    transition: { '': 'transform 150ms ease-out', '@reduced-motion': 'none' },
  },
});

const Shuffle = tasty({
  as: Button,
  type: 'button',
  styles: {
    display: 'grid',
    placeItems: 'center',
    width: '4.5x',
    height: '4.5x',
    border: 0,
    padding: 0,
    radius: 'round',
    cursor: 'pointer',
    color: '#text',
    fill: { '': '#clear', ':hover': '#surface-2' },
  },
});

const Metrics = tasty({
  styles: {
    display: 'flex',
    radius: 'round',
    padding: '3px',
    border: '1bw solid #border',
    fill: '#surface-2',
    Choice: {
      display: 'grid',
      position: 'relative',
      placeItems: 'center',
      radius: 'round',
      padding: { '': '0.5x 1.5x', '@media(w <= 22rem)': '0.5x 0.8x' },
      cursor: 'pointer',
      preset: 'small',
      fontWeight: 650,
      fill: { '': '#clear', '@own(:has(:checked))': '#text' },
      color: {
        '': '#text-soft',
        '@own(:hover)': '#text',
        '@own(:has(:checked))': '#surface',
      },
      outline: { '': 'none', '@own(:has(:focus-visible))': '2px solid #text' },
      outlineOffset: '2px',
    },
    Input: {
      position: 'absolute',
      inset: '0',
      blockSize: 'min 0',
      margin: 0,
      opacity: '0',
      cursor: 'pointer',
    },
  },
  elements: { Choice: 'label', Input: 'input' },
});

const Panel = tasty({
  styles: {
    display: 'grid',
    gap: { '': '2.5x', '!@sm': '1.25x' },
    gridRows: 'auto 1fr auto',
    padding: { '': 'clamp(2x, 1.9vw, 3.5x)', '!@sm': 'clamp(1.5x, 3vw, 2x)' },
    Row: {
      display: 'flex',
      alignItems: 'center',
      flow: { '': 'row wrap', '@media(w <= 29rem)': 'column' },
      gap: '0.5x 1x',
      justifyContent: { '': 'space-between', '@media(w <= 29rem)': 'center' },
    },
    Mode: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75x',
      fontSize: { '': '1rem', '!@sm': '0.9rem' },
      fontWeight: 680,
      letterSpacing: '-0.02em',
    },
    Score: {
      display: 'flex',
      gap: '0.5x',
      alignItems: 'center',
      preset: 'code',
      fontWeight: 620,
      fontSize: '0.86rem',
    },
    Type: {
      preset: 'h1',
      fontWeight: 710,
      lineHeight: '1',
      fontSize: {
        '': 'clamp(3.75rem, 5vw, 4.75rem)',
        '!@md': 'clamp(3rem, 10vw, 4.5rem)',
      },
      letterSpacing: '-0.05em',
    },
    Value: {
      cursor: 'pointer',
      padding: '0.75x 0',
      display: 'inline-flex',
      gap: '0.75x',
      blockSize: 'min 2rem',
      alignItems: 'center',
      border: 0,
      fill: '#clear',
      color: 'inherit',
      preset: 'code',
      fontSize: { '': '0.9rem', '!@sm': '0.8rem' },
      fontWeight: 540,
      textDecoration: { '': 'none', '@own(:hover)': 'underline' },
      textUnderlineOffset: '0.2em',
    },
    Ramp: { height: '4x', radius: '1r' },
  },
  elements: {
    Row: 'div',
    Mode: 'span',
    Score: 'span',
    Type: 'span',
    Ramp: 'div',
  },
});

function Swatches() {
  return (
    <Card.Toolbar>
      <Card.Group>
        <Card.Prompt>Seed color</Card.Prompt>
        <RadioGroup name="seed">
          <Card.Seeds
            data-uni="radio-group"
            role="radiogroup"
            aria-label="Seed color"
          >
            {Object.entries(seeds).map(([name, hex]) => (
              <Radio key={name} value={name}>
                <Card.Swatch data-uni="radio">
                  <Seed
                    data-element="Input"
                    name="seed"
                    value={name}
                    aria-label={name}
                    title={`${name} · ${hex}`}
                    defaultChecked={name === 'grape'}
                    styles={{
                      fill: glaze.color(hex).json({ format: 'rgb' }).light,
                    }}
                  />
                </Card.Swatch>
              </Radio>
            ))}
          </Card.Seeds>
        </RadioGroup>
        <Shuffle
          data-shuffle=""
          aria-label="Shuffle seed color"
          title="Shuffle seed color"
        >
          <Icon name="shuffle" />
        </Shuffle>
      </Card.Group>
      <Card.Right>
        <Card.Group>
          Contrast
          <RadioGroup name="metric">
            <Metrics
              data-uni="radio-group"
              role="radiogroup"
              aria-label="Contrast metric"
            >
              {Object.keys(metrics).map((metric) => (
                <Radio key={metric} value={metric}>
                  <Metrics.Choice data-uni="radio">
                    <Metrics.Input
                      type="radio"
                      name="metric"
                      value={metric}
                      defaultChecked={metric === 'wcag'}
                    />
                    <span data-element="Label">{metric.toUpperCase()}</span>
                  </Metrics.Choice>
                </Radio>
              ))}
            </Metrics>
          </RadioGroup>
        </Card.Group>
        <Card.CodeLink href="#declaration">
          <Icon name="code" /> Code
        </Card.CodeLink>
      </Card.Right>
    </Card.Toolbar>
  );
}

function Sample({ index }: { index: number }) {
  const scheme = SCHEMES[index];
  const dark = scheme.startsWith('dark');
  const label =
    (dark ? 'Dark' : 'Light') + (scheme.endsWith('Contrast') ? ' HC' : '');
  const { ink, score, passed } = initial.panels[index].reading;
  function paint(field: 'fill' | 'color' | 'ramp') {
    return Object.fromEntries(
      samples.map(({ id, panels }) => [
        id === initial.id ? '' : 'choice=' + id,
        panels[index][field],
      ]),
    );
  }
  return (
    <Panel
      data-choice={initial.id}
      styles={{
        fill: paint('fill'),
        color: paint('color'),
        Ramp: { image: paint('ramp') },
      }}
    >
      <Panel.Row>
        <Panel.Mode title={SCHEME_LABELS[scheme]}>
          <Icon name={dark ? 'moon' : 'sun'} size={18} />
          {label}
        </Panel.Mode>
        <Panel.Score>
          <span
            role="img"
            data-verdict=""
            aria-label={passed ? 'Pass' : 'Fail'}
          >
            {passed ? '✓' : '✗'}
          </span>
          <span data-score="">{score}</span>
        </Panel.Score>
      </Panel.Row>
      <Panel.Row>
        <Panel.Type>Aa</Panel.Type>
        <Button data-element="Value" data-copy={ink}>
          <span data-sr-only="">Copy {SCHEME_LABELS[scheme]} text color </span>
          <span data-hex="">{ink}</span>
          <Icon name="copy" size={15} />
        </Button>
      </Panel.Row>
      <Panel.Ramp
        role="img"
        aria-label="Eight steps of ten tones from the surface"
      />
    </Panel>
  );
}

const data = Object.fromEntries(
  samples.map(({ id, hex, spec, panels }) => [
    id,
    { hex, spec, readings: panels.map((p) => p.reading) },
  ]),
);

export default function Sampler() {
  return (
    <Card
      data-not-content=""
      aria-label="Compare the four modes"
      data-samples={JSON.stringify(data)}
    >
      <Swatches />
      <Card.Grid aria-live="polite">
        {SCHEMES.map((scheme, index) => (
          <Sample key={scheme} index={index} />
        ))}
      </Card.Grid>
    </Card>
  );
}
