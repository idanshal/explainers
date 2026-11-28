# Explainers Website

The root [catalog.json](../catalog.json) is the source of truth for topic and group names, topic IDs, descriptions, and article order. Each group contains article paths or nested groups, and each article appears exactly once in the directory matching its navigation group. Topic descriptions are required; group descriptions are optional.

The site sidebar, homepage, and generated section of the root README use this catalog and article frontmatter. To add or edit an article:

1. Search the existing catalog and articles first. Update an existing guide or link to it if it already covers the subject; do not create a duplicate.
2. Put a new article in the directory matching its group under `content/` and add its path once to that group's `items` in `catalog.json`. Group directories use lowercase kebab-case names derived from their labels; set a group's `directory` field when its folder has a different name, as with `OAuth 2.0` and `oauth2`.
3. Give the article one H1, a `description`, and a `level` in frontmatter. The H1 is used as the page and catalog title by default; `catalogTitle` is optional when a shorter catalog label is useful. An overview named `index.md` may omit `level`.
4. Run `npm --prefix site run sync:catalog` from the repository root after changing the catalog or article display metadata. This regenerates the README catalog and site data.
5. Run `npm --prefix site test`, `npm --prefix site run check:content`, and `npm --prefix site run build`. For navigation or routing changes, install the browser once with `npm --prefix site exec playwright -- install chromium`, then run `npm --prefix site run test:e2e` against the matching build.

For example:

```yaml
---
description: Containers and a first local service.
level: foundations
sidebar:
  label: Overview
---
```

`sidebar.label` is optional and must be nonempty. The catalog order is used consistently across the sidebar, homepage, and README. A sidebar label does not change the article title or URL.

Group headings expand and collapse; child links navigate. An overview can be shown as the first child labeled **Overview**; groups do not need an overview solely to fill the hierarchy. The standard Starlight sidebar handles keyboard interaction, active-page highlighting, and expansion persistence. Article URLs follow file paths; when reorganizing a group, move its files and update relative links and the catalog.

## Article Standards

Use subject-based titles, not suffixes such as "Explainers." Each article should define its topic, state important prerequisites and version assumptions, and provide the setup needed for its examples or explicitly identify them as illustrative fragments. Explain essential terms locally rather than making a previous article mandatory. Related links can provide deeper reading without replacing necessary context.

General concepts should be vendor-independent where practical. Named product, language, and platform guides should retain their actual scope and distinguish general principles from product-specific behavior. Lead with the problem and a useful mental model; use practical examples, explain limitations and tradeoffs, and cite authoritative sources for version-sensitive claims. Check commands and examples against the stated versions. Avoid niche headings that distract from the subject. Keep repository organization and publishing instructions in author documentation, not in technical articles. The canonical articles live in `content/`.

When using an AI agent, have it inspect related guides first, consult current official documentation or Context7 for version-sensitive APIs, record relevant sources and version assumptions, and verify examples where practical. A retrieved excerpt or a passing build does not establish that every claim is correct. Report what was checked and any uncertainty.

The website reads its Markdown directly from the sibling `content/` directory using Astro's filesystem content loader. Builds do not copy, rewrite, or generate files in `content/`. Writers use a level-one heading for each title and ordinary relative `.md` links; the site adapter converts article links to routes at render time. The generated README catalog must be synchronized after changing catalog entries or article display metadata.

Each cataloged explainer has a `level` in its Markdown frontmatter: `foundations` introduces the subject, `intermediate` assumes working familiarity, and `advanced` assumes substantial subject knowledge. Overview `index.md` pages may omit the level. The catalog preparation step estimates reading time from prose at 200 words per minute and fenced code at 100 tokens per minute, excluding references, sources, and further-reading sections. The estimate is for reading, not completing exercises. Restart the dev server after changing article metadata so the generated catalog is refreshed.

## Local Development

```sh
cd site
npm ci
npm run dev
```

The development server serves the site at `http://localhost:4321`. From `site/`, the production build and content checks are:

```sh
npm run check:content
npm test
npm run build
npm run preview
```

The checks cover catalog coverage, metadata, duplicate routes, README synchronization, and local Markdown and HTML links and their heading anchors. Article links should use relative Markdown paths, not site-root URLs, so they work on GitHub and under a deployment subpath. The checks do not prove external links, examples, or technical claims are correct; review and test those separately.

Set `SITE_BASE_PATH=/explainers` for a GitHub Pages project-site build and use the same value for `test:e2e`. The default `/` is appropriate for local development. The browser test command expects an existing matching build; it starts and stops its own preview server.

## Publish

The public site is hosted for free by GitHub Pages. In the repository settings, set **Pages > Build and deployment > Source** to **GitHub Actions**. To publish, open **Actions > Deploy site > Run workflow** and run it from `main`. The deploy workflow validates links and builds the site before replacing the published version. Pushes and pull requests run the separate site check but do not publish.

The project site is available at `https://idanshal.github.io/explainers/` after Pages is enabled and the first deploy succeeds.