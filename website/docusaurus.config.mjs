const url = 'https://prometheus-ags.github.io';
const baseUrl = '/prometheus-throughline/';

export default {
  title: 'Throughline',
  tagline: 'Guide to evidence-backed product stories',
  url, baseUrl, trailingSlash: true,
  organizationName: 'Prometheus-AGS',
  projectName: 'prometheus-throughline',
  favicon: 'img/knowme.svg',
  onBrokenLinks: 'throw',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  presets: [['classic', {
    docs: { routeBasePath: '/', sidebarPath: './sidebars.mjs', showLastUpdateAuthor: false },
    blog: false,
    theme: { customCss: './src/css/knowme.css' },
  }]],
  plugins: [function publicBuild() {
    return { name: 'public-build', configureWebpack() { return { devtool: false }; } };
  }],
  themeConfig: {
    colorMode: { defaultMode: 'dark', respectPrefersColorScheme: true },
    navbar: {
      title: 'KnowMe',
      items: [
        { to: '/theory/', label: 'Theory', position: 'left' },
        { to: '/architecture/', label: 'Architecture', position: 'left' },
        { type: 'dropdown', label: 'Guides', position: 'left', items: [
          { to: '/guides/standalone/', label: 'Standalone' },
          { to: '/guides/kbd/', label: 'KBD' },
          { to: '/guides/openspec/', label: 'OpenSpec' },
          { to: '/guides/spec-kit/', label: 'Spec Kit' },
        ] },
      ],
    },
    footer: {
      links: [
        { label: 'Build record', href: 'pathname:///release.json' },
        { label: 'Asset notices', to: '/credits/' },
      ],
    },
  },
};
