/**
 * What `glaze:audit` looks for: hand-written color math that a Glaze API
 * replaces, found line by line in source files. Pure functions, so the tests
 * run them on text; `audit.mjs` is the command line around them.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

/** Source files the audit reads. */
export const EXTENSIONS = new Set([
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
export const SKIPPED_DIRS = new Set([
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

/** A comment that silences the audit on its own line and the next one. */
export const IGNORE_MARK = 'glaze-audit-ignore';

const CONTRAST = 'glaze.contrast(text, background) to measure a pair';
const PAIRING =
  "glaze.color({ from, base, contrast: 'AA' }) to keep one color readable on another";

/** A number literal, not part of a longer one (`0.2126`, `.2126`). */
const constant = (digits) =>
  new RegExp(`(?<![\\d.])0?${digits.replace('.', '\\.')}(?!\\d)`, 'g');

/**
 * Each rule: what it finds, what replaces it, and how it matches a line.
 * `constants` rules flag a file only when it holds at least two of their
 * constants, so a lone `0.114` elsewhere is not a finding.
 */
export const AUDIT_RULES = [
  {
    id: 'wcag-luminance',
    finds: 'WCAG relative luminance (0.2126 R + 0.7152 G + 0.0722 B)',
    use: `${CONTRAST}, or ${PAIRING}`,
    constants: ['.2126', '.7152', '.0722'].map(constant),
  },
  {
    id: 'srgb-gamma',
    finds: 'sRGB gamma conversion (0.04045, 12.92, 1.055)',
    use: `${CONTRAST}; glaze.composite(top, bottom) to paint one color over another`,
    constants: ['.04045', '.03928', '12.92', '1.055'].map((digits) =>
      digits.startsWith('.')
        ? constant(digits)
        : new RegExp(`(?<![\\d.])${digits.replace('.', '\\.')}(?!\\d)`, 'g'),
    ),
  },
  {
    id: 'wcag-ratio',
    finds: 'WCAG contrast ratio ((L1 + 0.05) / (L2 + 0.05))',
    use: `glaze.contrast(text, background).wcag, or ${PAIRING}`,
    pattern: /\+\s*0?\.05\s*\)\s*\/\s*\(/g,
  },
  {
    id: 'rec601-luma',
    finds: 'perceived brightness (0.299 R + 0.587 G + 0.114 B)',
    use: `${PAIRING}; ${CONTRAST}`,
    constants: ['.299', '.587', '.114'].map(constant),
  },
  {
    id: 'alpha-composite',
    finds: 'alpha compositing (c × a + under × (1 − a))',
    use: 'glaze.composite(top, bottom), or a backdrop next to the base on glaze.color() to pair on a translucent fill',
    pattern: /\b1\s*-\s*(?:alpha|opacity)\b/gi,
  },
  {
    id: 'hex-format',
    finds: 'hand-written hex (byte.toString(16).padStart(2, …))',
    use: "glaze.format(variant, 'hex')",
    pattern: /\.toString\(\s*16\s*\)\s*\.padStart\(\s*2\b/g,
  },
  {
    id: 'color-parse',
    finds: 'a regular expression for color strings',
    use: 'glaze.isColor(value) to check one; glaze.color({ from: value, keepAlpha: true }) to read one with its alpha',
    pattern:
      /(?:rgba?|hsla?|oklch|okhsl)\??\\+\(|#\??\(?\[(?:0-9a-f|a-f0-9|\\da-f|a-f\\d)/gi,
  },
];

/**
 * Every finding in one file's text: `{ line, column, rule, match }`, 1-based,
 * in reading order. A line with `glaze-audit-ignore` on it, or on the line
 * above, is skipped.
 */
export function auditText(text) {
  const lines = text.split(/\r?\n/);
  const findings = [];
  for (const rule of AUDIT_RULES) {
    const patterns = rule.constants ?? [rule.pattern];
    const hits = [];
    const seen = new Set();
    lines.forEach((line, i) => {
      if (line.includes(IGNORE_MARK) || lines[i - 1]?.includes(IGNORE_MARK)) {
        return;
      }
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
export function ruleOf(id) {
  return AUDIT_RULES.find((rule) => rule.id === id);
}

/**
 * The source files under each path, in a stable order: a file is read as
 * given, whatever its extension; a folder is walked, skipping
 * `SKIPPED_DIRS`, dot-folders and `.min.` files.
 */
export function filesUnder(paths) {
  const files = [];
  const walk = (dir) => {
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
export function auditPaths(paths) {
  return filesUnder(paths).flatMap((file) =>
    auditText(readFileSync(file, 'utf8')).map((finding) => ({
      file,
      ...finding,
    })),
  );
}
