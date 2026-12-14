/**
 * `glaze contrast` (the `glaze:contrast` agent tool): measures a text color
 * on a background with WCAG 2 and APCA, and lists the presets the pair
 * passes.
 */
import type { GlazeColorValue } from '../index';
import { WCAG_PRESETS, measurePair } from '../measure';
import type { GlazeModule, MeasuredPair } from '../measure';
import type { Command } from './shared';
import { fail, helpOf, messageOf, parseArgs } from './shared';

export const contrast: Command = {
  name: 'contrast',
  summary: 'Measure the WCAG and APCA contrast of a text color on a background',
  usage: '<text color> <background color> [--json]',
  details: `Colors are anything glaze.color() takes: hex, rgb(), hsl(), okhsl(), okhst()
or oklch(). APCA is not symmetric, so the text color comes first.`,
  run,
};

function run(argv: string[], g: GlazeModule): number {
  const { options, positional } = parseArgs(argv, [], ['json', 'help']);
  if (options.help || positional.length !== 2) {
    console.log(helpOf(contrast));
    return options.help ? 0 : 2;
  }

  let result: MeasuredPair;
  try {
    result = measurePair(
      g,
      positional[0] as GlazeColorValue,
      positional[1] as GlazeColorValue,
    );
  } catch (error) {
    fail(messageOf(error));
  }

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const list = (
      passes: Record<string, boolean>,
      targets: Readonly<Record<string, number>>,
    ) =>
      Object.entries(passes)
        .map(
          ([preset, pass]) =>
            `${pass ? '✓' : '✗'} ${preset} (${targets[preset]})`,
        )
        .join('  ');
    console.log(
      [
        `${String(result.text)} on ${String(result.background)}`,
        `WCAG ${result.wcag.toFixed(2)}:1  ${list(result.passes.wcag, WCAG_PRESETS)}`,
        `APCA Lc ${result.apca.toFixed(1)}  ${list(result.passes.apca, g.APCA_PRESETS)}`,
      ].join('\n'),
    );
  }
  return 0;
}
