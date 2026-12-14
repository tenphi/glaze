/**
 * The `glaze` command line: picks the command, prints the overview, and turns
 * errors into exit code 2. Commands return 0 when clean and 1 when they found
 * something (a missed floor, color math written by hand).
 *
 * It measures with this package's own library entry, never a bundled copy:
 * in the build, `dist/cli.mjs` imports `dist/index.mjs`.
 */
import * as glaze from '../index';
import { audit } from './audit';
import { color } from './color';
import { contrast } from './contrast';
import { inspect } from './inspect';
import type { Command } from './shared';
import { messageOf, table } from './shared';

/** Every `glaze` command, in the order the overview lists them. */
export const COMMANDS: readonly Command[] = [inspect, color, contrast, audit];

/** What `glaze --help` prints. */
export function overview(): string {
  return `Usage: glaze <command> [options]

Commands:
${table(COMMANDS.map((c) => ['  ' + c.name, c.summary]))}

Run glaze <command> --help for its options. Without Glaze installed in the
project, run it as npx @tenphi/glaze <command>.

Exit codes: 0 clean, 1 found something (a missed contrast floor, color math
written by hand), 2 bad input.`;
}

/** Runs `glaze <argv>` and returns its exit code. */
export async function main(argv: readonly string[]): Promise<number> {
  const [name, ...rest] = argv;
  if (name === undefined || name === '--help' || name === '-h') {
    console.log(overview());
    return name === undefined ? 2 : 0;
  }
  const command = COMMANDS.find((c) => c.name === name);
  if (!command) {
    console.error(
      `glaze: unknown command "${name}". Commands: ${COMMANDS.map((c) => c.name).join(', ')}. Run glaze --help.`,
    );
    return 2;
  }
  try {
    return await command.run(rest, glaze);
  } catch (error) {
    console.error(`glaze: ${messageOf(error).replace(/^glaze: /, '')}`);
    return 2;
  }
}
