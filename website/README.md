# KnowMe Throughline handbook

This directory is a separate Docusaurus package. Its dependency graph, lockfile, theme and static assets are isolated from the standalone skills. The production target is the GitHub Pages project path `/prometheus-throughline/`. Use `npm ci --ignore-scripts` and `npm run build` in this directory only inside the admitted build boundary. GitHub Actions adds the build record before it packages the site. The site itself implements no deployment command.

## Reader and public content

The reader needs to choose between standalone, KBD, OpenSpec and Spec Kit and see how evidence reaches an Outcome. The landing page leads to four task-focused guides. Theory explains how to choose a meaningful scene. Architecture identifies the source of each claim. The reading-queue fixture is synthetic, includes an intentionally incomplete Outcome packet, and grants no human decision or signed proof. Its digest is tied to the exact published Origin bytes. The guides use no private release files, personal transcripts or machine paths.

The reading surface uses the KnowMe mark and wordmark in the persistent navigation, Space Grotesk headings, Inter text, a single-column article, compact sidebar and native Docusaurus narrow-screen navigation. Light mode uses a darker ember for inline links; dark mode uses the brand ember and a lighter link tone. The theme supports OS preference, keyboard outlines and reduced motion. Inspect both themes and navigation at the admitted B4 boundary.

## Asset provenance and first-publication review

| Asset | Reviewed source | Distribution |
| --- | --- | --- |
| Monogram / app icon | KnowMe system commit `7f4144ede18fd8aac512e9167765e366479ec8fa`, `desktop/branding/app-icon-source.svg` | Exact source bytes in `static/img/knowme.svg`. Upstream MIT notice copied to `static/notices/knowme.txt`. |
| Wordmark, palette and typography | Same commit, `desktop/src/shared/components/KnowMeLogo.tsx` and `desktop/src/index.css` | HTML recreation of the two-tone wordmark; scoped CSS maps the brand tokens to the reading surface. Same MIT notice. |
| Space Grotesk variable Latin | Official npm distribution `@fontsource-variable/space-grotesk@5.3.0` | Original woff2 served from bundled assets. Original SIL Open Font License and copyright included in `static/notices/space-grotesk.txt`. |
| Inter variable Latin | Official npm distribution `@fontsource-variable/inter@5.3.0` | Original woff2 served from bundled assets. Original SIL Open Font License and copyright included in `static/notices/inter.txt`. |

The font notices came from package archives matching their registry SHA-512 integrity metadata. The KnowMe repository grants MIT redistribution for its copyrighted material. Public use of the mark on the proposed destination still belongs to the owner's first-publication decision. At B4 inspect the exact main-build payload, its license notices, local font URLs, routes, focus appearance, contrast and synthetic examples. Browser behavior, signed-out availability and deployed identity require actual boundary evidence.
