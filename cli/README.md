# keep-the-badge

Replaces the `forthebadge.com` badges of a repository. [For the Badge](https://github.com/andrewsbarbaro/for-the-badge) stops serving images on December 31, 2026.

It is not published on npm: run it from this repository.

```bash
git clone https://github.com/thibautlfr/keep-the-badge.git
cd keep-the-badge
pnpm install && pnpm cli:build

node cli/dist/index.js ../my-project            # same badges, served by badges.thibaut-lefrancois.com
node cli/dist/index.js ../my-project --copy     # same badges, copied into .github/badges
node cli/dist/index.js ../my-project --shields  # the closest Shields.io badges
node cli/dist/index.js ../my-project --dry-run  # only say what would change
```

It reads the Markdown, HTML, reStructuredText and AsciiDoc files under the folder you name (the current one by default), skips `node_modules` and hidden folders other than `.github`, and changes nothing but the addresses. No dependencies. Only `--copy` uses the network, to download the badges.

MIT. Not affiliated with For the Badge.
