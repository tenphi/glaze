import { defineDocsConfig } from '@tenphi/cookbook/config';
import glazePackage from './package.json' with { type: 'json' };

export default defineDocsConfig({
  site: {
    title: 'Glaze',
    version: glazePackage.version,
    description:
      'Declarative color themes with WCAG and APCA contrast solving.',
    url: 'https://glaze.tenphi.me',
    repository: 'https://github.com/tenphi/glaze',
    logo: './assets/glaze.svg',
    headerLinks: [
      { label: 'Docs', link: '/getting-started' },
      { label: 'Palette guide', link: '/methodology' },
      { label: 'AI agents', link: '/getting-started/#working-with-ai-agents' },
      { label: 'API', link: '/reference' },
      { label: 'CLI', link: '/reference/cli' },
    ],
    favicon: {
      source: './assets/glaze.svg',
      background: '#ffffff',
    },
  },
  components: {
    overrides: { Hero: './docs-site/components/home/Hero.astro' },
  },
  editLink: {
    baseUrl: 'https://github.com/tenphi/glaze/edit/main/',
  },
  lastUpdated: true,
  head: [
    {
      tag: 'script',
      attrs: {
        defer: true,
        src: 'https://umami.tenphi.me/script.js',
        'data-website-id': '98bc5e59-3b06-4570-8eb7-2ee87d6e3bf6',
      },
    },
  ],
  content: {
    sources: [
      {
        id: 'home',
        file: 'docs-site/index.mdx',
        route: '/',
      },
      {
        id: 'docs',
        glob: 'docs/**/*.{md,mdx}',
        base: 'docs',
        // Task pages for coding agents: they ship in the package only.
        exclude: ['docs/agent/**'],
      },
    ],
  },
  navigation: {
    items: [
      '/',
      '/getting-started',
      {
        label: 'Concepts',
        items: [
          '/schemes',
          '/contrast',
          '/shadows-and-glows',
          '/mixes',
          '/okhst',
        ],
      },
      {
        label: 'Guides',
        items: ['/methodology', '/exporting', '/hdr', '/migration'],
      },
      {
        label: 'Reference',
        items: [
          '/reference',
          '/reference/theme',
          '/reference/color-definitions',
          '/reference/contrast',
          '/reference/color-tokens',
          '/reference/palette',
          '/reference/output',
          '/reference/configuration',
          '/reference/utilities',
          '/reference/cli',
        ],
      },
    ],
  },
  theme: {
    brand: { from: '#7540ef' },
    palette: {
      'glaze-berry': {
        base: 'surface',
        hue: 14,
        tone: '-1',
        contrast: { wcag: [4, 7] },
      },
      'glaze-pink': {
        base: 'surface',
        hue: 347,
        tone: '-1',
        contrast: { wcag: [4, 7] },
      },
      'glaze-grape': {
        base: 'surface',
        hue: 302,
        tone: '-1',
        contrast: { wcag: [4, 7] },
      },
      'glaze-blue': {
        base: 'surface',
        hue: 260,
        tone: '-1',
        contrast: { wcag: [4, 7] },
      },
    },
    states: {
      /*
        High contrast as the reader chose it in the Appearance menu, or the
        system preference while that choice is Auto. Live examples use it to
        show Glaze's high-contrast variants.
      */
      '@hc':
        '@root(contrast=more) | (!@root(contrast) & @media(prefers-contrast: more))',
      '@home': '@root(has-hero)',
    },
    styles: {
      /*
        Example code groups carry a file-name tab (`theme.ts`); the language
        caption under it repeats what the tab already says.
      */
      CodeGroup: {
        Caption: { hide: true },
        Pre: { maxHeight: { '@home': '25rem' } },
      },
      /*
        Previews here are live demos whose source is generated from a Glaze
        theme; the page shows the code that matters next to them. Each demo
        paints its own page, so the frame fills the preview edge to edge.
      */
      Preview: { Code: { hide: true }, Stage: { padding: '0' } },
      /*
        Reference headings are method signatures in code (`dtcgResolver(…)`)
        that can't wrap on a phone and would widen the page.
      */
      MarkdownHeading: { Heading: { overflowWrap: 'anywhere' } },
      PageActions: { justifyContent: { '@home': 'center' } },
      Footer: { Meta: { display: { '': 'flex', '@home': 'none' } } },
      Pagination: {
        NextLink: {
          fill: { '@own([rel="next"])': '#accent-surface' },
          color: { '@own([rel="next"])': '#accent-surface-text' },
        },
        Title: { color: 'inherit' },
        HoverLink: {
          fill: { '@own([rel="next"]:hover)': '#accent-surface' },
          textDecoration: { '@own(:hover)': 'underline' },
        },
        ActiveLink: {
          fill: { '@own([rel="next"]) & @own(@pressed)': '#accent-surface' },
        },
      },
      MainContent: {
        Container: { inlineSize: { '@home': 'max 72rem' } },
        Panel: { inlinePadding: { '@home': 'clamp(1.25rem, 5vw, 4rem)' } },
      },
      HeaderFrame: {
        inlinePadding: { '@home': 'clamp(1.25rem, 5vw, 4rem)' },
        blockBorder: { '@home': '1bw solid #text end' },
      },
      Header: {
        inlineSize: { '@home': '0 100% 72rem' },
        SiteTitle: {
          fontWeight: 810,
          letterSpacing: '-0.045em',
          lineHeight: '1.15',
          fontSize: { '': '1.9rem', '!@md': '1.5rem' },
        },
        Search: {
          order: { '@md': '1' },
          flexGrow: { '@md': '0' },
          inlineMargin: { '@md': '0' },
        },
        SearchElement: {
          inlineSize: { '@md': '0 clamp(9rem, 17vw, 14rem) 14rem' },
        },
        Tools: { order: '2' },
      },
      HeaderLinks: {
        inlineMargin: { '@md': 'auto start' },
        Link: { color: '#text', fontWeight: 620, fontSize: '0.97rem' },
        DesktopLink: { inlinePadding: 'clamp(0.5x, 0.9vw, 2x)' },
      },
      PackageVersion: {
        fontSize: '0.75rem',
        hide: { '@media(w <= 60rem)': true },
      },
      SiteLogo: {
        inlineSize: { '': '2.5rem', '!@md': '2rem' },
        blockSize: { '': '2.5rem', '!@md': '2rem' },
      },
    },
  },
});
