/**
 * Keeps the docs true: the agent pages run as written and stay short, every
 * link points to a page and a heading that exist, and the palette on the
 * methodology page is the one its previews draw.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { glaze } from '../src/index';
import { STEPS } from '../docs-site/components/methodology/palette';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const pages = (dir) =>
  readdirSync(join(ROOT, dir))
    .filter((name) => /\.mdx?$/.test(name))
    .map((name) => `${dir}/${name}`);

const AGENT_PAGES = pages('docs/agent');
const LINKED = [
  'README.md',
  'docs-site/index.mdx',
  'docs/llms.txt',
  ...pages('docs'),
  ...AGENT_PAGES,
  ...pages('docs/reference'),
];
const PALETTE = Object.assign({}, ...Object.values(STEPS));

/** The ```ts blocks of a page as one plain script. */
const codeOf = (file) =>
  [...read(file).matchAll(/^```ts\n([\s\S]*?)^```$/gm)]
    .map((match) => match[1])
    .join('\n')
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '');

/**
 * Runs a page's code. A page that does not create a theme works on the starter
 * palette. Returns its theme and, if it makes one, its palette.
 */
function run(file) {
  const code = codeOf(file);
  const scope = { glaze, configure: () => undefined };
  if (!/^const theme\b/m.test(code)) scope.theme = starter();
  const result = new Function(
    ...Object.keys(scope),
    `${code}\nreturn { theme, palette: typeof palette === 'object' ? palette : undefined };`,
  )(...Object.values(scope));
  result.theme.resolve();
  result.palette?.tokens();
  return result;
}

const starter = () =>
  new Function('glaze', `${codeOf('docs/agent/palette.md')}\nreturn theme;`)(
    glaze,
  );

/** GitHub's anchor of a heading. */
const slug = (heading) =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');

const anchorsOf = (file) =>
  read(file)
    .replace(/^```[\s\S]*?^```$/gm, '')
    .split('\n')
    .flatMap((line) => /^#{1,6} (.+)$/.exec(line)?.[1] ?? [])
    .map(slug);

const SITE = 'https://glaze.tenphi.me';

/** The links of a page to other files of this repository and to the site. */
const linksOf = (file) =>
  [...read(file).matchAll(/\]\(([^)\s]+)\)|href="([^"{]+)"/g)]
    .map((match) => match[1] ?? match[2])
    .filter((href) => href.startsWith(SITE) || !/^[a-z]+:/.test(href));

/** The source file of a link: a relative path, or a route of the site. */
function targetOf(file, href) {
  const path = href.replace(SITE, '').split('#')[0];
  if (!path) return href.startsWith(SITE) ? 'docs-site/index.mdx' : file;
  if (!path.startsWith('/')) return join(dirname(file), path);
  const route = path.replace(/^\/|\/$/g, '');
  if (!route) return 'docs-site/index.mdx';
  return [
    `docs/${route}.mdx`,
    `docs/${route}.md`,
    `docs/${route}/index.md`,
  ].find((page) => existsSync(join(ROOT, page)));
}

describe('agent docs', () => {
  let warn;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    warn.mockRestore();
    glaze.resetConfig();
  });

  it.each(AGENT_PAGES.filter((file) => codeOf(file)))(
    '%s runs without a warning',
    (file) => {
      run(file);
      expect(warn.mock.calls).toEqual([]);
    },
  );

  it.each(['palette', 'buttons', 'shadows'])(
    'defines the colors of the methodology page: %s',
    (page) => {
      const { colors } = run(`docs/agent/${page}.md`).theme.export();
      expect(colors).toEqual(PALETTE);
    },
  );

  it('is listed in llms.txt, and every reference page in agent/reference.md', () => {
    const listed = linksOf('docs/llms.txt').map((href) =>
      targetOf('docs/llms.txt', href),
    );
    expect(listed.sort()).toEqual([...AGENT_PAGES].sort());
    const router = linksOf('docs/agent/reference.md').map((href) =>
      targetOf('docs/agent/reference.md', href),
    );
    expect(router).toEqual(expect.arrayContaining(pages('docs/reference')));
  });

  it('has a palette whose floors hold for any seed', () => {
    const code = codeOf('docs/agent/palette.md');
    for (let hue = 0; hue < 360; hue += 30) {
      for (const saturation of [0, 40, 80, 100]) {
        const seeded = code.replace(
          'glaze(280, 80)',
          `glaze(${hue}, ${saturation})`,
        );
        expect(seeded).toContain(`glaze(${hue}, ${saturation})`);
        new Function('glaze', `${seeded}\npalette.tokens();`)(glaze);
      }
    }
    expect(warn.mock.calls).toEqual([]);
  });

  it('stays short: a page under 3 KB, the palette method under 12 KB, the always-on rule under 640 bytes', () => {
    const size = (file) => Buffer.byteLength(read(file));
    const limit = (file) => (file.endsWith('/palette.md') ? 12288 : 3072);
    expect(AGENT_PAGES.filter((file) => size(file) > limit(file))).toEqual([]);
    expect(size('harness/dev.harnesspm/rules/colors.md')).toBeLessThan(640);
  });

  it('gives the rule and the skill only pages that exist', () => {
    const named = ['rules/colors.md', 'skill'].flatMap((unit) => {
      const text = read(
        unit === 'skill'
          ? 'harness/skills/glaze-theme/SKILL.md'
          : `harness/dev.harnesspm/${unit}`,
      );
      return [...text.matchAll(/`(?:agent\/)?([\w-]+\.md)`/g)].map(
        (match) => match[1],
      );
    });
    expect(named.length).toBeGreaterThan(0);
    for (const page of named.filter((name) => name !== 'AGENTS.md')) {
      expect(AGENT_PAGES).toContain(`docs/agent/${page}`);
    }
  });
});

describe('links', () => {
  it.each(LINKED)('%s links to pages and headings that exist', (file) => {
    const broken = linksOf(file).filter((href) => {
      const target = targetOf(file, href);
      if (!target || !existsSync(join(ROOT, target))) return true;
      const anchor = href.split('#')[1];
      return anchor && !anchorsOf(target).includes(anchor);
    });
    expect(broken).toEqual([]);
  });
});

describe('docs/methodology.mdx', () => {
  it('defines the palette its previews draw', () => {
    const theme = glaze(280, 80);
    const source = read('docs/methodology.mdx');
    for (const [, code] of source.matchAll(/^```ts[^\n]*\n([\s\S]*?)^```$/gm)) {
      const block = /^theme\.colors\(\{[\s\S]*?^\}\);$/m.exec(code)?.[0];
      if (block) new Function('theme', block)(theme);
    }
    expect(theme.export().colors).toEqual(PALETTE);
  });
});
