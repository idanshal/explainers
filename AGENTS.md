# Repository Guidance

- Canonical explainers live in `content/`; navigation and article order are defined by `catalog.json`. Follow the authoring and validation workflow in `site/README.md`.
- Search existing guides before adding content. Update or cross-link related material rather than duplicating it.
- For version-sensitive tools and APIs, consult current authoritative documentation, cite relevant sources, and state what was verified and any limitations.
- Keep article directories aligned with their navigation groups. When a file moves, update the catalog and relative links as described in `site/README.md`.
- Run focused content checks and tests for changes. For navigation or routing changes, build the site and run the browser tests with the matching deployment base.