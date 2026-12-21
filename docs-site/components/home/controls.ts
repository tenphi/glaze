/** Bind each newly rendered home page, including client-side navigations.
 * All measurements and colors come from the server-rendered samples. */
import type { UniRadioGroupElement } from '@uniaria/elements/radio-group';
import { defineControls } from '../behaviors';
import type { samples } from './samples';

defineControls();

interface Sample {
  hex: string;
  spec: string;
  readings: (typeof samples)[number]['panels'][number]['reading'][];
}

export function setupHome() {
  const card = document.querySelector<HTMLElement>('[data-samples]');
  if (!card || card.dataset.ready) return;
  card.dataset.ready = 'true';

  const choices: Record<string, Sample> = JSON.parse(card.dataset.samples!);
  const seeds = card.querySelector<UniRadioGroupElement>(
    'glaze-radio-group[name="seed"]',
  )!;
  const metrics = card.querySelector<UniRadioGroupElement>(
    'glaze-radio-group[name="metric"]',
  )!;
  const panels = card.querySelectorAll<HTMLElement>('[data-choice]');
  const source = document.querySelector<HTMLElement>('[data-source]')!;
  const status = document.querySelector<HTMLElement>('[data-copy-status]')!;
  let timeout: number;
  function notify(message: string) {
    window.clearTimeout(timeout);
    status.textContent = message;
    timeout = window.setTimeout(() => {
      status.textContent = '';
    }, 1800);
  }

  function render() {
    const metric = metrics.value;
    const id = seeds.value + '-' + metric;
    const { hex, spec, readings } = choices[id];
    panels.forEach((panel, i) => {
      const { ink, score, passed } = readings[i];
      panel.dataset.choice = id;
      panel.querySelector('[data-score]')!.textContent = score;
      const verdict = panel.querySelector('[data-verdict]')!;
      verdict.textContent = passed ? '✓' : '✗';
      verdict.setAttribute('aria-label', passed ? 'Pass' : 'Fail');
      panel.querySelector('[data-hex]')!.textContent = ink;
      panel.querySelector<HTMLElement>('[data-copy]')!.dataset.copy = ink;
    });
    document.querySelectorAll('[data-seed-hex]').forEach((el) => {
      el.textContent = `'${hex}'`;
    });
    source.querySelector('[data-spec]')!.textContent = spec;
    document.querySelector('[data-pair]')!.textContent =
      `'${readings[0].ink}' '${readings[0].paper}'`;
    document.querySelectorAll<HTMLElement>('[data-target]').forEach((el) => {
      el.hidden = el.dataset.target !== metric;
    });
  }
  for (const group of [seeds, metrics]) {
    group.addEventListener('valuechange', (event) => {
      group.value = (event as CustomEvent<string>).detail;
      render();
    });
  }
  render();

  for (const button of document.querySelectorAll('[data-shuffle]')) {
    button.closest('glaze-button')!.addEventListener('press', () => {
      const others = [
        ...seeds.querySelectorAll<HTMLInputElement>('input:not(:checked)'),
      ];
      const seed = others[Math.floor(Math.random() * others.length)];
      seeds.value = seed.value;
      render();
      notify('Seed color · ' + seed.value);
    });
  }

  document
    .querySelectorAll<HTMLButtonElement>(
      '[data-copy], [data-copy-source], [data-copy-command]',
    )
    .forEach((button) => {
      button.closest('glaze-button')!.addEventListener('press', async () => {
        const text =
          button.dataset.copy ??
          (button.hasAttribute('data-copy-source')
            ? source.textContent
            : button.closest('[data-element="Command"]')!.querySelector('code')!
                .textContent);
        if (!text) return;
        try {
          await navigator.clipboard.writeText(text);
          notify('Copied to clipboard');
        } catch {
          notify('Clipboard unavailable. Select the text to copy it.');
        }
      });
    });
}
