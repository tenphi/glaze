/**
 * What `glaze audit` (the `glaze:audit` agent tool) looks for: hand-written
 * color math that a Glaze API replaces, found line by line in source files.
 * Pure functions, so the tests run them on text; `audit.ts` is the command
 * around them.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { GlazeError } from '../errors';

/** Source files the audit reads. */
export const EXTENSIONS: ReadonlySet<string> = new Set([
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.vue',
  '.svelte',
  '.astro',
]);

/** Folders the audit never enters: dependencies, builds, caches. */
export const SKIPPED_DIRS: ReadonlySet<string> = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  'coverage',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.astro',
  '.turbo',
  '.cache',
]);

const CONTRAST = 'glaze.contrast(text, background) to measure a pair';
const PAIRING =
  "glaze.color({ from, base, contrast: 'AA' }) to keep one color readable on another";

/** A number literal, not part of a longer one (`0.2126`, `.2126`, `12.92`). */
const constant = (literal: string): RegExp => {
  const body = literal.startsWith('.')
    ? `0?${literal.replace('.', '\\.')}`
    : literal.replace('.', '\\.');
  return new RegExp(`(?<![\\d.])${body}(?![\\d.]*\\d)`, 'g');
};

/** An integer literal that multiplies something: `299 *` or `* 299`. */
const factor = (integer: string): RegExp =>
  new RegExp(
    `(?<![\\w.#])${integer}(?![\\w.])\\s*\\*|\\*\\s*${integer}(?![\\w.])`,
    'g',
  );

/**
 * One rule: what it finds, what replaces it, and how it matches a line:
 * one `pattern`, or `constants`, which flag a file only when it holds at
 * least two different ones, so a lone `0.114` elsewhere is not a finding.
 */
export interface AuditRule {
  id: string;
  finds: string;
  use: string;
  pattern?: RegExp;
  constants?: RegExp[];
}

/** A match in one file's text: 1-based line and column. */
export interface AuditMatch {
  line: number;
  column: number;
  rule: string;
  match: string;
}

/** A match in a file. */
export interface AuditFinding extends AuditMatch {
  file: string;
}

/** Every rule, in the order the findings name them. */
export const AUDIT_RULES: readonly AuditRule[] = [
  {
    id: 'wcag-luminance',
    finds: 'relative luminance (0.2126 R + 0.7152 G + 0.0722 B)',
    use: `${CONTRAST}, or ${PAIRING}`,
    // WCAG's weights, and APCA's longer ones.
    constants: [
      '.2126',
      '.7152',
      '.0722',
      '.2126729',
      '.7151522',
      '.0721750',
    ].map(constant),
  },
  {
    id: 'srgb-gamma',
    finds: 'sRGB gamma conversion (0.04045, 12.92, 1.055)',
    use: `${CONTRAST}; glaze.composite(top, bottom) to paint one color over another`,
    constants: ['.04045', '.03928', '12.92', '1.055'].map(constant),
  },
  {
    id: 'wcag-ratio',
    finds: 'WCAG contrast ratio ((L1 + 0.05) / (L2 + 0.05))',
    use: `glaze.contrast(text, background).wcag, or ${PAIRING}`,
    pattern:
      /\+\s*0?\.05\s*\)\s*\/\s*\(|\(\s*0?\.05\s*\+[^)]*\)\s*\/\s*\(\s*0?\.05\s*\+/g,
  },
  {
    id: 'rec601-luma',
    finds:
      'perceived brightness (0.299 R + 0.587 G + 0.114 B, or 299 / 587 / 114)',
    use: `${PAIRING}; ${CONTRAST}`,
    constants: [
      ...['.299', '.587', '.114'].map(constant),
      // The integer weights only as a factor (`r * 299`, `299 * r`), so a
      // `#a587bf`, an SVG path or an identifier with 114 in it is not one.
      ...['299', '587', '114'].map(factor),
    ],
  },
  {
    id: 'alpha-composite',
    finds: 'alpha compositing (top × a + under × (1 − a))',
    use: 'glaze.composite(top, bottom), or a backdrop next to the base on glaze.color() to pair on a translucent fill',
    // `(1 - a)` multiplied by something, so a bare `1 - opacity` fade is not it.
    pattern:
      /\*\s*\(\s*1\s*-\s*(?:a|alpha|opacity)\s*\)|\(\s*1\s*-\s*(?:a|alpha|opacity)\s*\)\s*\*/gi,
  },
  {
    id: 'hex-format',
    finds:
      'hex written by hand (n.toString(16) padded to 2 digits, or built into a "#…" string)',
    use: "glaze.format(variant, 'hex') when the bytes are a color",
    // A byte padded to two digits, or any hex built into a `#…` string; a
    // random ID's `.toString(16).slice(2)` is neither.
    pattern:
      /\.toString\(\s*16\s*\)\s*\)?\s*\.(?:padStart\(\s*2\b|(?:slice|substr)\(\s*-\s*2\b)|(?:['"`]#['"`]?\s*\+|#\$\{)[^;]*?\.toString\(\s*16\s*\)/g,
  },
  {
    id: 'variant-srgb',
    finds:
      'a variant converted to sRGB by hand (variantToOkhsl, okhslToSrgb, srgbToHex)',
    use: "glaze.format(variant, 'hex') or glaze.format(variant, 'rgb')",
    constants: [
      /\bvariantToOkhsl\s*\(/g,
      /\bokhslToSrgb\s*\(/g,
      /\bsrgbToHex\s*\(/g,
    ],
  },
  {
    id: 'color-parse',
    finds: 'a regular expression for color strings',
    use: 'glaze.isColor(value) to check one; glaze.color({ from: value, keepAlpha: true }) to read one with its alpha',
    // `rgba?\(` and friends, or `#` before a character class of hex digits,
    // in any order and case (`[0-9a-f]`, `[A-Fa-f0-9]`, `[\da-f]`).
    pattern:
      /(?:rgba?|hsla?|oklch|okhsl)\??\\+\(|#\??\(?\[(?=[^\]]*a-f)(?=[^\]]*(?:0-9|\\d))[^\]]*\]/gi,
  },
];

/**
 * Every finding in one file's text: `{ line, column, rule, match }`, 1-based,
 * in reading order.
 */
export function auditText(text: string): AuditMatch[] {
  const lines = text.split(/\r?\n/);
  const findings: AuditMatch[] = [];
  for (const rule of AUDIT_RULES) {
    const patterns = rule.constants ?? (rule.pattern ? [rule.pattern] : []);
    const hits: Omit<AuditMatch, 'rule'>[] = [];
    const seen = new Set<number>();
    lines.forEach((line, i) => {
      patterns.forEach((pattern, p) => {
        for (const m of line.matchAll(pattern)) {
          hits.push({ line: i + 1, column: m.index + 1, match: m[0] });
          seen.add(p);
        }
      });
    });
    if (rule.constants && seen.size < 2) continue;
    for (const hit of hits) findings.push({ ...hit, rule: rule.id });
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}

/** The rule with this id. */
export function ruleOf(id: string): AuditRule {
  const rule = AUDIT_RULES.find((r) => r.id === id);
  if (!rule) throw new GlazeError(`no audit rule "${id}"`);
  return rule;
}

/**
 * The source files under each path, in a stable order: a file is read as
 * given, whatever its extension; a folder is walked, skipping
 * `SKIPPED_DIRS`, dot-folders and `.min.` files.
 */
export function filesUnder(paths: readonly string[]): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
          walk(path);
        }
      } else if (
        entry.isFile() &&
        EXTENSIONS.has(extname(entry.name)) &&
        !entry.name.includes('.min.')
      ) {
        files.push(path);
      }
    }
  };
  for (const path of paths) {
    if (statSync(path).isDirectory()) walk(path);
    else files.push(path);
  }
  return files;
}

/** Every finding in the files under `paths`: `{ file, line, column, rule, match }`. */
export function auditPaths(paths: readonly string[]): AuditFinding[] {
  return filesUnder(paths).flatMap((file) =>
    auditText(readFileSync(file, 'utf8')).map((finding) => ({
      file,
      ...finding,
    })),
  );
}
