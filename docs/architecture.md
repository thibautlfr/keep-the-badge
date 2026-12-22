# Architecture

```
badges/            the SVG files, and served.txt: the list of addresses that must never disappear
src/core/          the logic, without DOM or Node: used by the site, the function and the command
  migrate.ts       finds and replaces forthebadge.com addresses in any text
  spec.ts          reads and bounds the parameters of a custom badge
  render.ts        draws a custom badge as outlines
  shields.ts       the closest Shields.io badge
src/data/          catalog.json (pnpm catalog) and glyphs.json (pnpm glyphs), both generated and committed
src/pages/         the site, and the routes that emit each badge at every address it had
functions/         the one function: /api/badges/generate
cli/               the command, bundled from src/core; not published on npm
public/            headers, redirects and _routes.json for Cloudflare Pages
```

## Requests

- `/images/badges/*`, `/badges/*`, `/images/featured/*`, `/featured/*`: static files. GitHub's image proxy keeps its own copy.
- `/api/badges/generate`: the function. `_routes.json` names this path and no other, so nothing else counts against the daily quota of the free plan (100,000 requests). Past it, custom badges fail until midnight UTC and the rest of the site is unaffected.
- `/icons/*.json`: one small file per icon, read by the function through its own assets and by the generator page. Icons that Simple Icons has removed stay in `src/data/retired-icons.json`: a README may ask for them, the generator no longer offers them.
- `/company/*`, `/legal/*`, the favicons and the `.png` badges of the original: redirects, in `public/_redirects`.

`pnpm addresses <host>` asks a running site for every address READMEs are known to use.

## Security

- **Custom badges** are the only input from strangers. Colours must match a pattern, numbers are clamped, words are drawn as outlines or escaped, icons are looked up by slug. `tests/render.test.ts` attacks every parameter.
- **Badge files** may only draw (`scripts/check-badges.ts`), and are served with a Content Security Policy that forbids everything but inline styles.
- **Pages** run no inline script and make no third-party request, except to GitHub's API when a visitor names a repository.
- **Continuous integration** runs strangers' code without secrets and with a read-only token. Actions are pinned to a commit. Never use `pull_request_target`.

## Deployment

Cloudflare Pages, connected to the repository: a push to `main` publishes. No deployment token is stored on GitHub.

| Setting                         | Value                                                   |
| ------------------------------- | ------------------------------------------------------- |
| Build command                   | `pnpm build`                                            |
| Output directory                | `dist`                                                  |
| Preview deployments             | None: a stranger's branch is never built in the account |
| Functions, past the daily quota | Fail open                                               |

## Watching usage

In the Cloudflare dashboard: Workers & Pages, `keep-the-badge`, Functions Metrics. One request there is one custom badge drawn, since nothing else runs the function. The history goes back three months.

- The count is lower than the number of views: GitHub's image proxy keeps its own copy.
- Badges served as files are not counted anywhere.
- Far below 100,000 a day: stay on the free plan. Regularly above half of it: decide between caching, another host, and dropping custom badges.

The public address is written once, in `src/config.ts`. The repository settings are applied by `scripts/protect-repository.sh`.
