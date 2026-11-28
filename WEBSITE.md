# Explainers Website

The website is built from the Markdown articles in `content/` by the Astro project in `site/`. The root [structured catalog](catalog.json) defines the homepage and navigation; article frontmatter supplies descriptions and display metadata. The catalog section of the root README is generated. See [site authoring and navigation rules](site/README.md) for the authoring workflow and article standards.

## Local Development

```sh
cd site
npm ci
npm run dev
```

The development server serves the site at `http://localhost:4321`. The production build and article-link check are:

```sh
npm run check:content
npm run build
npm run preview
```

## Publish

The public site is hosted for free by GitHub Pages. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. To publish, open **Actions → Deploy site → Run workflow** and run it from `main`. The deploy workflow validates links and builds the site before replacing the published version. Pushes and pull requests run the separate site check but do not publish.

The project site is available at `https://idanshal.github.io/explainers/` after Pages is enabled and the first deploy succeeds.