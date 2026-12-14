/**
 * Shared parts of the `glaze` command line: commands, usage errors, options,
 * tables, and color, floor and module arguments.
 */
import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import type { ContrastSpec, HCPair } from '../index';
import type { ColorInput, GlazeModule } from '../measure';

/** One `glaze <name>` command. */
export interface Command {
  name: string;
  /** One line for `glaze --help`. */
  summary: string;
  /** The arguments and options, as `harnesspm help glaze:<name>` prints them. */
  usage: string;
  /** What `glaze <name> --help` prints after its usage line. */
  details: string;
  /** Runs the command and returns its exit code: 0 clean, 1 found something. */
  run(argv: string[], g: GlazeModule): Promise<number> | number;
}

/** What `glaze <name> --help` prints. */
export function helpOf(command: Command): string {
  return `Usage: glaze ${command.name} ${command.usage}\n\n${command.details}`;
}

/** Bad input or usage: the command line prints it and exits with 2. */
export class UsageError extends Error {}

export function fail(message: string): never {
  throw new UsageError(message.replace(/^glaze: /, ''));
}

/** An error's message, for `fail`. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Splits `--name value` and `--flag` options from positional arguments. */
export function parseArgs<V extends string, F extends string>(
  argv: readonly string[],
  valueOptions: readonly V[],
  flagOptions: readonly F[],
): {
  options: Partial<Record<V, string>> & Partial<Record<F, true>>;
  positional: string[];
} {
  const options: Record<string, string | true> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const [key, inline] = arg.slice(2).split(/=(.*)/s);
    if ((flagOptions as readonly string[]).includes(key)) options[key] = true;
    else if ((valueOptions as readonly string[]).includes(key)) {
      const value = inline ?? argv[++i];
      if (value === undefined) fail(`--${key} needs a value`);
      options[key] = value;
    } else fail(`unknown option --${key}`);
  }
  return {
    options: options as Partial<Record<V, string>> & Partial<Record<F, true>>,
    positional,
  };
}

/** Left-aligned columns, two spaces apart. */
export function table(rows: string[][]): string {
  const widths: number[] = [];
  for (const row of rows) {
    row.forEach((cell, i) => {
      widths[i] = Math.max(widths[i] ?? 0, cell.length);
    });
  }
  return rows
    .map((row) =>
      row
        .map((cell, i) =>
          i === row.length - 1 ? cell : cell.padEnd(widths[i]),
        )
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
}

/** A command-line color: inline JSON (an object) as is, anything else as a color string. */
export function parseColorArg(arg: string): ColorInput {
  if (!arg.trim().startsWith('{')) return arg as ColorInput;
  try {
    return JSON.parse(arg) as ColorInput;
  } catch (error) {
    fail(`invalid JSON in "${arg}": ${messageOf(error)}`);
  }
}

/**
 * A `--contrast` value as a Glaze contrast spec: `AA`, `AAA`, `AA-large`,
 * `AAA-large` or a ratio such as `4.5` for WCAG; `apca:content` or `apca:75`
 * for APCA; or inline JSON, such as `{"apca":["content","body"]}`.
 */
export function parseContrast(arg: string): HCPair<ContrastSpec> {
  const text = arg.trim();
  if (text.startsWith('{') || text.startsWith('['))
    return JSON.parse(text) as HCPair<ContrastSpec>;
  const match = /^(wcag|apca):(.+)$/i.exec(text);
  const value = match ? match[2].trim() : text;
  const number = /^\d+(\.\d+)?$/.test(value) ? Number(value) : value;
  return (
    match ? { [match[1].toLowerCase()]: number } : number
  ) as HCPair<ContrastSpec>;
}

/**
 * A module argument as an absolute file path. A path that starts with `.` or
 * `/`, or names an existing file, resolves from the first folder. Anything
 * else is a path inside an installed package, such as
 * `@acme/ui/harness/theme.mjs`, looked up from each folder in turn: through
 * the package's `exports`, then in the `node_modules` folders above the
 * folder, for a file the `exports` do not list.
 */
export function resolveModule(
  spec: string,
  folders: string[] = [process.cwd()],
): string {
  const asPath = resolve(folders[0], spec);
  if (spec.startsWith('.') || isAbsolute(spec) || isFile(asPath)) {
    if (!isFile(asPath)) fail(`cannot find ${spec} in ${folders[0]}`);
    return asPath;
  }
  for (const folder of new Set(folders)) {
    try {
      return createRequire(join(folder, 'noop.js')).resolve(spec);
    } catch {
      // A path the package's exports do not list, such as a file in harness/.
    }
    for (let dir = folder; ; dir = dirname(dir)) {
      const candidate = join(dir, 'node_modules', spec);
      if (isFile(candidate)) return candidate;
      if (dirname(dir) === dir) break;
    }
  }
  fail(
    `cannot find ${spec}: it is not a file in ${folders[0]}, nor a module of a package installed in ${[...new Set(folders)].join(' or ')}`,
  );
}

function isFile(path: string): boolean {
  return existsSync(path) && statSync(path).isFile();
}

/** A comma-separated option as a list, without empty parts. */
export function listOf(value: string | undefined): string[] {
  return value === undefined
    ? []
    : value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
}

/**
 * Collects what Glaze reports with `console.warn` (unmet floors, drift) while
 * `run` runs, also while a module is imported.
 */
export async function collectWarnings<T>(
  run: () => T | Promise<T>,
): Promise<{ result: T; warnings: string[] }> {
  const warnings: string[] = [];
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.map(String).join(' '));
  };
  try {
    return { result: await run(), warnings };
  } finally {
    console.warn = warn;
  }
}
