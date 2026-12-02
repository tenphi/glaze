/**
 * glaze:audit — finds hand-written color math in source files (luminance,
 * WCAG ratios, sRGB gamma, alpha compositing, hex, color-string regexes) and
 * names the Glaze API that replaces each. Reads files only: it needs no build.
 */
import { existsSync } from 'node:fs';
import { relative } from 'node:path';
import { fail, parseArgs } from './cli.mjs';
import { auditPaths, ruleOf } from './audit-rules.mjs';

const USAGE = `Usage: npx -y @harnesspm/cli run glaze:audit [<file or folder>...] [--json]

Finds color math written by hand that Glaze already does, and names the Glaze
API to use instead:
  - WCAG relative luminance and contrast ratios, sRGB gamma constants,
    Rec. 601 brightness weights → glaze.contrast(), or base + contrast
  - alpha compositing → glaze.composite(), or base + backdrop
  - hex written byte by byte, or a variant converted to sRGB by hand
    → glaze.format(variant, 'hex')
  - regular expressions for color strings → glaze.isColor(), keepAlpha

With no path, it reads the current folder. Folders are walked for script and
component files, skipping node_modules, builds and dot-folders.

Each finding is a lead, not a verdict: read the code, and replace it when it
is color math Glaze does.

--json  print the findings as JSON

Exits with 1 when it finds anything.`;

const { options, positional } = parseArgs(
  process.argv.slice(2),
  [],
  ['json', 'help'],
);
if (options.help) {
  console.log(USAGE);
  process.exit(0);
}
const paths = positional.length > 0 ? positional : ['.'];
for (const path of paths) {
  if (!existsSync(path)) fail(`cannot find ${path}`);
}

const findings = auditPaths(paths).map((finding) => ({
  ...finding,
  file: relative(process.cwd(), finding.file) || finding.file,
}));

if (options.json) {
  console.log(
    JSON.stringify(
      findings.map((f) => ({ ...f, use: ruleOf(f.rule).use })),
      null,
      2,
    ),
  );
} else {
  console.log(render(findings));
}
process.exit(findings.length > 0 ? 1 : 0);

function render(findings) {
  if (findings.length === 0) {
    return 'No hand-written color math found.';
  }
  const out = [];
  const files = [...new Set(findings.map((f) => f.file))];
  for (const file of files) {
    out.push(file);
    for (const f of findings.filter((x) => x.file === file)) {
      out.push(`  ${f.line}:${f.column}  ${f.match}  ${ruleOf(f.rule).finds}`);
    }
    out.push('');
  }
  out.push('Use instead:');
  for (const id of new Set(findings.map((f) => f.rule))) {
    const rule = ruleOf(id);
    out.push(`- ${rule.finds}: ${rule.use}.`);
  }
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  out.push(
    '',
    `${count(findings.length, 'finding')} in ${count(files.length, 'file')}.`,
  );
  return out.join('\n');
}
