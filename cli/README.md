# keep-the-badge

Replaces the `forthebadge.com` badges of a repository. [For the Badge](https://github.com/andrewsbarbaro/for-the-badge) stops serving images on December 31, 2026.

```bash
npx keep-the-badge            # same badges, served by badges.thibaut-lefrancois.com
npx keep-the-badge --copy     # same badges, copied into .github/badges
npx keep-the-badge --shields  # the closest Shields.io badges
npx keep-the-badge --dry-run  # only say what would change
```

It reads the Markdown, HTML, reStructuredText and AsciiDoc files under the current folder (or the one you name), skips `node_modules` and hidden folders other than `.github`, and changes nothing but the addresses. No dependencies. Only `--copy` uses the network, to download the badges.

MIT. Not affiliated with For the Badge.
